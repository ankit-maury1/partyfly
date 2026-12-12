import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import { hashPassword, getSession, hasAdminAccess } from "@/lib/auth";
import { DEFAULT_ADMIN_ROLE } from "@/lib/roles";
import { upsertAdminUserByEmail } from "@/lib/admin-users";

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
    await upsertAdminUserByEmail("ankit.maury168@gmail.com", {
        name: "Ankit Maurya",
        role: DEFAULT_ADMIN_ROLE,
        isActive: true,
    });

    // 2. Email/Password User (Admin)
    const hashedPassword = await hashPassword("12345678");
    await upsertAdminUserByEmail("test@partyfly.in", {
        name: "Test Admin",
        password: hashedPassword,
        role: DEFAULT_ADMIN_ROLE,
        isActive: true,
    });

    // 3. Email/Password User (Superadmin)
    const superadminPassword = await hashPassword("SuperAdmin@123");
    await upsertAdminUserByEmail("superadmin@partyfly.in", {
        name: "Super Admin",
        password: superadminPassword,
        provider: "email",
        role: "superadmin",
        isActive: true,
    });

    // 4. Email/Password User (Play Store Reviewer - cannot delete anything)
    const reviewerPassword = await hashPassword("PlayStore@2026");
    await upsertAdminUserByEmail("playstore@partyfly.in", {
        name: "Play Store Reviewer",
        password: reviewerPassword,
        provider: "email",
        role: "reviewer",
        isActive: true,
    });

    return NextResponse.json({
      success: true,
      message: "Admins seeded successfully",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
