import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import { getSession, hasAdminAccess } from "@/lib/auth";
import crypto from "crypto";
import { normalizeCategoryList, normalizeThemeList, escapeRegex, cleanSlug } from "@/lib/category-theme";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const theme = searchParams.get("theme") || "";
    const active = searchParams.get("active");
    const featured = searchParams.get("featured");
    const sort = searchParams.get("sort") || "newest";

    const query: any = {};
    if (search) query.title = { $regex: search, $options: "i" };

    if (category) {
      const catList = category.split(",").map((c) => c.trim()).filter(Boolean);
      query.category = {
        $in: catList.flatMap((c) => {
          const base = cleanSlug(c);
          return [
            new RegExp(`^${escapeRegex(c)}$`, "i"),
            new RegExp(`^${escapeRegex(base)}$`, "i"),
          ];
        }),
      };
    }

    if (theme) {
      const themeList = theme.split(",").map((t) => t.trim()).filter(Boolean);
      query.theme = {
        $in: themeList.flatMap((t) => {
          const base = cleanSlug(t);
          return [
            new RegExp(`^${escapeRegex(t)}$`, "i"),
            new RegExp(`^${escapeRegex(base)}$`, "i"),
          ];
        }),
      };
    }

    if (active === "true") query.isActive = true;
    if (active === "false") query.isActive = false;
    if (featured === "true") query.isFeatured = true;

    // Sorting logic
    let sortOptions: Record<string, 1 | -1> = { createdAt: -1 };
    let useCollation = false;

    switch (sort) {
      case "oldest":
        sortOptions = { createdAt: 1 };
        break;
      case "updated":
        sortOptions = { updatedAt: -1, createdAt: -1 };
        break;
      case "name_asc":
        sortOptions = { title: 1 };
        useCollation = true;
        break;
      case "name_desc":
        sortOptions = { title: -1 };
        useCollation = true;
        break;
      case "price_asc":
        sortOptions = { priceDiscounted: 1, priceActual: 1 };
        break;
      case "price_desc":
        sortOptions = { priceDiscounted: -1, priceActual: -1 };
        break;
      case "featured":
        sortOptions = { isFeatured: -1, createdAt: -1 };
        break;
      case "newest":
      default:
        sortOptions = { createdAt: -1 };
        break;
    }

    const [total, rawServices, canonicalCats, canonicalThemes] = await Promise.all([
      Service.countDocuments(query),
      (() => {
        let q = Service.find(query)
          .select("title slug imageUrl priceActual priceDiscounted isActive isFeatured order createdAt updatedAt category theme shortId")
          .sort(sortOptions);
        if (useCollation) {
          q = q.collation({ locale: "en", strength: 2 });
        }
        return q.skip((page - 1) * limit).limit(limit).lean();
      })(),
      Category.find({}).select("name slug shortId").lean(),
      KidsTheme.find({}).select("name slug shortId").lean(),
    ]);

    // Ensure returned services have clean, deduplicated categories & themes
    const services = rawServices.map((s: any) => ({
      ...s,
      category: normalizeCategoryList(s.category, canonicalCats),
      theme: normalizeThemeList(s.theme, canonicalThemes),
    }));

    return Response.json({
      services,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const body = await request.json();

    // Auto-generate slug if not provided
    if (!body.slug && body.title) {
      body.slug = body.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    }
    
    // Generate static unique short ID for hybrid routing
    if (!body.shortId) {
      body.shortId = crypto.randomBytes(3).toString("hex");
    }

    // Load canonical categories and themes for normalization
    const [canonicalCats, canonicalThemes] = await Promise.all([
      Category.find({}).select("name slug shortId").lean(),
      KidsTheme.find({}).select("name slug shortId").lean(),
    ]);

    // Normalize and deduplicate category and theme arrays
    body.category = normalizeCategoryList(body.category, canonicalCats);
    if (!body.category.length) {
      body.category = ["Birthday"];
    }
    body.theme = normalizeThemeList(body.theme, canonicalThemes);

    body.createdBy = session.name || session.email;
    const service = await Service.create(body);

    revalidateTag("services", "max");
    revalidateTag("categories", "max");
    revalidateTag("kids-themes", "max");

    return Response.json({ service }, { status: 201 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
