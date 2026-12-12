import fs from "node:fs";
import Module from "node:module";
import path from "node:path";

const rootDir = path.resolve(__dirname, "..");
const originalResolveFilename = (Module as unknown as {
  _resolveFilename: (request: string, parent: NodeModule | null, isMain: boolean, options?: unknown) => string;
})._resolveFilename;

(Module as unknown as {
  _resolveFilename: (request: string, parent: NodeModule | null, isMain: boolean, options?: unknown) => string;
})._resolveFilename = function (request: string, parent: NodeModule | null, isMain: boolean, options?: unknown) {
  if (request.startsWith("@/")) {
    const mapped = path.join(rootDir, request.slice(2));
    return originalResolveFilename.call(this, mapped, parent, isMain, options);
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvFile(path.join(rootDir, ".env.local"));
  loadEnvFile(path.join(rootDir, ".env"));

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { default: dbConnect, dbDisconnect } = require("../lib/mongodb") as typeof import("../lib/mongodb");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { upsertAdminUserByEmail } = require("../lib/admin-users") as typeof import("../lib/admin-users");
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { hashPassword } = require("../lib/auth") as typeof import("../lib/auth");

  const email = process.env.PLAYSTORE_REVIEWER_EMAIL || "playstore@partyfly.in";
  const password = process.env.PLAYSTORE_REVIEWER_PASSWORD || "PlayStore@2026";
  const name = process.env.PLAYSTORE_REVIEWER_NAME || "Play Store Reviewer";

  try {
    await dbConnect();

    const hashedPassword = await hashPassword(password);
    const user = await upsertAdminUserByEmail(email, {
        name,
        password: hashedPassword,
        provider: "email",
        role: "reviewer",
        isActive: true,
    });

    console.log("Play Store Reviewer account ready:");
    console.log(`  Email:  ${user.email}`);
    console.log(`  Role:   ${user.role}`);
    console.log(`  Active: ${user.isActive}`);
  } finally {
    await dbDisconnect();
  }
}

main().catch((err) => {
  console.error("Failed to seed Play Store Reviewer:", err);
  process.exitCode = 1;
});
