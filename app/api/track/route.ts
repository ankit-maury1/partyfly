import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import PageView from "@/models/PageView";
import Service from "@/models/Service";

// Public endpoint — no auth required
// Accepts batched page views to reduce DB round-trips
export async function POST(request: NextRequest) {
  try {
    await dbConnect();
    const body = await request.json();

    // Support both single and batched views
    const views = Array.isArray(body) ? body : [body];

    // Limit batch size to prevent abuse
    const batch = views.slice(0, 10);

    const pageViewDocs = batch.map((v: any) => ({
      path: v.path || "/",
      serviceId: v.serviceId || null,
      categorySlug: v.categorySlug || "",
      themeSlug: v.themeSlug || "",
      referrer: v.referrer || "",
      userAgent: request.headers.get("user-agent") || "",
    }));

    // Bulk insert page views
    if (pageViewDocs.length > 0) {
      await PageView.insertMany(pageViewDocs, { ordered: false });
    }

    // Increment pageViews counter on Service documents
    const serviceIds = batch
      .map((v: any) => v.serviceId)
      .filter(Boolean);

    if (serviceIds.length > 0) {
      // Group by serviceId and count
      const counts: Record<string, number> = {};
      for (const id of serviceIds) {
        counts[id] = (counts[id] || 0) + 1;
      }
      // Batch update each service's pageViews
      const ops = Object.entries(counts).map(([id, count]) =>
        Service.updateOne({ _id: id }, { $inc: { pageViews: count } })
      );
      await Promise.all(ops);
    }

    return Response.json({ success: true });
  } catch {
    // Silently succeed — tracking should never break the site
    return Response.json({ success: true });
  }
}
