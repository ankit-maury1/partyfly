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
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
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
    const isServiceImage = type === "service";
    const isKidsThemeImage = type === "kids-theme" || type === "kids-themes" || type === "kid-theme";

    let base64: string;

    if (isServiceImage) {
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Validate image format/validity using sharp metadata
      let metadata;
      try {
        metadata = await sharp(buffer).metadata();
      } catch {
        return Response.json({ error: "Invalid or unsupported image file format" }, { status: 400 });
      }

      const isWebp = metadata.format === "webp" || image.type === "image/webp" || image.name.toLowerCase().endsWith(".webp");
      let processedBuffer: Buffer;

      if (isWebp) {
        // If image is already WebP, check if dimensions exceed the limit
        const needsResize = (metadata.width && metadata.width > MAX_DIMENSION) || (metadata.height && metadata.height > MAX_DIMENSION);
        if (needsResize) {
          processedBuffer = await sharp(buffer)
            .resize({
              width: MAX_DIMENSION,
              height: MAX_DIMENSION,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: SERVICE_WEBP_QUALITY })
            .toBuffer();
        } else {
          processedBuffer = buffer;
        }
      } else {
        // Convert to WebP and resize if necessary
        processedBuffer = await sharp(buffer)
          .resize({
            width: MAX_DIMENSION,
            height: MAX_DIMENSION,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: SERVICE_WEBP_QUALITY })
          .toBuffer();
      }

      base64 = processedBuffer.toString("base64");
    } else if (isKidsThemeImage) {
      const bytes = await image.arrayBuffer();
      const buffer = Buffer.from(bytes);

      // Validate image format/validity using sharp metadata
      let metadata;
      try {
        metadata = await sharp(buffer).metadata();
      } catch {
        return Response.json({ error: "Invalid or unsupported image file format" }, { status: 400 });
      }

      // Convert to WebP at 65% quality and resize if necessary
      const processedBuffer = await sharp(buffer)
        .resize({
          width: MAX_DIMENSION,
          height: MAX_DIMENSION,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: KIDS_THEME_WEBP_QUALITY })
        .toBuffer();

      base64 = processedBuffer.toString("base64");
    } else {
      // Keep existing non-service upload path unchanged (themes, categories, etc.)
      const bytes = await image.arrayBuffer();
      base64 = Buffer.from(bytes).toString("base64");
    }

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
      return Response.json({ error: data.error || "Image host rejected the upload" }, { status: 502 });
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
