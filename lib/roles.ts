export const ADMIN_ROLES = ["admin", "superadmin"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const DEFAULT_ADMIN_ROLE: AdminRole = "admin";

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Admin",
  superadmin: "Super Admin",
};

/**
 * All existing admin panel modules and API endpoints are mapped to both
 * `admin` and `superadmin` by default so current functionality continues
 * working seamlessly as `superadmin`-only capabilities are introduced.
 */
export const ALL_ADMIN_ACCESS_ROLES: readonly AdminRole[] = ADMIN_ROLES;

export const SUPERADMIN_ONLY_ROLES: readonly AdminRole[] = ["superadmin"];

export function normalizeAdminRole(role: unknown): AdminRole | null {
  if (typeof role !== "string") return null;
  const normalized = role.trim().toLowerCase();
  if (normalized === "admin") return "admin";
  if (normalized === "superadmin" || normalized === "super-admin") {
    return "superadmin";
  }
  return null;
}

export function isAdminRole(role: unknown): role is AdminRole {
  return normalizeAdminRole(role) !== null;
}

export function isSuperadminRole(role: unknown): boolean {
  return normalizeAdminRole(role) === "superadmin";
}

export function hasRequiredRole(
  role: unknown,
  allowedRoles: readonly AdminRole[] = ALL_ADMIN_ACCESS_ROLES
): boolean {
  const normalized = normalizeAdminRole(role);
  return normalized !== null && allowedRoles.includes(normalized);
}

export function getRoleLabel(role: unknown): string {
  const normalized = normalizeAdminRole(role) ?? DEFAULT_ADMIN_ROLE;
  return ROLE_LABELS[normalized];
}
