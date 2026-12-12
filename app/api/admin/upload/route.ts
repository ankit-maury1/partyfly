import { NextRequest } from "next/server";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { addLogoWatermark } from "@/lib/watermark-image";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB
const IMGBB_TIMEOUT_MS = 30_000;
let cachedWatermarkLogo: Buffer | undefined;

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
    if (!hasAdminAccess(session)) {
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

    let logoBuffer: Buffer;
    try {
      cachedWatermarkLogo ??= await readFile(join(process.cwd(), "public", "logo.png"));
      logoBuffer = cachedWatermarkLogo;
    } catch (error) {
      return uploadError(
        "image-processing",
        "WATERMARK_LOGO_UNAVAILABLE",
        500,
        "Could not load the image watermark",
        error,
      );
    }

    try {
      buffer = await addLogoWatermark(buffer, logoBuffer);
    } catch (error) {
      return uploadError(
        "image-processing",
        "IMAGE_PROCESSING_FAILED",
        400,
        "Could not process this image. Please choose a supported image file.",
        error,
      );
    }

    const base64 = buffer.toString("base64");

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
