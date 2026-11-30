import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import KidsTheme from "@/models/KidsTheme";
import {
  getPublicKidsThemeName,
  getPublicKidsThemeSlug,
} from "@/lib/public-kids-theme-name";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await dbConnect();
    const themes = await KidsTheme.find({ isActive: true })
      .select("name slug imageUrl altText gender shortId order -_id")
      .sort({ order: 1 })
      .lean();

    return NextResponse.json(
      themes.map((theme: any) => ({
        name: getPublicKidsThemeName(theme.name, theme.slug),
        slug: getPublicKidsThemeSlug(theme.name, theme.slug),
        imageUrl: theme.imageUrl || "",
        altText: getPublicKidsThemeName(theme.altText || theme.name, theme.slug),
        gender: theme.gender || "both",
        shortId: theme.shortId || "",
        order: theme.order || 0,
      })),
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[/api/kids-themes] Failed to fetch themes:", error);
    return NextResponse.json(
      { error: "Unable to load themes" },
      { status: 500 }
    );
  }
}
