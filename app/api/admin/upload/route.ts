import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const formData = await request.formData();
    const image = formData.get("image") as File;

    if (!image) {
      return Response.json({ error: "No image provided" }, { status: 400 });
    }

    // Convert to base64 for ImgBB
    const bytes = await image.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");

    const apiKey = process.env.IMGBB_API_KEY;
    if (!apiKey) {
      return Response.json({ error: "ImgBB API key not configured" }, { status: 500 });
    }

    const imgbbForm = new FormData();
    imgbbForm.append("key", apiKey);
    imgbbForm.append("image", base64);

    const res = await fetch("https://api.imgbb.com/1/upload", {
      method: "POST",
      body: imgbbForm,
    });

    const data = await res.json();

    if (!data.success) {
      return Response.json({ error: "Upload to ImgBB failed" }, { status: 500 });
    }

    return Response.json({
      url: data.data.url,
      thumb: data.data.thumb?.url,
      deleteUrl: data.data.delete_url,
    });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
