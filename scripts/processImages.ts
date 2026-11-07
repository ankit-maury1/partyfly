/**
 * processImages.ts — Standalone automation script with persistent state
 *
 * Pipeline per image (One-by-One with JSON Checkpoint):
 *  1. Check scripts/progress-state.json to see if already processed
 *  2. Upload to ImgBB (only if not already uploaded) -> Save URL to progress-state.json immediately
 *  3. Send to Gemini Vision (gemini-2.5-flash) -> Save AI content to progress-state.json immediately
 *  4. Zero-token Local validation
 *  5. POST to Next.js /api/admin/bulk-import -> Save DB serviceId & mark COMPLETED
 *
 * Run:
 *   npm run process-images
 */

import fs from "fs";
import path from "path";
import FormData from "form-data";
import fetch from "node-fetch";

// ─── Load Environment Variables ───────────────────────────────────────────────

const envPath = path.resolve(__dirname, "../.env.local");
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, "utf-8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = value;
  }
}

const IMGBB_API_KEY = process.env.IMGBB_API_KEY || "";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const SCRIPT_SECRET = process.env.SCRIPT_SECRET || "";
const NEXT_APP_URL = (process.env.NEXT_APP_URL || "http://localhost:3000").replace(/\/$/, "");

const IMAGES_FOLDER = path.resolve(__dirname, "../images-to-process");
const STATE_FILE = path.resolve(__dirname, "./progress-state.json");

// Fixed values for your service
const FIXED_CATEGORY = ["Birthday"];
const FIXED_THEME = ["Carnival"];
const FIXED_PRICE_ACTUAL = 7000;
const FIXED_PRICE_DISCOUNTED = 6000;

const SLEEP_BETWEEN_IMAGES_MS = 5_000;
const RATE_LIMIT_SLEEP_MS = 60_000;
const SUPPORTED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface GeminiResponse {
  title: string;
  description: string;
  features: string[];
}

interface ImgBBResult {
  url: string;
  deleteUrl: string;
}

interface ImageState {
  fileName: string;
  status: "PENDING" | "UPLOADED" | "GEMINI_DONE" | "COMPLETED";
  imgbb?: ImgBBResult;
  gemini?: GeminiResponse;
  serviceId?: string;
  error?: string;
  updatedAt: string;
}

type ProgressState = Record<string, ImageState>;

// ─── Progress State Management (Zero Data Loss) ──────────────────────────────

function loadState(): ProgressState {
  if (fs.existsSync(STATE_FILE)) {
    try {
      const raw = fs.readFileSync(STATE_FILE, "utf-8");
      return JSON.parse(raw);
    } catch {
      console.warn("⚠️  Could not parse state file, initializing fresh state.");
    }
  }
  return {};
}

function saveState(state: ProgressState): void {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.error("❌ Failed to write state file:", err);
  }
}

function updateImageState(
  state: ProgressState,
  fileName: string,
  update: Partial<ImageState>
): void {
  state[fileName] = {
    ...(state[fileName] || { fileName, status: "PENDING" }),
    ...update,
    updatedAt: new Date().toISOString(),
  };
  saveState(state);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Local Validation (Zero Tokens) ──────────────────────────────────────────

function validateGeminiResponse(data: any): data is GeminiResponse {
  if (!data || typeof data !== "object") return false;
  if (typeof data.title !== "string" || data.title.trim() === "") return false;
  if (typeof data.description !== "string" || data.description.trim() === "") return false;
  if (!Array.isArray(data.features) || data.features.length < 3) return false;
  return true;
}

// ─── Step 1: Upload to ImgBB ─────────────────────────────────────────────────

async function uploadToImgBB(imagePath: string): Promise<ImgBBResult> {
  const fileBuffer = fs.readFileSync(imagePath);
  const base64 = fileBuffer.toString("base64");

  const form = new FormData();
  form.append("key", IMGBB_API_KEY);
  form.append("image", base64);

  const res = await fetch("https://api.imgbb.com/1/upload", {
    method: "POST",
    body: form,
    headers: form.getHeaders(),
  });

  const data = (await res.json()) as any;

  if (!data.success) {
    throw new Error("ImgBB upload failed: " + JSON.stringify(data));
  }

  return {
    url: data.data.url as string,
    deleteUrl: data.data.delete_url as string,
  };
}

// ─── Step 2: Process with Gemini Vision ──────────────────────────────────────

async function processWithGemini(imagePath: string): Promise<GeminiResponse> {
  const fileBuffer = fs.readFileSync(imagePath);
  const base64Image = fileBuffer.toString("base64");
  const ext = path.extname(imagePath).toLowerCase();
  const mimeMap: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
  };
  const mimeType = mimeMap[ext] || "image/jpeg";

  const requestBody = {
    contents: [
      {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Image,
            },
          },
          {
            text: `You are an expert event planner and marketing copywriter specializing in party decorations.
Analyze this event decoration image and generate compelling marketing content for an event decoration package.

Generate:
- A catchy, attractive TITLE for this decoration package (max 8 words).
- A 2-3 line attractive DESCRIPTION that highlights the ambiance and experience.
- 3 to 6 KEY FEATURES as a bullet list (short, specific benefits e.g. "Customizable balloon arches", "LED fairy light canopy").

Respond ONLY with the JSON object matching the schema. No extra text.`,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          description: { type: "STRING" },
          features: {
            type: "ARRAY",
            items: { type: "STRING" },
          },
        },
        required: ["title", "description", "features"],
      },
    },
  };

  const CANDIDATE_MODELS = [
    "gemini-2.5-flash-lite",
    "gemini-3.6-flash",
    "gemini-3-flash-preview",
  ];

  let lastError: any = null;

  for (const modelName of CANDIDATE_MODELS) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${GEMINI_API_KEY}`;
    
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });

      if (res.status === 429) {
        const err: any = new Error("Gemini rate limit hit (429)");
        err.isRateLimit = true;
        throw err;
      }

      if (res.status === 400) {
        const errBody = await res.text();
        const err: any = new Error("Gemini 400 Invalid Request / API Key: " + errBody);
        err.isAuthError = true;
        throw err;
      }

      // If this model is 404 or 503 (high demand), try the next candidate model
      if (res.status === 404 || res.status === 503) {
        const errText = await res.text();
        console.warn(`    ⚠️  ${modelName} returned ${res.status}. Trying next model...`);
        lastError = new Error(`${modelName} error (${res.status}): ${errText}`);
        continue;
      }

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Gemini API error ${res.status} (${modelName}): ${errBody}`);
      }

      const responseData = (await res.json()) as any;
      const rawText: string = responseData?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

      let parsed: any;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new Error("Gemini did not return valid JSON. Raw: " + rawText);
      }

      return parsed as GeminiResponse;
    } catch (err: any) {
      if (err.isRateLimit || err.isAuthError) {
        throw err;
      }
      lastError = err;
    }
  }

  throw lastError || new Error("All Gemini candidate models failed.");
}

// ─── Step 3: Save to MongoDB via Next.js API ─────────────────────────────────

async function saveService(
  gemini: GeminiResponse,
  imgbb: ImgBBResult
): Promise<string> {
  const payload = {
    imageUrl: imgbb.url,
    imageDeleteUrl: imgbb.deleteUrl,
    title: gemini.title,
    description: gemini.description,
    features: gemini.features,
    category: FIXED_CATEGORY,
    theme: FIXED_THEME,
    priceActual: FIXED_PRICE_ACTUAL,
    priceDiscounted: FIXED_PRICE_DISCOUNTED,
  };

  const res = await fetch(NEXT_APP_URL + "/api/admin/bulk-import", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-script-secret": SCRIPT_SECRET,
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as any;
  if (!res.ok || !data.success) {
    throw new Error("Save failed (" + res.status + "): " + JSON.stringify(data));
  }

  return data.serviceId as string;
}

// ─── Process Single Image One-by-One with Cached State ───────────────────────

async function processSingleImage(
  imagePath: string,
  fileName: string,
  state: ProgressState
): Promise<boolean> {
  // 1. Check if already completely saved in MongoDB
  const initial = state[fileName];
  if (initial?.status === "COMPLETED" && initial?.serviceId) {
    console.log("  ⏭️  Already completed in DB. (Service ID: " + initial.serviceId + ")");
    return true;
  }

  let success = false;
  let attempt = 0;

  while (!success) {
    attempt++;
    console.log("  📸 Attempt #" + attempt);

    try {
      const current = state[fileName] || {
        fileName,
        status: "PENDING",
        updatedAt: new Date().toISOString(),
      };

      // 1. Upload to ImgBB (or reuse cached URL from JSON state)
      let imgbb = current.imgbb;
      if (!imgbb || !imgbb.url) {
        console.log("    ⬆️  Uploading to ImgBB...");
        imgbb = await uploadToImgBB(imagePath);
        updateImageState(state, fileName, {
          status: "UPLOADED",
          imgbb,
        });
        console.log("    ✅ ImgBB URL:", imgbb.url);
      } else {
        console.log("    ⚡ Using cached ImgBB URL:", imgbb.url);
      }

      // 2. Gemini Vision AI (or reuse cached Gemini response if present)
      let gemini = current.gemini;
      if (!gemini || !gemini.title) {
        console.log("    🤖 Analyzing image with Gemini Vision...");
        const geminiRaw = await processWithGemini(imagePath);

        // 3. Local validation
        if (!validateGeminiResponse(geminiRaw)) {
          console.warn("    ⚠️  Validation failed. Retrying...");
          await sleep(3000);
          continue;
        }

        gemini = geminiRaw;
        updateImageState(state, fileName, {
          status: "GEMINI_DONE",
          gemini,
        });
      } else {
        console.log("    ⚡ Using cached Gemini content:", gemini.title);
      }

      console.log("    ✨ Title:", gemini.title);
      console.log("    📝 Features (" + gemini.features.length + "):", gemini.features.join(" | "));

      // 4. Save to MongoDB via Next.js API
      console.log("    💾 Saving to MongoDB via Next.js...");
      const serviceId = await saveService(gemini, imgbb);
      updateImageState(state, fileName, {
        status: "COMPLETED",
        serviceId,
        error: undefined,
      });

      console.log("    🎉 Saved to DB! Service ID:", serviceId);
      success = true;
      return true;
    } catch (err: any) {
      if (err?.isAuthError) {
        console.error("\n❌ FATAL: Gemini API Key is invalid!");
        updateImageState(state, fileName, { error: err.message });
        return false;
      }

      if (err?.message?.includes("401") || err?.message?.includes("Unauthorized")) {
        console.error("\n❌ Backend Auth Error (401):", err.message);
        console.error("Please ensure the Next.js dev server is running with latest middleware.ts and SCRIPT_SECRET matches.");
        updateImageState(state, fileName, { error: err.message });
        return false; // Stop immediately instead of endlessly looping
      }

      if (err?.isRateLimit) {
        console.warn("    ⏳ Gemini rate limit (429). Sleeping 60s before retry...");
        await sleep(RATE_LIMIT_SLEEP_MS);
      } else {
        console.error("    ❌ Error:", err?.message || err);
        updateImageState(state, fileName, { error: err?.message || String(err) });
        await sleep(4000);
      }
    }
  }

  return false;
}

// ─── Main Batch Controller ───────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log("\n🚀 PartyFly One-by-One Image Batch Processor");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");

  // Validate API keys
  if (!IMGBB_API_KEY) {
    console.error("❌ IMGBB_API_KEY is missing in .env.local");
    process.exit(1);
  }

  if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_GEMINI_API_KEY_HERE") {
    console.error("❌ GEMINI_API_KEY is not set or still set to placeholder!");
    console.error("👉 Please put your actual Gemini API key in .env.local: GEMINI_API_KEY=\"AIza...\"");
    process.exit(1);
  }

  if (!fs.existsSync(IMAGES_FOLDER)) {
    console.error("❌ Images folder not found:", IMAGES_FOLDER);
    process.exit(1);
  }

  const files = fs
    .readdirSync(IMAGES_FOLDER)
    .filter((f) => SUPPORTED_EXTENSIONS.includes(path.extname(f).toLowerCase()))
    .sort();

  if (files.length === 0) {
    console.log("⚠️  No supported images found in", IMAGES_FOLDER);
    process.exit(0);
  }

  const state = loadState();
  const completedCount = files.filter((f) => state[f]?.status === "COMPLETED").length;

  console.log("📁 Total images found: " + files.length);
  console.log("💾 Already completed in DB: " + completedCount);
  console.log("⏳ Remaining to process: " + (files.length - completedCount));
  console.log("📋 State file: scripts/progress-state.json");
  console.log("🎯 Target API: " + NEXT_APP_URL + "/api/admin/bulk-import");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  for (let i = 0; i < files.length; i++) {
    const fileName = files[i];
    const imagePath = path.join(IMAGES_FOLDER, fileName);

    console.log(`▶️  [${i + 1}/${files.length}] Processing: ${fileName}`);
    const ok = await processSingleImage(imagePath, fileName, state);

    if (!ok && (!GEMINI_API_KEY || GEMINI_API_KEY.length < 10)) {
      // Stopped due to fatal auth error
      break;
    }

    // Safety pause between each image
    if (i < files.length - 1 && ok) {
      console.log(`⏱️  Waiting ${SLEEP_BETWEEN_IMAGES_MS / 1000}s before next image...\n`);
      await sleep(SLEEP_BETWEEN_IMAGES_MS);
    }
  }

  const finalState = loadState();
  const totalDone = files.filter((f) => finalState[f]?.status === "COMPLETED").length;
  console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`🏁 Batch Summary: ${totalDone}/${files.length} images completed successfully.`);
  console.log("📄 Detailed progress saved in: scripts/progress-state.json");
}

main().catch((err) => {
  console.error("💥 Fatal error:", err);
  process.exit(1);
});
