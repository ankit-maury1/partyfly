export const ADMIN_ROLES = ["admin", "superadmin", "reviewer"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export const DEFAULT_ADMIN_ROLE: AdminRole = "admin";

export const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Admin",
  superadmin: "Super Admin",
  reviewer: "Reviewer",
};

/**
 * All existing admin panel modules and read/view API endpoints are mapped to
 * `admin`, `superadmin`, and `reviewer` so Play Store reviewers can log in
 * and inspect everything.
 */
export const ALL_ADMIN_ACCESS_ROLES: readonly AdminRole[] = ADMIN_ROLES;

export const DELETE_ALLOWED_ROLES: readonly AdminRole[] = ["admin", "superadmin"];

export const SUPERADMIN_ONLY_ROLES: readonly AdminRole[] = ["superadmin"];

export function normalizeAdminRole(role: unknown): AdminRole | null {
  if (typeof role !== "string") return null;
  const normalized = role.trim().toLowerCase();
  if (normalized === "admin") return "admin";
  if (normalized === "superadmin" || normalized === "super-admin") {
    return "superadmin";
  }
  if (
    normalized === "reviewer" ||
    normalized === "playstore-reviewer" ||
    normalized === "playstore_reviewer"
  ) {
    return "reviewer";
  }
  return null;
}

export function isAdminRole(role: unknown): role is AdminRole {
  return normalizeAdminRole(role) !== null;
}

export function isSuperadminRole(role: unknown): boolean {
  return normalizeAdminRole(role) === "superadmin";
}

export function isReviewerRole(role: unknown): boolean {
  return normalizeAdminRole(role) === "reviewer";
}

export function canDeleteAdminResources(role: unknown): boolean {
  return hasRequiredRole(role, DELETE_ALLOWED_ROLES);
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
