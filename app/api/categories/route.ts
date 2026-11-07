import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Category from "@/models/Category";

export async function GET() {
  try {
    await dbConnect();
    const categories = await Category.find({ isActive: true })
      .select("name slug shortId imageUrl description icon order count -__v")
      .sort({ order: 1, name: 1 })
      .lean();
    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json([], { status: 500 });
  }
}
