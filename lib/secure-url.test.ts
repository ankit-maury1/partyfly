import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveSecureBaseUrl } from "./secure-url";

describe("resolveSecureBaseUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the secure site default when no URL is configured", () => {
    expect(resolveSecureBaseUrl(undefined, "NEXT_PUBLIC_SITE_URL")).toBe(
      "https://partyfly.in"
    );
  });

  it("allows loopback HTTP only outside production", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(resolveSecureBaseUrl("http://localhost:3000", "NEXT_APP_URL")).toBe(
      "http://localhost:3000"
    );
  });

  it("rejects non-HTTPS URLs in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() =>
      resolveSecureBaseUrl("http://partyfly.in", "NEXTAUTH_URL")
    ).toThrow("NEXTAUTH_URL must use HTTPS");
  });

  it("rejects non-loopback HTTP URLs in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(() =>
      resolveSecureBaseUrl("http://partyfly.in", "NEXT_APP_URL")
    ).toThrow("NEXT_APP_URL must use HTTPS");
  });
});
