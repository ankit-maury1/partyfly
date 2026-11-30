import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import PageView from "@/models/PageView";
import Service from "@/models/Service";
import mongoose from "mongoose";
import { checkRateLimit } from "@/lib/rate-limit";

interface TrackViewInput {
  path?: unknown;
  serviceId?: unknown;
  serviceSlug?: unknown;
  categorySlug?: unknown;
  themeSlug?: unknown;
  referrer?: unknown;
}

function isTrackViewInput(value: unknown): value is TrackViewInput {
  return typeof value === "object" && value !== null;
}

// Public endpoint — no auth required
// Accepts batched page views to reduce DB round-trips
export async function POST(request: NextRequest) {
  try {

    return Response.json({ success: true });
    // const ip =
    //   request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    //   request.headers.get("x-real-ip") ||
    //   "unknown";
    // const rateLimit = checkRateLimit(`track:${ip}`, {
    //   windowMs: 60_000,
    //   maxAttempts: 30,
    // });
    // if (!rateLimit.allowed) {
    //   return Response.json({ success: false }, { status: 429 });
    // }

    // await dbConnect();
    // const body = await request.json();

    // // Support both single and batched views
    // const views: TrackViewInput[] = (Array.isArray(body) ? body : [body])
    //   .filter(isTrackViewInput);

    // // Limit batch size to prevent abuse
    // const batch = views.slice(0, 10);

    // const validObjectIds = new Set(
    //   batch
    //     .map((v) => v.serviceId)
    //     .filter((id: unknown): id is string =>
    //       typeof id === "string" && mongoose.isValidObjectId(id)
    //     )
    // );
    // const serviceSlugs = batch
    //   .map((v) => v.serviceSlug)
    //   .filter((slug: unknown): slug is string =>
    //     typeof slug === "string" && slug.length > 0 && slug.length <= 200
    //   );

    // const services = serviceSlugs.length > 0
    //   ? await Service.find({
    //       $or: [
    //         { slug: { $in: serviceSlugs } },
    //         { shortId: { $in: serviceSlugs } },
    //       ],
    //     })
    //       .select("_id slug shortId")
    //       .lean()
    //   : [];
    // const serviceBySlug = new Map<string, string>();
    // for (const service of services) {
    //   const id = service._id.toString();
    //   if (service.slug) serviceBySlug.set(service.slug, id);
    //   if (service.shortId) serviceBySlug.set(service.shortId, id);
    // }

    // const pageViewDocs = batch.map((v) => {
    //   const serviceId =
    //     (typeof v.serviceId === "string" && validObjectIds.has(v.serviceId)
    //       ? v.serviceId
    //       : null) ||
    //     (typeof v.serviceSlug === "string"
    //       ? serviceBySlug.get(v.serviceSlug) || null
    //       : null);

    //   return {
    //     path: typeof v.path === "string" && v.path.length <= 2048 ? v.path : "/",
    //     serviceId,
    //     categorySlug: typeof v.categorySlug === "string" ? v.categorySlug.slice(0, 200) : "",
    //     themeSlug: typeof v.themeSlug === "string" ? v.themeSlug.slice(0, 200) : "",
    //     referrer: typeof v.referrer === "string" ? v.referrer.slice(0, 2048) : "",
    //     userAgent: request.headers.get("user-agent") || "",
    //   };
    // });

    // // Bulk insert page views
    // if (pageViewDocs.length > 0) {
    //   await PageView.insertMany(pageViewDocs, { ordered: false });
    // }

    // // Increment pageViews counter on Service documents
    // const serviceIds = pageViewDocs
    //   .map((v) => v.serviceId)
    //   .filter(Boolean);

    // if (serviceIds.length > 0) {
    //   // Group by serviceId and count
    //   const counts: Record<string, number> = {};
    //   for (const id of serviceIds.filter((value): value is string => Boolean(value))) {
    //     counts[id] = (counts[id] || 0) + 1;
    //   }
    //   // Batch update each service's pageViews
    //   const ops = Object.entries(counts).map(([id, count]) =>
    //     Service.updateOne({ _id: id }, { $inc: { pageViews: count } })
    //   );
    //   await Promise.all(ops);
    // }

    // return Response.json({ success: true });
  } catch {
    // Silently succeed — tracking should never break the site
    return Response.json({ success: true });
  }
}
