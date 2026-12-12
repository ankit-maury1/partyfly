import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";
import { deleteFromImgbb } from "@/lib/imgbb";
import { normalizeCategoryList, normalizeThemeList } from "@/lib/category-theme";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const { id } = await params;
    const [service, canonicalCats, canonicalThemes] = await Promise.all([
      Service.findById(id).lean(),
      Category.find({}).select("name slug shortId").lean(),
      KidsTheme.find({}).select("name slug shortId").lean(),
    ]);

    if (!service) return Response.json({ error: "Service not found" }, { status: 404 });

    const normalizedService = {
      ...service,
      category: normalizeCategoryList((service as any).category, canonicalCats),
      theme: normalizeThemeList((service as any).theme, canonicalThemes),
    };

    return Response.json({ service: normalizedService });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    body.updatedBy = session.name || session.email;

    if (body.category !== undefined || body.theme !== undefined) {
      const [canonicalCats, canonicalThemes] = await Promise.all([
        Category.find({}).select("name slug shortId").lean(),
        KidsTheme.find({}).select("name slug shortId").lean(),
      ]);

      if (body.category !== undefined) {
        body.category = normalizeCategoryList(body.category, canonicalCats);
        if (!body.category.length) {
          body.category = ["Birthday"];
        }
      }

      if (body.theme !== undefined) {
        body.theme = normalizeThemeList(body.theme, canonicalThemes);
      }
    }

    const service = await Service.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!service) return Response.json({ error: "Service not found" }, { status: 404 });

    revalidateTag("services", "max");
    revalidateTag("categories", "max");
    revalidateTag("kids-themes", "max");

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

    revalidateTag("services", "max");
    revalidateTag("categories", "max");
    revalidateTag("kids-themes", "max");
    
    return Response.json({ success: true });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
