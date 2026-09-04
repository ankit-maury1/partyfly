import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import { getSession } from "@/lib/auth";
import { deleteFromImgbb } from "@/lib/imgbb";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const { id } = await params;
    const service = await Service.findById(id).lean();
    if (!service) return Response.json({ error: "Service not found" }, { status: 404 });
    return Response.json({ service });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    body.updatedBy = session.name || session.email;

    const service = await Service.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!service) return Response.json({ error: "Service not found" }, { status: 404 });
    return Response.json({ service });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const { id } = await params;
    const service = await Service.findById(id);
    if (!service) return Response.json({ error: "Service not found" }, { status: 404 });
    
    if (service.imageDeleteUrl) {
      await deleteFromImgbb(service.imageDeleteUrl);
    }
    if (service.images && service.images.length > 0) {
      for (const img of service.images) {
        if (img.deleteUrl) {
          await deleteFromImgbb(img.deleteUrl);
        }
      }
    }
    await service.deleteOne();
    
    return Response.json({ success: true });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
