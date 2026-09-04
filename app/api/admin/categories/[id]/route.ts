import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import Category from "@/models/Category";
import Service from "@/models/Service";
import { getSession } from "@/lib/auth";
import { deleteFromImgbb } from "@/lib/imgbb";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const category = await Category.findById(id).lean();
    if (!category) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ category });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    const category = await Category.findByIdAndUpdate(id, body, { new: true, runValidators: true }).lean();
    if (!category) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ category });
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
    const category = await Category.findById(id);
    if (category) {
      // 1. Delete category's own image from ImgBB
      if (category.imageDeleteUrl) {
        await deleteFromImgbb(category.imageDeleteUrl);
      }
      
      // 2. Cascade delete all Services belonging to this category and clean up their images
      const services = await Service.find({ category: category.slug });
      for (const service of services) {
        if (service.imageDeleteUrl) {
          await deleteFromImgbb(service.imageDeleteUrl);
        }
        await service.deleteOne();
      }

      await category.deleteOne();
    }
    return Response.json({ success: true });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
