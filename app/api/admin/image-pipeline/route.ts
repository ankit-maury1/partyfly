import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import ImagePipeline, { PipelineStatus } from "@/models/ImagePipeline";
import { normalizeCategoryList, normalizeThemeList } from "@/lib/category-theme";

async function ensureDbSynced() {
  const count = await ImagePipeline.countDocuments();
  if (count === 0) {
    try {
      const statePath = path.join(process.cwd(), "scripts", "progress-state.json");
      const raw = await fs.readFile(statePath, "utf8");
      const state = JSON.parse(raw) as Record<string, {
        fileName: string;
        status?: PipelineStatus;
        imgbb?: { url?: string; thumb?: string; deleteUrl?: string };
        imageUrl?: string;
        previewUrl?: string;
        gemini?: { title?: string; description?: string; features?: string[] };
        serviceId?: string;
        updatedAt?: string;
        error?: string;
      }>;

      const docs = Object.values(state).map((item) => ({
        fileName: item.fileName,
        status: item.status || "UPLOADED",
        imageUrl: item.imgbb?.url || item.imageUrl || "",
        previewUrl: item.imgbb?.thumb || item.previewUrl || item.imgbb?.url || "",
        imageDeleteUrl: item.imgbb?.deleteUrl || "",
        gemini: {
          title: item.gemini?.title || "",
          description: item.gemini?.description || "",
          features: item.gemini?.features || [],
        },
        categories: ["Birthday"],
        kidsThemes: [],
        priceActual: 7000,
        priceDiscounted: 6000,
        location: "Kolkata",
        duration: "3-4 hours",
        serviceId: item.serviceId || null,
        error: item.error || "",
        updatedAt: item.updatedAt ? new Date(item.updatedAt) : new Date(),
      }));

      if (docs.length > 0) {
        await ImagePipeline.insertMany(docs, { ordered: false });
      }
    } catch (err) {
      console.warn("Initial sync from progress-state.json skipped:", err);
    }
  }
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  await ensureDbSynced();

  const requestUrl = new URL(request.url);
  const requestedStatus = requestUrl.searchParams.get("status") || "ALL";
  const search = requestUrl.searchParams.get("search")?.trim() || "";
  const offset = Math.max(0, Number(requestUrl.searchParams.get("offset") || 0));
  const limit = Math.min(50, Math.max(10, Number(requestUrl.searchParams.get("limit") || 15)));

  const query: Record<string, unknown> = {};
  if (requestedStatus !== "ALL") {
    query.status = requestedStatus;
  }
  if (search) {
    const searchRegex = new RegExp(search, "i");
    query.$or = [
      { fileName: searchRegex },
      { "gemini.title": searchRegex },
      { "gemini.description": searchRegex },
      { categories: searchRegex },
    ];
  }

  try {
    const [items, total, countsAgg, categoryRecords, themeRecords, totalAll] = await Promise.all([
      ImagePipeline.find(query).sort({ updatedAt: -1, _id: -1 }).skip(offset).limit(limit).lean(),
      ImagePipeline.countDocuments(query),
      ImagePipeline.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Category.find({ isActive: true }).select("name icon").sort({ order: 1, name: 1 }).lean(),
      KidsTheme.find({ isActive: true }).select("name icon imageUrl").sort({ name: 1 }).lean(),
      ImagePipeline.countDocuments(),
    ]);

    const counts: Record<string, number> = {
      ALL: totalAll,
      PENDING: 0,
      UPLOADED: 0,
      GEMINI_DONE: 0,
      COMPLETED: 0,
      REJECTED: 0,
    };

    countsAgg.forEach((c: { _id: string; count: number }) => {
      if (c._id && counts[c._id] !== undefined) {
        counts[c._id] = c.count;
      }
    });

    return NextResponse.json({
      items: items.map((doc: any) => ({
        id: String(doc._id),
        _id: String(doc._id),
        fileName: doc.fileName,
        status: doc.status,
        imageUrl: doc.imageUrl,
        previewUrl: doc.previewUrl || doc.imageUrl,
        imageDeleteUrl: doc.imageDeleteUrl,
        gemini: doc.gemini,
        categories: doc.categories && doc.categories.length > 0 ? doc.categories : ["Birthday"],
        kidsThemes: doc.kidsThemes || [],
        priceActual: String(doc.priceActual ?? 7000),
        priceDiscounted: String(doc.priceDiscounted ?? 6000),
        location: doc.location || "Kolkata",
        duration: doc.duration || "3-4 hours",
        serviceId: doc.serviceId ? String(doc.serviceId) : undefined,
        updatedAt: doc.updatedAt,
        createdAt: doc.createdAt,
        error: doc.error,
      })),
      total,
      offset,
      limit,
      hasMore: offset + limit < total,
      counts,
      categories: categoryRecords,
      kidsThemes: themeRecords,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load pipeline from database" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  try {
    const body = await request.json();
    const {
      fileName,
      imageUrl,
      previewUrl,
      imageDeleteUrl,
      status,
      categories,
      kidsThemes,
      priceActual,
      priceDiscounted,
      location,
      duration,
      gemini,
    } = body;

    if (!fileName) {
      return NextResponse.json({ error: "fileName is required" }, { status: 400 });
    }

    const [canonicalCats, canonicalThemes] = await Promise.all([
      Category.find({}).select("name slug shortId").lean(),
      KidsTheme.find({}).select("name slug shortId").lean(),
    ]);

    const cleanCategories = normalizeCategoryList(categories || ["Birthday"], canonicalCats);
    const cleanThemes = normalizeThemeList(kidsThemes || [], canonicalThemes);

    const doc = await ImagePipeline.findOneAndUpdate(
      { fileName },
      {
        $set: {
          fileName,
          status: status || "UPLOADED",
          imageUrl: imageUrl || "",
          previewUrl: previewUrl || imageUrl || "",
          imageDeleteUrl: imageDeleteUrl || "",
          categories: cleanCategories.length > 0 ? cleanCategories : ["Birthday"],
          kidsThemes: cleanThemes,
          priceActual: priceActual ? Number(priceActual) : 7000,
          priceDiscounted: priceDiscounted ? Number(priceDiscounted) : 6000,
          location: location || "Kolkata",
          duration: duration || "3-4 hours",
          ...(gemini ? { gemini } : {}),
        },
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      success: true,
      item: {
        id: String(doc._id),
        _id: String(doc._id),
        fileName: doc.fileName,
        status: doc.status,
        imageUrl: doc.imageUrl,
        previewUrl: doc.previewUrl,
        gemini: doc.gemini,
        categories: doc.categories,
        kidsThemes: doc.kidsThemes,
        priceActual: String(doc.priceActual),
        priceDiscounted: String(doc.priceDiscounted),
        location: doc.location,
        duration: doc.duration,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to create pipeline item in database" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  try {
    const body = await request.json();
    const {
      id,
      fileName,
      status,
      gemini,
      categories,
      kidsThemes,
      priceActual,
      priceDiscounted,
      location,
      duration,
      serviceId,
    } = body;

    if (!id && !fileName) {
      return NextResponse.json({ error: "id or fileName is required" }, { status: 400 });
    }

    const filter = id ? { _id: id } : { fileName };
    const updateData: Record<string, unknown> = {};

    if (status !== undefined) updateData.status = status;
    if (gemini !== undefined) {
      if (gemini.title !== undefined) updateData["gemini.title"] = gemini.title;
      if (gemini.description !== undefined) updateData["gemini.description"] = gemini.description;
      if (gemini.features !== undefined) updateData["gemini.features"] = gemini.features;
    }
    if (categories !== undefined || kidsThemes !== undefined) {
      const [canonicalCats, canonicalThemes] = await Promise.all([
        Category.find({}).select("name slug shortId").lean(),
        KidsTheme.find({}).select("name slug shortId").lean(),
      ]);

      if (categories !== undefined) {
        const cleanCategories = normalizeCategoryList(categories, canonicalCats);
        updateData.categories = cleanCategories.length > 0 ? cleanCategories : ["Birthday"];
      }
      if (kidsThemes !== undefined) {
        updateData.kidsThemes = normalizeThemeList(kidsThemes, canonicalThemes);
      }
    }
    if (priceActual !== undefined) updateData.priceActual = Number(priceActual);
    if (priceDiscounted !== undefined) updateData.priceDiscounted = Number(priceDiscounted);
    if (location !== undefined) updateData.location = location;
    if (duration !== undefined) updateData.duration = duration;
    if (serviceId !== undefined) updateData.serviceId = serviceId;

    const updated = await ImagePipeline.findOneAndUpdate(filter, { $set: updateData }, { new: true });
    if (!updated) {
      return NextResponse.json({ error: "Pipeline item not found in database" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      item: {
        id: String(updated._id),
        _id: String(updated._id),
        fileName: updated.fileName,
        status: updated.status,
        imageUrl: updated.imageUrl,
        previewUrl: updated.previewUrl,
        gemini: updated.gemini,
        categories: updated.categories,
        kidsThemes: updated.kidsThemes,
        priceActual: String(updated.priceActual),
        priceDiscounted: String(updated.priceDiscounted),
        location: updated.location,
        duration: updated.duration,
        serviceId: updated.serviceId ? String(updated.serviceId) : undefined,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update pipeline item in database" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await dbConnect();
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const fileName = url.searchParams.get("fileName");
    const idsParam = url.searchParams.get("ids");

    if (idsParam) {
      const ids = idsParam.split(",").filter(Boolean);
      const res = await ImagePipeline.deleteMany({ _id: { $in: ids } });
      return NextResponse.json({ success: true, deletedCount: res.deletedCount });
    }

    if (!id && !fileName) {
      return NextResponse.json({ error: "id or fileName is required to delete" }, { status: 400 });
    }

    const filter = id ? { _id: id } : { fileName };
    const res = await ImagePipeline.deleteOne(filter);

    return NextResponse.json({ success: true, deletedCount: res.deletedCount });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete pipeline item from database" },
      { status: 500 }
    );
  }
}
