import { NextResponse } from "next/server";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";
import dbConnect from "@/lib/mongodb";
import mongoose from "mongoose";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import ImagePipeline from "@/models/ImagePipeline";
import {
  normalizeCategoryList,
  normalizeThemeList,
} from "@/lib/category-theme";
import { randomUUID } from "node:crypto";

const PIPELINE_STATUSES = [
  "PENDING",
  "UPLOADED",
  "GEMINI_DONE",
  "COMPLETED",
  "REJECTED",
] as const;
type PipelineStatus = (typeof PIPELINE_STATUSES)[number];

function errorResponse(
  operation: "GET" | "POST" | "PATCH" | "DELETE",
  error: unknown,
  fallback: string,
) {
  const requestId = randomUUID();
  const isError = error instanceof Error;
  const message = isError ? error.message : fallback;
  const name = isError ? error.name : "UnknownError";

  let status = 500;
  let code = "PIPELINE_INTERNAL_ERROR";

  if (error instanceof SyntaxError) {
    status = 400;
    code = "INVALID_JSON";
  } else if (
    name === "ValidationError" ||
    name === "CastError" ||
    name === "BSONError"
  ) {
    status = 400;
    code = name === "ValidationError" ? "VALIDATION_ERROR" : "INVALID_DATABASE_ID";
  } else if (
    name === "MongoServerSelectionError" ||
    name === "MongoNetworkError" ||
    name === "MongoParseError" ||
    /ECONN|ENOTFOUND|timed out|server selection/i.test(message)
  ) {
    status = 503;
    code = "DATABASE_UNAVAILABLE";
  }

  console.error(`[image-pipeline:${operation}] ${code} ${requestId}`, {
    name,
    message,
  });

  return NextResponse.json(
    {
      success: false,
      error: message || fallback,
      code,
      operation,
      requestId,
    },
    { status },
  );
}

function unauthorizedResponse(operation: "GET" | "POST" | "PATCH" | "DELETE") {
  return NextResponse.json(
    {
      success: false,
      error: "Unauthorized",
      code: "UNAUTHORIZED",
      operation,
      requestId: randomUUID(),
    },
    { status: 401 },
  );
}

function badRequest(operation: "GET" | "POST" | "PATCH" | "DELETE", code: string, error: string) {
  return NextResponse.json(
    {
      success: false,
      error,
      code,
      operation,
      requestId: randomUUID(),
    },
    { status: 400 },
  );
}

function notFoundResponse(operation: "GET" | "POST" | "PATCH" | "DELETE", error: string) {
  return NextResponse.json(
    {
      success: false,
      error,
      code: "PIPELINE_ITEM_NOT_FOUND",
      operation,
      requestId: randomUUID(),
    },
    { status: 404 },
  );
}

export async function GET(request: Request) {
  let session;
  try {
    session = await getSession();
  } catch (error) {
    return errorResponse("GET", error, "Failed to verify authentication");
  }
  if (!hasAdminAccess(session)) return unauthorizedResponse("GET");

  try {
    await dbConnect();

    const requestUrl = new URL(request.url);
    const requestedStatus = (requestUrl.searchParams.get("status") || "ALL")
      .trim()
      .toUpperCase();
    const search = requestUrl.searchParams.get("search")?.trim() || "";
    const offset = Math.max(
      0,
      Number(requestUrl.searchParams.get("offset") || 0),
    );
    const limit = Math.min(
      50,
      Math.max(10, Number(requestUrl.searchParams.get("limit") || 15)),
    );

    if (
      requestedStatus !== "ALL" &&
      !(PIPELINE_STATUSES as readonly string[]).includes(requestedStatus)
    ) {
      return badRequest(
        "GET",
        "INVALID_STATUS",
        `Invalid pipeline status. Expected ALL or one of: ${PIPELINE_STATUSES.join(", ")}`,
      );
    }

    const query: Record<string, unknown> = {};
    if (requestedStatus !== "ALL") {
      query.status = requestedStatus as PipelineStatus;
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

    const [items, total] = await Promise.all([
      ImagePipeline.find(query)
        .sort({ updatedAt: -1, _id: -1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      ImagePipeline.countDocuments(query),
    ]);

    const response: Record<string, unknown> = {
      filter: {
        status: requestedStatus,
        search,
      },
      items: items.map((doc: any) => ({
        id: String(doc._id),
        _id: String(doc._id),
        fileName: doc.fileName,
        status: doc.status,
        imageUrl: doc.imageUrl,
        previewUrl: doc.previewUrl || doc.imageUrl,
        imageDeleteUrl: doc.imageDeleteUrl,
        gemini: doc.gemini,
        categories:
          doc.categories && doc.categories.length > 0
            ? doc.categories
            : ["Birthday"],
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
    };

    if (requestedStatus === "ALL") {
      const [countsAgg, categoryRecords, themeRecords, totalAll] = await Promise.all([
        ImagePipeline.aggregate([
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
        Category.find({ isActive: true })
          .select("name icon")
          .sort({ order: 1, name: 1 })
          .lean(),
        KidsTheme.find({ isActive: true })
          .select("name icon imageUrl")
          .sort({ name: 1 })
          .lean(),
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

      response.counts = counts;
      response.categories = categoryRecords;
      response.kidsThemes = themeRecords;
    }

    return NextResponse.json(response);
  } catch (error) {
    return errorResponse("GET", error, "Failed to load pipeline from database");
  }
}

export async function POST(request: Request) {
  let session;
  try {
    session = await getSession();
  } catch (error) {
    return errorResponse("POST", error, "Failed to verify authentication");
  }
  if (!hasAdminAccess(session)) return unauthorizedResponse("POST");

  try {
    await dbConnect();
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
      return badRequest("POST", "FILE_NAME_REQUIRED", "fileName is required");
    }
    if (status !== undefined && !(PIPELINE_STATUSES as readonly string[]).includes(status)) {
      return badRequest(
        "POST",
        "INVALID_STATUS",
        `Invalid pipeline status. Expected one of: ${PIPELINE_STATUSES.join(", ")}`,
      );
    }
    if (
      (priceActual !== undefined && !Number.isFinite(Number(priceActual))) ||
      (priceDiscounted !== undefined && !Number.isFinite(Number(priceDiscounted)))
    ) {
      return badRequest("POST", "INVALID_PRICE", "Price values must be valid numbers");
    }

    const [canonicalCats, canonicalThemes] = await Promise.all([
      Category.find({}).select("name slug shortId").lean(),
      KidsTheme.find({}).select("name slug shortId").lean(),
    ]);

    const cleanCategories = normalizeCategoryList(
      categories || ["Birthday"],
      canonicalCats,
    );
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
          categories:
            cleanCategories.length > 0 ? cleanCategories : ["Birthday"],
          kidsThemes: cleanThemes,
          priceActual: priceActual ? Number(priceActual) : 7000,
          priceDiscounted: priceDiscounted ? Number(priceDiscounted) : 6000,
          location: location || "Kolkata",
          duration: duration || "3-4 hours",
          ...(gemini ? { gemini } : {}),
        },
      },
      { upsert: true, new: true },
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
    return errorResponse("POST", error, "Failed to create pipeline item in database");
  }
}

export async function PATCH(request: Request) {
  let session;
  try {
    session = await getSession();
  } catch (error) {
    return errorResponse("PATCH", error, "Failed to verify authentication");
  }
  if (!hasAdminAccess(session)) return unauthorizedResponse("PATCH");

  try {
    await dbConnect();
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
      return badRequest("PATCH", "ITEM_IDENTIFIER_REQUIRED", "id or fileName is required");
    }
    if (id && !mongoose.isValidObjectId(id)) {
      return badRequest("PATCH", "INVALID_DATABASE_ID", "Invalid pipeline item ID");
    }
    if (status !== undefined && !(PIPELINE_STATUSES as readonly string[]).includes(status)) {
      return badRequest(
        "PATCH",
        "INVALID_STATUS",
        `Invalid pipeline status. Expected one of: ${PIPELINE_STATUSES.join(", ")}`,
      );
    }
    if (
      (priceActual !== undefined && !Number.isFinite(Number(priceActual))) ||
      (priceDiscounted !== undefined && !Number.isFinite(Number(priceDiscounted)))
    ) {
      return badRequest("PATCH", "INVALID_PRICE", "Price values must be valid numbers");
    }

    const filter = id ? { _id: id } : { fileName };
    const updateData: Record<string, unknown> = {};

    if (status !== undefined) updateData.status = status;
    if (gemini !== undefined) {
      if (gemini.title !== undefined) updateData["gemini.title"] = gemini.title;
      if (gemini.description !== undefined)
        updateData["gemini.description"] = gemini.description;
      if (gemini.features !== undefined)
        updateData["gemini.features"] = gemini.features;
    }
    if (categories !== undefined || kidsThemes !== undefined) {
      const [canonicalCats, canonicalThemes] = await Promise.all([
        Category.find({}).select("name slug shortId").lean(),
        KidsTheme.find({}).select("name slug shortId").lean(),
      ]);

      if (categories !== undefined) {
        const cleanCategories = normalizeCategoryList(
          categories,
          canonicalCats,
        );
        updateData.categories =
          cleanCategories.length > 0 ? cleanCategories : ["Birthday"];
      }
      if (kidsThemes !== undefined) {
        updateData.kidsThemes = normalizeThemeList(kidsThemes, canonicalThemes);
      }
    }
    if (priceActual !== undefined) updateData.priceActual = Number(priceActual);
    if (priceDiscounted !== undefined)
      updateData.priceDiscounted = Number(priceDiscounted);
    if (location !== undefined) updateData.location = location;
    if (duration !== undefined) updateData.duration = duration;
    if (serviceId !== undefined) updateData.serviceId = serviceId;

    const updated = await ImagePipeline.findOneAndUpdate(
      filter,
      { $set: updateData },
      { new: true },
    );
    if (!updated) {
      return notFoundResponse("PATCH", "Pipeline item not found in database");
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
    return errorResponse("PATCH", error, "Failed to update pipeline item in database");
  }
}

export async function DELETE(request: Request) {
  let session;
  try {
    session = await getSession();
  } catch (error) {
    return errorResponse("DELETE", error, "Failed to verify authentication");
  }
  if (!hasAdminAccess(session)) return unauthorizedResponse("DELETE");
  if (!hasAdminAccess(session, DELETE_ALLOWED_ROLES)) {
    return NextResponse.json(
      { error: "Forbidden. Reviewer account cannot delete any data." },
      { status: 403 }
    );
  }

  try {
    await dbConnect();
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const fileName = url.searchParams.get("fileName");
    const idsParam = url.searchParams.get("ids");

    if (idsParam) {
      const ids = idsParam
        .split(",")
        .filter((id) => mongoose.isValidObjectId(id));
      if (!ids.length) {
        return badRequest(
          "DELETE",
          "NO_VALID_DATABASE_IDS",
          "No valid pipeline item IDs provided",
        );
      }
      const res = await ImagePipeline.deleteMany({ _id: { $in: ids } });
      return NextResponse.json({
        success: true,
        deletedCount: res.deletedCount,
      });
    }

    if (!id && !fileName) {
      return badRequest(
        "DELETE",
        "ITEM_IDENTIFIER_REQUIRED",
        "id or fileName is required to delete",
      );
    }

    if (id && !mongoose.isValidObjectId(id)) {
      return badRequest("DELETE", "INVALID_DATABASE_ID", "Invalid pipeline item ID");
    }

    const filter = id ? { _id: id } : { fileName };
    const res = await ImagePipeline.deleteOne(filter);

    if (res.deletedCount !== 1) {
      return notFoundResponse("DELETE", "Pipeline item was not found in the database");
    }

    return NextResponse.json({ success: true, deletedCount: res.deletedCount });
  } catch (error) {
    return errorResponse("DELETE", error, "Failed to delete pipeline item from database");
  }
}
