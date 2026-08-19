import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import KidsTheme from "@/models/KidsTheme";
import { getSession } from "@/lib/auth";
import { deleteFromImgbb } from "@/lib/imgbb";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const theme = await KidsTheme.findById(id).lean();
    if (!theme) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ theme });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();

    const existing = await KidsTheme.findById(id);
    if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

    // If image is changed or removed, delete the old image from ImgBB
    if (
      existing.imageDeleteUrl &&
      body.imageUrl !== undefined &&
      body.imageUrl !== existing.imageUrl &&
      body.imageDeleteUrl !== existing.imageDeleteUrl
    ) {
      deleteFromImgbb(existing.imageDeleteUrl).catch((err) => {
        console.warn("Failed to delete old theme image from ImgBB:", err);
      });
    }

    const theme = await KidsTheme.findByIdAndUpdate(id, body, { new: true, runValidators: true }).lean();
    revalidateTag("kids-themes", "max");
    return Response.json({ theme });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const theme = await KidsTheme.findById(id);
    if (theme) {
      if (theme.imageDeleteUrl) {
        await deleteFromImgbb(theme.imageDeleteUrl).catch((err) => {
          console.warn("Failed to delete theme image from ImgBB:", err);
        });
      }
      await theme.deleteOne();
      revalidateTag("kids-themes", "max");
    }
    return Response.json({ success: true });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
