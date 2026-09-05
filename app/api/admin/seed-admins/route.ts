import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import { hashPassword, getSession } from "@/lib/auth";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Admin seeding is disabled in production environments." },
      { status: 403 }
    );
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Admin session required." },
      { status: 401 }
    );
  }

  try {
    await dbConnect();

    // 1. Google Auth User (No password needed)
    await AdminUser.findOneAndUpdate(
      { email: "ankit.maury168@gmail.com" },
      {
        email: "ankit.maury168@gmail.com",
        name: "Ankit Maurya",
        role: "admin",
        isActive: true,
      },
      { upsert: true, new: true }
    );

    // 2. Email/Password User
    const hashedPassword = await hashPassword("12345678");
    await AdminUser.findOneAndUpdate(
      { email: "test@partyfly.in" },
      {
        email: "test@partyfly.in",
        name: "Test Admin",
        password: hashedPassword,
        role: "admin",
        isActive: true,
      },
      { upsert: true, new: true }
    );

    return NextResponse.json({ success: true, message: "Admins seeded successfully" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
