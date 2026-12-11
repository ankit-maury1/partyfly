import { NextResponse } from "next/server";
import { getSession, hasAdminAccess } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import Service from "@/models/Service";
import crypto from "crypto";

export async function POST() {
  try {
    const session = await getSession();
    if (!hasAdminAccess(session)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // 1. Generate shortId for all Categories that don't have one
    const categories = await Category.find({});
    for (const cat of categories) {
      if (!cat.shortId) {
        cat.shortId = crypto.randomBytes(3).toString("hex");
        await cat.save();
      }
    }

    // 2. Generate shortId for all KidsThemes that don't have one
    const themes = await KidsTheme.find({});
    for (const theme of themes) {
      if (!theme.shortId) {
        theme.shortId = crypto.randomBytes(3).toString("hex");
        await theme.save();
      }
    }

    // 3. Update Services: generate shortId and map category/theme slugs to shortIds
    // Create maps for quick lookup: slug -> shortId
    const categoryMap: Record<string, string> = {};
    categories.forEach(cat => {
      if (cat.slug && cat.shortId) categoryMap[cat.slug] = cat.shortId;
    });

    const themeMap: Record<string, string> = {};
    themes.forEach(theme => {
      if (theme.slug && theme.shortId) themeMap[theme.slug] = theme.shortId;
    });

    const services = await Service.find({});
    let updatedServicesCount = 0;

    for (const service of services) {
      let needsSave = false;

      // Ensure service has shortId
      if (!service.shortId) {
        service.shortId = crypto.randomBytes(3).toString("hex");
        needsSave = true;
      }

      // Map categories
      if (service.category && Array.isArray(service.category)) {
        const newCategories = service.category.map((cat: string) => {
          return categoryMap[cat] || cat; // If it's a slug, map it to shortId, else leave it
        });

        // Check if anything changed
        if (JSON.stringify(newCategories) !== JSON.stringify(service.category)) {
          service.category = newCategories;
          needsSave = true;
        }
      }

      // Map themes
      if (service.theme && Array.isArray(service.theme)) {
        const newThemes = service.theme.map((t: string) => {
          return themeMap[t] || t; // If it's a slug, map it to shortId, else leave it
        });

        // Check if anything changed
        if (JSON.stringify(newThemes) !== JSON.stringify(service.theme)) {
          service.theme = newThemes;
          needsSave = true;
        }
      }

      if (needsSave) {
        await service.save();
        updatedServicesCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: "Migration completed successfully",
      stats: {
        totalCategories: categories.length,
        totalThemes: themes.length,
        totalServices: services.length,
        updatedServicesCount,
      }
    });
  } catch (error: any) {
    console.error("Migration error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
