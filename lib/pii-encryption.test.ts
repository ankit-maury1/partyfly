import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createEmailLookup,
  decryptPiiJson,
  decryptPiiString,
  encryptPiiJson,
  encryptPiiString,
} from "./pii-encryption";

const TEST_KEY = Buffer.alloc(32, 7).toString("base64");

describe("PII encryption", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("encrypts values at rest and decrypts with the matching field context", () => {
    vi.stubEnv("PII_ENCRYPTION_KEY", TEST_KEY);
    const encrypted = encryptPiiString("Customer Name", "Booking.customerName");

    expect(encrypted).not.toContain("Customer Name");
    expect(decryptPiiString(encrypted, "Booking.customerName")).toBe(
      "Customer Name"
    );
    expect(() =>
      decryptPiiString(encrypted, "Booking.customerEmail")
    ).toThrow();
  });

  it("authenticates encrypted JSON values", () => {
    vi.stubEnv("PII_ENCRYPTION_KEY", TEST_KEY);
    const value = { customerEmail: "person@example.com", phone: "5551234567" };
    const encrypted = encryptPiiJson(value, "Notification.data");

    expect(encrypted).toBeTypeOf("string");
    expect(encrypted).not.toContain("person@example.com");
    expect(decryptPiiJson(encrypted, "Notification.data")).toEqual(value);
  });

  it("creates a stable keyed lookup for normalized email addresses", () => {
    vi.stubEnv("PII_ENCRYPTION_KEY", TEST_KEY);
    expect(createEmailLookup(" Person@Example.com ")).toBe(
      createEmailLookup("person@example.com")
    );
    expect(createEmailLookup("person@example.com")).not.toBe(
      createEmailLookup("other@example.com")
    );
  });

  it("fails closed when no valid encryption key is configured", () => {
    vi.stubEnv("PII_ENCRYPTION_KEY", "");
    expect(() =>
      encryptPiiString("sensitive", "Booking.customerName")
    ).toThrow("PII_ENCRYPTION_KEY must be set");
  });

  it("passes through legacy plaintext values so existing records remain readable", () => {
    expect(decryptPiiString("Legacy Customer", "Booking.customerName")).toBe(
      "Legacy Customer"
    );
  });
});
