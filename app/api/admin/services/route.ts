import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import { getSession } from "@/lib/auth";
import crypto from "crypto";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const active = searchParams.get("active");

    const query: any = {};
    if (search) query.title = { $regex: search, $options: "i" };
    if (category) {
      const catList = category.split(",").map((c) => c.trim()).filter(Boolean);
      query.category = catList.length > 1 ? { $in: catList } : catList[0];
    }
    if (active === "true") query.isActive = true;
    if (active === "false") query.isActive = false;

    const total = await Service.countDocuments(query);
    const services = await Service.find(query)
      .select("title imageUrl priceActual priceDiscounted isActive isFeatured order createdAt")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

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
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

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
