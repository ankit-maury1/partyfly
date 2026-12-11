import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import Testimonial from "@/models/Testimonial";
import { getSession, hasAdminAccess } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const testimonials = await Testimonial.find().sort({ createdAt: -1 }).lean();
    return Response.json({ testimonials });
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
    if (!body.initials && body.name) {
      body.initials = body.name.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
    }
    const testimonial = await Testimonial.create(body);
    return Response.json({ testimonial }, { status: 201 });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
