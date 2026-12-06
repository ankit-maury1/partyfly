import dbConnect from "@/lib/mongodb";
import SiteConfigModel from "@/models/SiteConfig";

export const DEFAULT_MAINTENANCE_MESSAGE =
  "This website is taken down please visit again soon";

export interface MaintenanceStatus {
  isDown: boolean;
  message: string;
  updatedAt: string | null;
  updatedBy: string;
}

const CACHE_TTL_MS = 3_000;

let cachedStatus: MaintenanceStatus | null = null;
let cacheExpiresAt = 0;

export function invalidateMaintenanceCache(): void {
  cachedStatus = null;
  cacheExpiresAt = 0;
}

export async function getMaintenanceStatus(
  options?: { bypassCache?: boolean }
): Promise<MaintenanceStatus> {
  const now = Date.now();
  if (!options?.bypassCache && cachedStatus && now < cacheExpiresAt) {
    return cachedStatus;
  }

  try {
    await dbConnect();
    const doc = await SiteConfigModel.findOne()
      .select("maintenance")
      .lean<{
        maintenance?: {
          isDown?: boolean;
          message?: string;
          updatedAt?: Date | string | null;
          updatedBy?: string;
        };
      }>();

    const maintenance = doc?.maintenance;
    const status: MaintenanceStatus = {
      isDown: Boolean(maintenance?.isDown),
      message:
        (typeof maintenance?.message === "string" && maintenance.message.trim()) ||
        DEFAULT_MAINTENANCE_MESSAGE,
      updatedAt: maintenance?.updatedAt
        ? new Date(maintenance.updatedAt).toISOString()
        : null,
      updatedBy: maintenance?.updatedBy || "",
    };

    cachedStatus = status;
    cacheExpiresAt = now + CACHE_TTL_MS;
    return status;
  } catch (error) {
    console.error("[maintenance] Failed to read maintenance status:", error);
    return (
      cachedStatus ?? {
        isDown: false,
        message: DEFAULT_MAINTENANCE_MESSAGE,
        updatedAt: null,
        updatedBy: "",
      }
    );
  }
}
