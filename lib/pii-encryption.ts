import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";
import type { Schema, SchemaTypeOptions } from "mongoose";

const ENCRYPTED_PREFIX = "pfenc:";
const VERSION = "v1";
const IV_LENGTH = 12;

export interface PiiField {
  path: string;
  kind?: "string" | "json";
}

function getMasterKey(): Buffer {
  const value = process.env.PII_ENCRYPTION_KEY;
  const key = value ? Buffer.from(value, "base64") : Buffer.alloc(0);

  if (key.length !== 32) {
    throw new Error(
      "PII_ENCRYPTION_KEY must be set to a base64-encoded 32-byte key"
    );
  }

  return key;
}

function deriveKey(context: string): Buffer {
  return createHmac("sha256", getMasterKey())
    .update(`partyfly:pii:${VERSION}:${context}`)
    .digest();
}

function isEncrypted(value: string): boolean {
  return value.startsWith(ENCRYPTED_PREFIX);
}

export function isPiiCiphertext(value: unknown): value is string {
  return typeof value === "string" && isEncrypted(value);
}

export function encryptPiiString(
  value: string | null | undefined,
  context: string
): string | null | undefined {
  if (value == null || value.length === 0 || isEncrypted(value)) return value;

  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv("aes-256-gcm", deriveKey(context), iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const ciphertext = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    `${ENCRYPTED_PREFIX}${VERSION}`,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptPiiString(
  value: string | null | undefined,
  context: string
): string | null | undefined {
  if (value == null || !isEncrypted(value)) return value;

  const [version, encodedIv, encodedTag, encodedCiphertext, ...extra] =
    value.slice(ENCRYPTED_PREFIX.length).split(".");
  if (
    version !== VERSION ||
    !encodedIv ||
    !encodedTag ||
    encodedCiphertext === undefined ||
    extra.length > 0
  ) {
    throw new Error(`Unsupported encrypted value for ${context}`);
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    deriveKey(context),
    Buffer.from(encodedIv, "base64url")
  );
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));

  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function encryptPiiJson(value: unknown, context: string): unknown {
  if (value == null) return value;
  if (typeof value === "string" && isEncrypted(value)) return value;
  return encryptPiiString(JSON.stringify(value), context);
}

export function decryptPiiJson(value: unknown, context: string): unknown {
  if (typeof value !== "string" || !isEncrypted(value)) return value;
  const plaintext = decryptPiiString(value, context);
  if (typeof plaintext !== "string") {
    throw new Error(`Invalid encrypted JSON value for ${context}`);
  }
  return JSON.parse(plaintext);
}

export function encryptedStringField(
  context: string,
  options: SchemaTypeOptions<string> = {},
  normalize: (value: string) => string = (value) => value
): SchemaTypeOptions<string> {
  const { maxlength, trim, lowercase, ...schemaOptions } = options;
  const maxLength =
    typeof maxlength === "number"
      ? maxlength
      : Array.isArray(maxlength) && typeof maxlength[0] === "number"
        ? maxlength[0]
        : undefined;

  return {
    ...schemaOptions,
    type: String,
    set(value: string | undefined) {
      if (value === undefined) return value;
      if (isEncrypted(value)) return value;
      let normalized = value;
      if (trim === true) normalized = normalized.trim();
      if (lowercase === true) normalized = normalized.toLowerCase();
      return encryptPiiString(normalize(normalized), context);
    },
    get(value: string | undefined) {
      return decryptPiiString(value, context) ?? undefined;
    },
    ...(maxLength === undefined
      ? {}
      : {
          validate: {
            validator(value: string) {
              const plaintext = decryptPiiString(value, context);
              return typeof plaintext === "string" &&
                plaintext.length <= maxLength;
            },
            message: `${context} exceeds the maximum length`,
          },
        }),
  };
}

function transformPath(
  target: unknown,
  parts: string[],
  transform: (value: unknown) => unknown
): void {
  if (Array.isArray(target)) {
    for (const item of target) transformPath(item, parts, transform);
    return;
  }
  if (target === null || typeof target !== "object") return;

  const record = target as Record<string, unknown>;
  const [part, ...remaining] = parts;
  if (!part || !(part in record)) return;

  if (remaining.length === 0) {
    record[part] = transform(record[part]);
  } else {
    transformPath(record[part], remaining, transform);
  }
}

export function addLeanPiiDecryption(
  schema: Schema,
  fields: readonly PiiField[]
): void {
  const decryptResult = (result: unknown) => {
    if (!result) return;
    for (const field of fields) {
      const transform =
        field.kind === "json"
          ? (value: unknown) => decryptPiiJson(value, field.path)
          : (value: unknown) =>
              typeof value === "string"
                ? decryptPiiString(value, field.path)
                : value;
      transformPath(result, field.path.split("."), transform);
    }
  };

  schema.post("find", function (result) {
    if (this.mongooseOptions().lean) decryptResult(result);
  });
  schema.post("findOne", function (result) {
    if (this.mongooseOptions().lean) decryptResult(result);
  });
  schema.post("findOneAndUpdate", function (result) {
    if (this.mongooseOptions().lean) decryptResult(result);
  });
}

export function createEmailLookup(email: string): string {
  const normalizedEmail = email.trim().toLowerCase();
  const lookupKey = createHmac("sha256", getMasterKey())
    .update("partyfly:pii:email-lookup:v1")
    .digest();

  return createHmac("sha256", lookupKey)
    .update(normalizedEmail)
    .digest("hex");
}
