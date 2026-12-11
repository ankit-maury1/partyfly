import { NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import { services } from "@/data/services";
import { getSession, hasAdminAccess } from "@/lib/auth";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Seeding is permanently disabled in production environments." },
      { status: 403 }
    );
  }

  const session = await getSession();
  if (!hasAdminAccess(session)) {
    return NextResponse.json(
      { error: "Unauthorized. Admin credentials required to seed database." },
      { status: 401 }
    );
  }

  try {
    await dbConnect();

    // Clear existing services
    await Service.deleteMany({});

    // Prepare data for insertion (remove string _id to let Mongoose generate ObjectIds)
    const servicesToInsert = services.map(({ _id, ...rest }) => ({
      ...rest,
    }));

    // Insert mock data
    const inserted = await Service.insertMany(servicesToInsert);

    return NextResponse.json({
      message: "Successfully seeded the database",
      count: inserted.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { message: "Error seeding database", error: error.message },
      { status: 500 }
    );
  }
}
