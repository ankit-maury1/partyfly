import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import sharp from "sharp";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

// Image upload optimization configurations
const SERVICE_WEBP_QUALITY = 82;
const KIDS_THEME_WEBP_QUALITY = 65;
const MAX_DIMENSION = 1600;
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB
const IMGBB_TIMEOUT_MS = 30_000;

function uploadError(
  stage: string,
  code: string,
  status: number,
  error: string,
  details?: unknown,
) {
  const requestId = randomUUID();
  console.error(`[image-upload:${stage}] ${code} ${requestId}`, details ?? error);
  return Response.json(
    {
      success: false,
      error,
      code,
      stage,
      requestId,
    },
    { status },
  );
}

export async function POST(request: NextRequest) {
  try {
    let session;
    try {
      session = await getSession();
    } catch (error) {
      return uploadError(
        "authentication",
        "AUTH_CHECK_FAILED",
        500,
        "Could not verify authentication",
        error,
      );
    }
    if (!session) {
      return uploadError(
        "authentication",
        "UNAUTHORIZED",
        401,
        "Unauthorized",
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch (error) {
      return uploadError(
        "multipart-request",
        "INVALID_MULTIPART_REQUEST",
        400,
        "The multipart upload request was malformed",
        error,
      );
    }
    const image = formData.get("image");

    if (!(image instanceof File)) {
      return uploadError(
        "request-validation",
        "NO_IMAGE",
        400,
        "No image provided",
      );
    }

    // 1. Validate that the uploaded file is actually an image and enforce a maximum upload size
    if (!image.type.startsWith("image/")) {
      return uploadError(
        "request-validation",
        "INVALID_IMAGE_TYPE",
        400,
        "Uploaded file is not an image",
      );
    }

    if (image.size > MAX_UPLOAD_SIZE) {
      return uploadError(
        "request-validation",
        "IMAGE_TOO_LARGE",
        400,
        "Image size exceeds the 10MB limit",
      );
    }

    const type = request.nextUrl.searchParams.get("type");
    const isKidsThemeImage =
      type === "kids-theme" || type === "kids-themes" || type === "kid-theme";

    let buffer: Buffer;
    try {
      buffer = Buffer.from(await image.arrayBuffer());
    } catch (error) {
      return uploadError(
        "request-reading",
        "IMAGE_READ_FAILED",
        400,
        "Could not read the selected image",
        error,
      );
    }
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
          quality: isKidsThemeImage
            ? KIDS_THEME_WEBP_QUALITY
            : SERVICE_WEBP_QUALITY,
        })
        .toBuffer();
    } catch (error) {
      return uploadError(
        "image-processing",
        "IMAGE_PROCESSING_FAILED",
        400,
        "The selected image could not be processed. Please choose a JPG, PNG, or WebP image.",
        error,
      );
    }

    const base64 = processedBuffer.toString("base64");

    const apiKey = process.env.IMGBB_API_KEY?.trim();
    if (
      !apiKey ||
      apiKey === "YOUR_IMGBB_API_KEY_HERE" ||
      apiKey.includes("YOUR_")
    ) {
      return uploadError(
        "environment",
        "IMGBB_API_KEY_MISSING",
        503,
        "Image uploads are not configured on this deployment",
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
      const message =
        error instanceof Error && error.name === "TimeoutError"
          ? "Image host timed out. Please try again."
          : "Could not connect to the image host. Please try again.";
      return uploadError(
        "imgbb-network",
        error instanceof Error && error.name === "TimeoutError"
          ? "IMGBB_TIMEOUT"
          : "IMGBB_CONNECTION_FAILED",
        502,
        message,
        error,
      );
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
      return uploadError(
        "imgbb-response",
        "IMGBB_INVALID_RESPONSE",
        502,
        `Image host returned an invalid response (${res.status})`,
        { httpStatus: res.status },
      );
    }

    if (!res.ok || !data.success || !data.data?.url) {
      const errorMessage =
        typeof data.error === "string"
          ? data.error
          : `Image host rejected the upload (HTTP ${res.status})`;
      return uploadError(
        "imgbb-upload",
        "IMGBB_REJECTED",
        502,
        errorMessage,
        { httpStatus: res.status },
      );
    }

    return Response.json({
      url: data.data.url,
      thumb: data.data.thumb?.url,
      deleteUrl: data.data.delete_url,
    });
  } catch (error) {
    return uploadError(
      "unexpected",
      "IMAGE_UPLOAD_INTERNAL_ERROR",
      500,
      error instanceof Error
        ? error.message
        : "Image upload failed unexpectedly",
      error,
    );
  }
}
