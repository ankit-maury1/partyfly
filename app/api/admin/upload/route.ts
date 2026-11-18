import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import sharp from "sharp";

export const runtime = "nodejs";

// Image upload optimization configurations
const SERVICE_WEBP_QUALITY = 82;
const KIDS_THEME_WEBP_QUALITY = 65;
const MAX_DIMENSION = 1600;
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB
const IMGBB_TIMEOUT_MS = 30_000;

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const formData = await request.formData();
    const image = formData.get("image");

    if (!(image instanceof File)) {
      return Response.json({ error: "No image provided" }, { status: 400 });
    }

    // 1. Validate that the uploaded file is actually an image and enforce a maximum upload size
    if (!image.type.startsWith("image/")) {
      return Response.json({ error: "Uploaded file is not an image" }, { status: 400 });
    }

    if (image.size > MAX_UPLOAD_SIZE) {
      return Response.json({ error: "Image size exceeds the 10MB limit" }, { status: 400 });
    }

    const type = request.nextUrl.searchParams.get("type");
    const isKidsThemeImage = type === "kids-theme" || type === "kids-themes" || type === "kid-theme";

    const buffer = Buffer.from(await image.arrayBuffer());
    let processedBuffer: Buffer;

    try {
      // Decode every image before sending it to ImgBB. This catches files whose
      // MIME type was spoofed and makes all upload callers use the same format.
      await sharp(buffer).metadata();
      processedBuffer = await sharp(buffer)
        .rotate()
        .resize({
          width: MAX_DIMENSION,
          height: MAX_DIMENSION,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({
          quality: isKidsThemeImage ? KIDS_THEME_WEBP_QUALITY : SERVICE_WEBP_QUALITY,
        })
        .toBuffer();
    } catch (error) {
      console.error("Image processing failed:", error);
      return Response.json(
        { error: "The selected image could not be processed. Please choose a JPG, PNG, or WebP image." },
        { status: 400 }
      );
    }

    const base64 = processedBuffer.toString("base64");

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      console.error("Image upload unavailable: IMGBB_API_KEY is not configured");
      return Response.json(
        { error: "Image uploads are not configured on this deployment" },
        { status: 503 }
      );
    }

    const imgbbForm = new FormData();
    imgbbForm.append("key", apiKey);
    imgbbForm.append("image", base64);

    let res: Response;
    try {
      res = await fetch("https://api.imgbb.com/1/upload", {
        method: "POST",
        body: imgbbForm,
        signal: AbortSignal.timeout(IMGBB_TIMEOUT_MS),
      });
    } catch (error) {
      const message = error instanceof Error && error.name === "TimeoutError"
        ? "Image host timed out. Please try again."
        : "Could not connect to the image host. Please try again.";
      return Response.json({ error: message }, { status: 502 });
    }

    const responseText = await res.text();
    let data: {
      success?: boolean;
      data?: { url?: string; thumb?: { url?: string }; delete_url?: string };
      error?: string;
    };
    try {
      data = JSON.parse(responseText);
    } catch {
      return Response.json(
        { error: `Image host returned an invalid response (${res.status})` },
        { status: 502 }
      );
    }

    if (!res.ok || !data.success || !data.data?.url) {
      const errorMessage =
        typeof data.error === "string"
          ? data.error
          : "Image host rejected the upload";
      return Response.json({ error: errorMessage }, { status: 502 });
    }

    return Response.json({
      url: data.data.url,
      thumb: data.data.thumb?.url,
      deleteUrl: data.data.delete_url,
    });
  } catch (error) {
    console.error("Image upload failed:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Image upload failed unexpectedly" },
      { status: 500 }
    );
  }
}
