import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Service from "@/models/Service";
import { getSession, hasAdminAccess } from "@/lib/auth";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await dbConnect();
    
    // Find all services
    const services = await Service.find({});
    let modifiedCount = 0;

    for (const service of services) {
      let needsSave = false;

      // 1. Migrate shortId
      if (!service.shortId) {
        service.shortId = crypto.randomBytes(3).toString("hex");
        needsSave = true;
      }

      // 2. Migrate category to array if it's currently a string
      // (Mongoose handles type casting, but if it was saved as a raw string previously, we can force it into an array)
      if (typeof service.category === "string") {
        service.category = [service.category];
        needsSave = true;
      } else if (!Array.isArray(service.category)) {
        service.category = [];
        needsSave = true;
      }

      // 3. Migrate theme to array if it's currently a string
      if (typeof service.theme === "string") {
        if (service.theme) {
          service.theme = [service.theme];
        } else {
          service.theme = [];
        }
        needsSave = true;
      } else if (!Array.isArray(service.theme)) {
        service.theme = [];
        needsSave = true;
      }

      if (needsSave) {
        await service.save();
        modifiedCount++;
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Successfully migrated ${modifiedCount} services.` 
    });
  } catch (error: any) {
    console.error("Migration error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
