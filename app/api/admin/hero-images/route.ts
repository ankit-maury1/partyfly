import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import HeroImage from "@/models/HeroImage";
import { getSession, hasAdminAccess } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const images = await HeroImage.find().sort({ order: 1 }).lean();
    return Response.json({ images });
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
    const image = await HeroImage.create(body);
    revalidateTag("heroImages", { expire: 0 });
    return Response.json({ image }, { status: 201 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}