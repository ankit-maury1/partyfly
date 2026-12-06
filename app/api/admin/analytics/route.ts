import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import PageView from "@/models/PageView";
import Service from "@/models/Service";
import { getSession, hasAdminAccess } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const searchParams = request.nextUrl.searchParams;
    const range = searchParams.get("range") || "7d";

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    switch (range) {
      case "30d": startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); break;
      case "90d": startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000); break;
      case "all": startDate = new Date(0); break;
      default: startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 7d
    }

    const dateFilter = range === "all" ? {} : { createdAt: { $gte: startDate } };

    // Aggregated analytics
    const [
      totalViews,
      todayViews,
      topPages,
      topCategories,
      topServices,
      viewsOverTime,
      topReferrers,
    ] = await Promise.all([
      // Total views in range
      PageView.countDocuments(dateFilter),

      // Today's views
      PageView.countDocuments({
        createdAt: { $gte: new Date(now.setHours(0, 0, 0, 0)) },
      }),

      // Top pages
      PageView.aggregate([
        { $match: dateFilter },
        { $group: { _id: "$path", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Top categories
      PageView.aggregate([
        { $match: { ...dateFilter, categorySlug: { $ne: "" } } },
        { $group: { _id: "$categorySlug", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),

      // Top services (by pageViews field on Service model)
      Service.find()
        .sort({ pageViews: -1 })
        .limit(10)
        .select("title slug pageViews category imageUrl")
        .lean(),

      // Views over time (daily)
      PageView.aggregate([
        { $match: dateFilter },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),

      // Top referrers
      PageView.aggregate([
        { $match: { ...dateFilter, referrer: { $ne: "" } } },
        { $group: { _id: "$referrer", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
    ]);

    return Response.json({
      totalViews,
      todayViews,
      topPages,
      topCategories,
      topServices,
      viewsOverTime,
      topReferrers,
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
