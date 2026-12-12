import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import HeroImage from "@/models/HeroImage";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";
import { deleteFromImgbb } from "@/lib/imgbb";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const image = await HeroImage.findById(id).lean();
    if (!image) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ image });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const image = await HeroImage.findByIdAndUpdate(id, body, { new: true, runValidators: true }).lean();
    if (!image) return Response.json({ error: "Not found" }, { status: 404 });
    revalidateTag("heroImages", "max");
    return Response.json({ image });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasAdminAccess(session, DELETE_ALLOWED_ROLES)) {
    return Response.json(
      { error: "Forbidden. Reviewer account cannot delete any data." },
      { status: 403 }
    );
  }
  try {
    await dbConnect();
    const { id } = await params;
    const image = await HeroImage.findById(id);
    if (image) {
      if (image.imageDeleteUrl) {
        await deleteFromImgbb(image.imageDeleteUrl);
      }
      await image.deleteOne();
      revalidateTag("heroImages", "max");
    }
    return Response.json({ success: true });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
