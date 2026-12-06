import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import KidsTheme from "@/models/KidsTheme";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { cleanSlug, escapeRegex } from "@/lib/category-theme";

export async function GET() {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const themes = await KidsTheme.find().sort({ order: 1, name: 1 }).lean();
    return Response.json({ themes });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const body = await request.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name) {
      return Response.json({ error: "Kids theme name is required" }, { status: 400 });
    }

    const slug = cleanSlug(body.slug || name);
    if (!slug) {
      return Response.json({ error: "Valid kids theme slug is required" }, { status: 400 });
    }

    // Duplicate prevention: check by name (case-insensitive) or slug
    const existing = await KidsTheme.findOne({
      $or: [
        { name: { $regex: `^${escapeRegex(name)}$`, $options: "i" } },
        { slug: slug },
      ],
    }).lean();

    if (existing) {
      return Response.json(
        {
          error: `Kids theme "${existing.name}" already exists. Duplicate theme names are not permitted.`,
          existingTheme: existing,
        },
        { status: 409 }
      );
    }

    body.name = name;
    body.slug = slug;

    const theme = await KidsTheme.create(body);
    revalidateTag("kids-themes", "max");
    return Response.json({ theme }, { status: 201 });
  } catch (error: any) {
    if (error.code === 11000) {
      return Response.json(
        { error: "A kids theme with this name or slug already exists." },
        { status: 409 }
      );
    }
    return Response.json({ error: error.message }, { status: 500 });
  }
}
