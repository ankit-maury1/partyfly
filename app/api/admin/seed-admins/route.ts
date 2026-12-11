import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import { hashPassword, getSession, hasAdminAccess } from "@/lib/auth";
import { DEFAULT_ADMIN_ROLE } from "@/lib/roles";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Admin seeding is disabled in production environments." },
      { status: 403 },
    );
  }

  const session = await getSession();
  if (!hasAdminAccess(session)) {
    return NextResponse.json(
      { error: "Unauthorized. Admin session required." },
      { status: 401 },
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
        role: DEFAULT_ADMIN_ROLE,
        isActive: true,
      },
      { upsert: true, new: true },
    );

    // 2. Email/Password User (Admin)
    const hashedPassword = await hashPassword("12345678");
    await AdminUser.findOneAndUpdate(
      { email: "test@partyfly.in" },
      {
        email: "test@partyfly.in",
        name: "Test Admin",
        password: hashedPassword,
        role: DEFAULT_ADMIN_ROLE,
        isActive: true,
      },
      { upsert: true, new: true },
    );

    // 3. Email/Password User (Superadmin)
    const superadminPassword = await hashPassword("SuperAdmin@123");
    await AdminUser.findOneAndUpdate(
      { email: "superadmin@partyfly.in" },
      {
        email: "superadmin@partyfly.in",
        name: "Super Admin",
        password: superadminPassword,
        provider: "email",
        role: "superadmin",
        isActive: true,
      },
      { upsert: true, new: true },
    );

    return NextResponse.json({
      success: true,
      message: "Admins seeded successfully",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
