import { getSession, hasAdminAccess } from "@/lib/auth";
import { generateGeminiContent } from "@/lib/gemini-content";
import { checkRateLimit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const rateLimit = checkRateLimit(`ai-content:${clientIp}`, {
    windowMs: 60_000,
    maxAttempts: 5,
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many AI requests. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rateLimit.resetIn / 1000)) },
      }
    );
  }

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
