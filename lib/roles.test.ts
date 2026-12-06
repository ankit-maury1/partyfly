import { describe, it, expect } from "vitest";
import {
  ADMIN_ROLES,
  ALL_ADMIN_ACCESS_ROLES,
  DEFAULT_ADMIN_ROLE,
  SUPERADMIN_ONLY_ROLES,
  getRoleLabel,
  hasRequiredRole,
  isAdminRole,
  isSuperadminRole,
  normalizeAdminRole,
} from "./roles";

describe("admin and superadmin role helpers", () => {
  it("defines canonical admin and superadmin roles", () => {
    expect(ADMIN_ROLES).toEqual(["admin", "superadmin"]);
    expect(DEFAULT_ADMIN_ROLE).toBe("admin");
    expect(ALL_ADMIN_ACCESS_ROLES).toEqual(["admin", "superadmin"]);
    expect(SUPERADMIN_ONLY_ROLES).toEqual(["superadmin"]);
  });

  it("normalizes valid role variants and rejects unknown roles", () => {
    expect(normalizeAdminRole("admin")).toBe("admin");
    expect(normalizeAdminRole(" ADMIN ")).toBe("admin");
    expect(normalizeAdminRole("superadmin")).toBe("superadmin");
    expect(normalizeAdminRole("super-admin")).toBe("superadmin");
    expect(normalizeAdminRole("SuperAdmin")).toBe("superadmin");
    expect(normalizeAdminRole("user")).toBeNull();
    expect(normalizeAdminRole("")).toBeNull();
    expect(normalizeAdminRole(null)).toBeNull();
    expect(normalizeAdminRole(undefined)).toBeNull();
  });

  it("checks admin and superadmin role predicates", () => {
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("superadmin")).toBe(true);
    expect(isAdminRole("super-admin")).toBe(true);
    expect(isAdminRole("guest")).toBe(false);

    expect(isSuperadminRole("superadmin")).toBe(true);
    expect(isSuperadminRole("super-admin")).toBe(true);
    expect(isSuperadminRole("admin")).toBe(false);
    expect(isSuperadminRole(undefined)).toBe(false);
  });

  it("maps access against allowed roles", () => {
    expect(hasRequiredRole("admin")).toBe(true);
    expect(hasRequiredRole("superadmin")).toBe(true);
    expect(hasRequiredRole("guest")).toBe(false);

    expect(hasRequiredRole("admin", SUPERADMIN_ONLY_ROLES)).toBe(false);
    expect(hasRequiredRole("superadmin", SUPERADMIN_ONLY_ROLES)).toBe(true);
  });

  it("formats display labels", () => {
    expect(getRoleLabel("admin")).toBe("Admin");
    expect(getRoleLabel("superadmin")).toBe("Super Admin");
    expect(getRoleLabel(undefined)).toBe("Admin");
  });
});
