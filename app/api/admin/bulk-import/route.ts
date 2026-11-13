import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import crypto from "crypto";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import { normalizeCategoryList, normalizeThemeList } from "@/lib/category-theme";

/**
 * POST /api/admin/bulk-import
 *
 * Internal-only route used by the scripts/processImages.ts automation script.
 * Authentication is done via a shared SCRIPT_SECRET environment variable
 * (not the browser session cookie) so that the standalone Node.js process
 * can call this without a logged-in admin session.
 *
 * Expected JSON body:
 * {
 *   imageUrl:         string   (from ImgBB upload)
 *   imageDeleteUrl?:  string   (ImgBB delete URL)
 *   title:            string   (from Gemini)
 *   description:      string   (from Gemini)
 *   features:         string[] (from Gemini, min 3 items)
 *   category:         string[] (e.g. ["Birthday"])
 *   theme:            string[] (e.g. ["Carnival"])
 *   priceActual:      number
 *   priceDiscounted:  number
 * }
 */
export async function POST(request: NextRequest) {
  const scriptSecret = process.env.SCRIPT_SECRET;
  if (!scriptSecret) {
    return Response.json(
      { error: "Server misconfiguration: SCRIPT_SECRET is not set." },
      { status: 500 }
    );
  }

  const authHeader = request.headers.get("x-script-secret");
  if (!authHeader || authHeader !== scriptSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, any>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requiredFields = [
    "imageUrl",
    "title",
    "description",
    "features",
    "category",
    "theme",
    "priceActual",
    "priceDiscounted",
  ];

  for (const field of requiredFields) {
    if (
      body[field] === undefined ||
      body[field] === null ||
      (typeof body[field] === "string" && body[field].trim() === "")
    ) {
      return Response.json(
        { error: "Missing or empty required field: " + field },
        { status: 400 }
      );
    }
  }

  if (!Array.isArray(body.features) || body.features.length < 3) {
    return Response.json(
      { error: "features must be an array with at least 3 items." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.category) || body.category.length === 0) {
    return Response.json(
      { error: "category must be a non-empty array." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.theme) || body.theme.length === 0) {
    return Response.json(
      { error: "theme must be a non-empty array." },
      { status: 400 }
    );
  }

  const title: string = body.title.trim();
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  try {
    await dbConnect();

    const [canonicalCats, canonicalThemes] = await Promise.all([
      Category.find({}).select("name slug shortId").lean(),
      KidsTheme.find({}).select("name slug shortId").lean(),
    ]);

    const serviceData = {
      title,
      slug,
      description: body.description.trim(),
      features: body.features as string[],
      category: normalizeCategoryList(body.category, canonicalCats),
      theme: normalizeThemeList(body.theme, canonicalThemes),
      priceActual: Number(body.priceActual),
      priceDiscounted: Number(body.priceDiscounted),
      imageUrl: body.imageUrl as string,
      imageDeleteUrl: (body.imageDeleteUrl as string | undefined) ?? "",
      location: (body.location as string | undefined) ?? "Kolkata",
      duration: (body.duration as string | undefined) ?? "3-4 hours",
      isActive: true,
      isFeatured: false,
      pageViews: 0,
      shortId: crypto.randomBytes(3).toString("hex"),
      createdBy: "bulk-import-script",
      updatedBy: null,
    };

    if (!serviceData.category.length) {
      serviceData.category = ["Birthday"];
    }

    const service = await Service.create(serviceData);

    revalidateTag("services", "max");
    revalidateTag("categories", "max");
    revalidateTag("kids-themes", "max");

    return Response.json({ success: true, serviceId: service._id }, { status: 201 });
  } catch (error: any) {
    if (error.code === 11000 && error.keyPattern?.slug) {
      try {
        serviceData.slug = serviceData.slug + "-" + crypto.randomBytes(2).toString("hex");
        serviceData.shortId = crypto.randomBytes(3).toString("hex");
        const service = await Service.create(serviceData);
        revalidateTag("services", "max");
        return Response.json({ success: true, serviceId: service._id }, { status: 201 });
      } catch (retryError: any) {
        return Response.json({ error: retryError.message }, { status: 500 });
      }
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}
