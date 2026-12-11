import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { normalizeCategoryList, normalizeThemeList, cleanSlug } from "@/lib/category-theme";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();

    // 1. Clean Category slugs if they have trailing hashes
    const categories = await Category.find({});
    let cleanedCatsCount = 0;
    for (const cat of categories) {
      const properSlug = cleanSlug(cat.slug || cat.name);
      if (properSlug && cat.slug !== properSlug) {
        cat.slug = properSlug;
        await cat.save();
        cleanedCatsCount++;
      }
    }

    // 2. Clean KidsTheme slugs if they have trailing hashes
    const themes = await KidsTheme.find({});
    let cleanedThemesCount = 0;
    for (const theme of themes) {
      const properSlug = cleanSlug(theme.slug || theme.name);
      if (properSlug && theme.slug !== properSlug) {
        theme.slug = properSlug;
        await theme.save();
        cleanedThemesCount++;
      }
    }

    // 3. Load latest canonical options
    const canonicalCats = categories.map((c) => ({
      name: c.name,
      slug: c.slug,
      shortId: c.shortId,
    }));
    const canonicalThemes = themes.map((t) => ({
      name: t.name,
      slug: t.slug,
      shortId: t.shortId,
    }));

    // 4. Iterate over all Services and normalize categories & themes
    const services = await Service.find({});
    let updatedServicesCount = 0;

    for (const service of services) {
      const origCat = JSON.stringify(service.category || []);
      const origTheme = JSON.stringify(service.theme || []);

      const normalizedCat = normalizeCategoryList(service.category, canonicalCats);
      const normalizedTheme = normalizeThemeList(service.theme, canonicalThemes);

      const hasCatChanged = JSON.stringify(normalizedCat) !== origCat;
      const hasThemeChanged = JSON.stringify(normalizedTheme) !== origTheme;

      if (hasCatChanged || hasThemeChanged) {
        service.category = normalizedCat.length > 0 ? normalizedCat : ["Birthday"];
        service.theme = normalizedTheme;
        await service.save();
        updatedServicesCount++;
      }
    }

    revalidateTag("services", "max");
    revalidateTag("categories", "max");
    revalidateTag("kids-themes", "max");

    return NextResponse.json({
      success: true,
      cleanedCatsCount,
      cleanedThemesCount,
      updatedServicesCount,
      message: `Cleaned ${updatedServicesCount} services, ${cleanedCatsCount} categories, and ${cleanedThemesCount} kids themes.`,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
