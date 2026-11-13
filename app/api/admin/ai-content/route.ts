import { getSession } from "@/lib/auth";
import { generateGeminiContent } from "@/lib/gemini-content";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const imageUrl = typeof body.imageUrl === "string" ? body.imageUrl.trim() : "";
    const categories = Array.isArray(body.categories)
      ? body.categories.filter((value: unknown): value is string => typeof value === "string")
      : [];
    const kidsThemes = Array.isArray(body.kidsThemes)
      ? body.kidsThemes.filter((value: unknown): value is string => typeof value === "string")
      : [];
    if (!imageUrl) {
      return NextResponse.json({ error: "An image is required for AI writing" }, { status: 400 });
    }

    const result = await generateGeminiContent({
      imageUrl,
      categories,
      kidsThemes,
      current: body.current,
      rewrite: body.rewrite === true,
    });
    return NextResponse.json({ gemini: result });
  } catch (error) {
    console.error("[admin/ai-content] generation failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate AI content" },
      { status: 502 }
    );
  }
}
