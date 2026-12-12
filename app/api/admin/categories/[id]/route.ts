import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import Category from "@/models/Category";
import Service from "@/models/Service";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";
import { deleteFromImgbb } from "@/lib/imgbb";
import { cleanSlug, escapeRegex } from "@/lib/category-theme";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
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
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();

    if (body.name !== undefined) {
      body.name = body.name.trim();
      if (!body.name) {
        return Response.json({ error: "Category name cannot be empty" }, { status: 400 });
      }
      if (!body.slug) {
        body.slug = cleanSlug(body.name);
      }
    }

    if (body.slug !== undefined) {
      body.slug = cleanSlug(body.slug);
    }

    if (body.name || body.slug) {
      const orConditions: any[] = [];
      if (body.name) {
        orConditions.push({ name: { $regex: `^${escapeRegex(body.name)}$`, $options: "i" } });
      }
      if (body.slug) {
        orConditions.push({ slug: body.slug });
      }

      const duplicate = await Category.findOne({
        _id: { $ne: id },
        $or: orConditions,
      }).lean();

      if (duplicate) {
        return Response.json(
          { error: `Category "${duplicate.name}" already exists with this name or slug.` },
          { status: 409 }
        );
      }
    }

    const category = await Category.findByIdAndUpdate(id, body, { new: true, runValidators: true }).lean();
    if (!category) return Response.json({ error: "Not found" }, { status: 404 });
    revalidateTag("categories", "max");
    return Response.json({ category });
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
