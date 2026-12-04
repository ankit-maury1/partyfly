import { describe, expect, it } from "vitest";
import { getSafeAdminRedirect } from "./admin-redirect";

describe("getSafeAdminRedirect", () => {
  it("preserves safe admin paths and query strings", () => {
    expect(getSafeAdminRedirect("/admin/bookings?status=pending")).toBe(
      "/admin/bookings?status=pending"
    );
  });

  it.each([
    "https://example.com/admin",
    "//example.com/admin",
    "/admin/login",
    "/admin/unauthorized/",
    "/public",
    "/admin\\@example.com",
  ])("rejects unsafe or non-return paths: %s", (value) => {
    expect(getSafeAdminRedirect(value)).toBeNull();
  });
});
