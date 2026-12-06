import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import HeroImage from "@/models/HeroImage";
import KidsTheme from "@/models/KidsTheme";
import Testimonial from "@/models/Testimonial";
import PageView from "@/models/PageView";
import Booking from "@/models/Booking";
import { getSession, hasAdminAccess } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();

    const [
      totalServices,
      activeServices,
      featuredServices,
      totalCategories,
      totalKidsThemes,
      totalHeroImages,
      totalTestimonials,
      totalPageViews,
      totalBookings,
      pendingBookings,
      confirmedBookings,
      cancelledBookings,
      recentBookings,
      recentServices,
      recentTestimonials,
    ] = await Promise.all([
      Service.countDocuments(),
      Service.countDocuments({ isActive: true }),
      Service.countDocuments({ isFeatured: true }),
      Category.countDocuments(),
      KidsTheme.countDocuments(),
      HeroImage.countDocuments(),
      Testimonial.countDocuments(),
      PageView.countDocuments(),
      Booking.countDocuments({ isDeleted: false }),
      Booking.countDocuments({ isDeleted: false, status: "Pending" }),
      Booking.countDocuments({ isDeleted: false, status: "Confirmed" }),
      Booking.countDocuments({ isDeleted: false, status: "Cancelled" }),
      Booking.find({ isDeleted: false })
        .select("bookingReference customerName serviceName bookingDate status createdAt")
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Service.find().select("title category imageUrl isActive").sort({ createdAt: -1 }).limit(5).lean(),
      Testimonial.find().select("name rating role content").sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    return Response.json({
      stats: {
        totalServices,
        activeServices,
        inactiveServices: totalServices - activeServices,
        featuredServices,
        totalCategories,
        totalKidsThemes,
        totalHeroImages,
        totalTestimonials,
        totalPageViews,
        totalBookings,
        pendingBookings,
        confirmedBookings,
        cancelledBookings,
      },
      recentBookings,
      recentServices,
      recentTestimonials,
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
