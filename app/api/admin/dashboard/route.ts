import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import HeroImage from "@/models/HeroImage";
import KidsTheme from "@/models/KidsTheme";
import Testimonial from "@/models/Testimonial";
import PageView from "@/models/PageView";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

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
      },
      recentServices,
      recentTestimonials,
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
