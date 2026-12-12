import { afterEach, describe, expect, it, vi } from "vitest";
import { ensureMongoTls } from "./mongodb-uri";

describe("ensureMongoTls", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("enables TLS for remote MongoDB connections", () => {
    const result = new URL(
      ensureMongoTls("mongodb://user:pass@db.example.com/partyfly")
    );

    expect(result.searchParams.get("tls")).toBe("true");
  });

  it("overrides an explicit TLS downgrade on remote connections", () => {
    const result = new URL(
      ensureMongoTls("mongodb+srv://db.example.com/partyfly?tls=false")
    );

    expect(result.searchParams.get("tls")).toBe("true");
  });

  it("removes the legacy SSL downgrade alias on remote connections", () => {
    const result = new URL(
      ensureMongoTls("mongodb://db.example.com/partyfly?ssl=false")
    );

    expect(result.searchParams.has("ssl")).toBe(false);
    expect(result.searchParams.get("tls")).toBe("true");
  });

  it("leaves loopback development connections unchanged", () => {
    const uri = "mongodb://127.0.0.1:27017/partyfly";
    expect(ensureMongoTls(uri)).toBe(uri);
  });

  it("enables TLS for loopback connections in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const result = new URL(
      ensureMongoTls("mongodb://127.0.0.1:27017/partyfly")
    );

    expect(result.searchParams.get("tls")).toBe("true");
  });

  it("rejects remote connections with certificate checks disabled", () => {
    expect(() =>
      ensureMongoTls(
        "mongodb://db.example.com/partyfly?tlsAllowInvalidCertificates=true"
      )
    ).toThrow("MongoDB TLS certificate validation cannot be disabled");
  });
});
