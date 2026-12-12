import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import KidsTheme from "@/models/KidsTheme";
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
    const theme = await KidsTheme.findById(id).lean();
    if (!theme) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json({ theme });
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

    const existing = await KidsTheme.findById(id);
    if (!existing) return Response.json({ error: "Not found" }, { status: 404 });

    if (body.name !== undefined) {
      body.name = body.name.trim();
      if (!body.name) {
        return Response.json({ error: "Theme name cannot be empty" }, { status: 400 });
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

      const duplicate = await KidsTheme.findOne({
        _id: { $ne: id },
        $or: orConditions,
      }).lean();

      if (duplicate) {
        return Response.json(
          { error: `Kids theme "${duplicate.name}" already exists with this name or slug.` },
          { status: 409 }
        );
      }
    }

    // If image is changed or removed, delete the old image from ImgBB
    if (
      existing.imageDeleteUrl &&
      body.imageUrl !== undefined &&
      body.imageUrl !== existing.imageUrl &&
      body.imageDeleteUrl !== existing.imageDeleteUrl
    ) {
      deleteFromImgbb(existing.imageDeleteUrl).catch((err) => {
        console.warn("Failed to delete old theme image:", err);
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
    const theme = await KidsTheme.findById(id);
    if (theme) {
      if (theme.imageDeleteUrl) {
        await deleteFromImgbb(theme.imageDeleteUrl).catch((err) => {
          console.warn("Failed to delete theme image:", err);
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
