import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import dbConnect from "@/lib/mongodb";
import SiteConfigModel from "@/models/SiteConfig";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { SUPERADMIN_ONLY_ROLES } from "@/lib/roles";
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  getMaintenanceStatus,
  invalidateMaintenanceCache,
} from "@/lib/maintenance";

export const dynamic = "force-dynamic";

async function requireSuperadmin() {
  const session = await getSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!hasAdminAccess(session, SUPERADMIN_ONLY_ROLES)) {
    return {
      errorResponse: NextResponse.json(
        { error: "Forbidden. Superadmin access required." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function GET() {
  const auth = await requireSuperadmin();
  if (auth.errorResponse) return auth.errorResponse;

  const status = await getMaintenanceStatus({ bypassCache: true });
  return NextResponse.json({ status });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireSuperadmin();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    if (typeof body?.isDown !== "boolean") {
      return NextResponse.json(
        { error: "Invalid request: 'isDown' boolean is required." },
        { status: 400 }
      );
    }

    const message =
      typeof body.message === "string" && body.message.trim()
        ? body.message.trim()
        : DEFAULT_MAINTENANCE_MESSAGE;

    await dbConnect();

    const maintenanceUpdate = {
      isDown: body.isDown,
      message,
      updatedAt: new Date(),
      updatedBy: auth.session.email,
    };

    let config = await SiteConfigModel.findOne();
    if (!config) {
      config = await SiteConfigModel.create({ maintenance: maintenanceUpdate });
    } else {
      config.set("maintenance", maintenanceUpdate);
      await config.save();
    }

    invalidateMaintenanceCache();
    revalidateTag("siteConfig", "max");

    return NextResponse.json({
      success: true,
      status: {
        isDown: maintenanceUpdate.isDown,
        message: maintenanceUpdate.message,
        updatedAt: maintenanceUpdate.updatedAt.toISOString(),
        updatedBy: maintenanceUpdate.updatedBy,
      },
    });
  } catch (error) {
    console.error("[site-status] PATCH error:", error);
    return NextResponse.json(
      { error: "Failed to update website status." },
      { status: 500 }
    );
  }
}
