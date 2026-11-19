import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { getServices, getSiteConfig } from "@/lib/data-fetchers";
import { getServiceUrlSlug } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import { markModelExhausted, isModelExhausted } from "@/lib/model-exhaustion-cache";
import { parseUserAgent } from "@/lib/ua-parser";
import dbConnect from "@/lib/mongodb";
import ChatSession from "@/models/ChatSession";

// ---------------------------------------------------------------------------
// Types & Constants
// ---------------------------------------------------------------------------

type ChatMessage = { role: "user" | "model"; text: string };

const MIN_MESSAGE_LENGTH = 3;
const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY = 6;
const MAX_HISTORY_ITEM_LEN = 250;
const API_TIMEOUT_MS = 10_000;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function hashIp(ip: string): string {
  return createHash("sha256").update(ip + "pf_salt_2024").digest("hex").slice(0, 16);
}

type GeoInfo = { country: string; city: string; region: string };

function getHeaderValue(request: NextRequest, names: string[]): string {
  for (const name of names) {
    const value = request.headers.get(name)?.trim();
    if (!value) continue;

    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return "";
}

function getGeoInfo(request: NextRequest): GeoInfo {
  return {
    country: getHeaderValue(request, [
      "cf-ipcountry",
      "x-vercel-ip-country",
      "x-country-code",
      "x-country",
      "x-geo-country",
    ]),
    city: getHeaderValue(request, [
      "cf-ipcity",
      "x-vercel-ip-city",
      "x-city",
      "x-geo-city",
    ]),
    region: getHeaderValue(request, [
      "cf-region",
      "cf-ipregion",
      "x-vercel-ip-country-region",
      "x-region",
      "x-state",
      "x-geo-region",
    ]),
  };
}

function wrapUserMessage(raw: string): string {
  return `<user_query>${raw.replace(/`{1,3}/g, "'")}</user_query>`;
}

function generateChatTitle(message: string): string {
  const cleaned = message
    .replace(/<[^>]*>/g, "")
    .replace(/[^\w\s₹,.-]/gi, " ")
    .replace(/\b(hi|hii|hello|hey|please|can you|tell me|i want|need)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Celebration Consultation";
  const words = cleaned.split(" ").slice(0, 5).join(" ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// ---------------------------------------------------------------------------
// Candidate models
// ---------------------------------------------------------------------------

const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL,
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
  "gemini-2.5-flash-lite",
].filter(Boolean) as string[];

const UNIQUE_MODELS = [...new Set(CANDIDATE_MODELS)];

// ---------------------------------------------------------------------------
// POST Handler
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  // ---- 1. Rate Limiting --------------------------------------------------
  const clientIp = getClientIp(request);
  const rateLimit = checkRateLimit(`chat:${clientIp}`, {
    windowMs: 60_000,
    maxAttempts: 15,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Please wait a minute before trying again." },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil(rateLimit.resetIn / 1000)) },
      }
    );
  }

  // ---- 2. API Key Guard --------------------------------------------------
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
    console.error("[chat] GEMINI_API_KEY is not configured");
    return NextResponse.json(
      { error: "The assistant is temporarily unavailable." },
      { status: 503 }
    );
  }

  // ---- 3. Parse & Validate Body ------------------------------------------
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";

  if (rawMessage.length < MIN_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Please enter at least ${MIN_MESSAGE_LENGTH} characters.` },
      { status: 400 }
    );
  }

  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return NextResponse.json(
      { error: `Please keep your message under ${MAX_MESSAGE_LENGTH} characters.` },
      { status: 400 }
    );
  }

  const sessionId =
    typeof body.sessionId === "string" && body.sessionId.length > 0
      ? body.sessionId
      : randomUUID();
  const deviceId =
    typeof body.deviceId === "string" && body.deviceId.length > 0
      ? body.deviceId
      : "unknown";

  // ---- 4. Parse History --------------------------------------------------
  const history: ChatMessage[] = Array.isArray(body.history)
    ? (body.history as unknown[])
        .filter(
          (item): item is ChatMessage =>
            !!item &&
            typeof item === "object" &&
            "role" in item &&
            "text" in item &&
            ((item as ChatMessage).role === "user" ||
              (item as ChatMessage).role === "model") &&
            typeof (item as ChatMessage).text === "string" &&
            (item as ChatMessage).text.length > 0
        )
        .map((item) => ({
          role: item.role,
          text: item.text.slice(0, MAX_HISTORY_ITEM_LEN),
        }))
        .slice(-MAX_HISTORY)
    : [];

  // Reject immediate duplicate spam
  const recentUserTexts = history
    .filter((h) => h.role === "user")
    .slice(-2)
    .map((h) => h.text.toLowerCase().trim());
  if (recentUserTexts.includes(rawMessage.toLowerCase().trim())) {
    return NextResponse.json(
      { error: "Please don't repeat the same message." },
      { status: 429 }
    );
  }

  // ---- 5. Fetch Services & Site Config -----------------------------------
  try {
    const [services, siteConfig] = await Promise.all([
      getServices(),
      getSiteConfig(),
    ]);

    const contactLine = siteConfig?.contact
      ? Object.entries(siteConfig.contact)
          .map(([k, v]) => `${k}: ${v}`)
          .join(" | ")
      : "Partyfly Support Kolkata";

    // Compact catalog representation for LLM context
    const compactCatalog = services.map((s) => ({
      id: s._id ? String(s._id) : s.shortId,
      title: s.title,
      category: Array.isArray(s.category) ? s.category.join(", ") : s.category,
      theme: Array.isArray(s.theme) ? s.theme.join(", ") : (s.theme || ""),
      price: s.priceDiscounted,
      ...(s.priceActual > s.priceDiscounted ? { originalPrice: s.priceActual } : {}),
      location: s.location || "Kolkata",
      description: (s.description ?? "").slice(0, 140),
    }));

    // ---- 6. Build LLM decision context -----------------------------------
    const systemInstruction = `You are Partyfly's autonomous AI celebration designer and customer advisor.
Use your language understanding, the complete conversation, and your own judgment to decide the most helpful next response. Do not classify messages by keyword, follow a scripted decision tree, or force a recommendation simply because a catalog item exists.

BUSINESS CONTEXT:
- Business: Partyfly Balloon Decoration & Celebration Planning
- City: Kolkata and nearby suburbs
- Contact Info: ${contactLine}
- Verified service catalog:
${JSON.stringify(compactCatalog, null, 2)}

DECISION PRINCIPLES:
- Understand the user's meaning, goal, emotional state, and conversational context before responding.
- Choose independently whether to answer, ask a useful follow-up, explain custom possibilities, recommend verified services, or respectfully let the conversation end.
- Recommendations are optional. Include only services that are genuinely relevant to the user's current need, and never invent services, prices, availability, or capabilities.
- If the user is unhappy or wants to stop, prioritize empathy and their autonomy over business promotion. Do not pressure them or continue recommendations unless their later message clearly reopens that request.
- For a request that does not map directly to the catalog, be helpful about custom celebration design without pretending that an unrelated catalog item is a match.
- Be warm, natural, concise, and mobile-friendly. Vary your wording and answer the user's actual question.

Return only the JSON object required by the response schema.`;

    // ---- 7. Call Gemini --------------------------------------------------
    const requestPayload = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [
        ...history.map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
        { role: "user", parts: [{ text: wrapUserMessage(rawMessage) }] },
      ],
      generationConfig: {
        temperature: 0.7,
        topP: 0.95,
        maxOutputTokens: 600,
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            reply: { type: "STRING" },
            recommendedServiceIds: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
          },
          required: ["reply", "recommendedServiceIds"],
        },
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      ],
    };

    const requestBody = JSON.stringify(requestPayload);

    const callGemini = (modelName: string) =>
      fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestBody,
          signal: AbortSignal.timeout(API_TIMEOUT_MS),
        }
      );

    let rawGeminiText = "";
    const availableModels = UNIQUE_MODELS.filter((m) => {
      if (isModelExhausted(m)) {
        console.info(`[chat] Skipping exhausted model: ${m}`);
        return false;
      }
      return true;
    });

    for (const model of availableModels) {
      try {
        const res = await callGemini(model);

        if (res.status === 404) continue;

        if (res.status === 429) {
          markModelExhausted(model);
          console.warn(`[chat] ${model} returned 429 — marked exhausted, trying next`);
          continue;
        }

        if (res.status === 503) {
          console.warn(`[chat] ${model} returned 503, trying next`);
          continue;
        }

        if (!res.ok) {
          console.error(`[chat] ${model} returned ${res.status}`);
          break;
        }

        const result = await res.json();
        const candidate = result?.candidates?.[0];

        if (candidate?.finishReason === "SAFETY") {
          rawGeminiText = JSON.stringify({
            reply: "I'm not able to help with that topic. What celebration can I help you plan with Partyfly?",
            recommendedServiceIds: [],
          });
          break;
        }

        const extracted: string =
          candidate?.content?.parts
            ?.map((part: { text?: string }) => part.text ?? "")
            .join("")
            .trim() ?? "";

        if (extracted) {
          rawGeminiText = extracted;
          break;
        }
      } catch (err) {
        if (err instanceof Error && err.name === "TimeoutError") {
          console.warn(`[chat] ${model} timed out after ${API_TIMEOUT_MS}ms`);
        } else {
          console.warn(`[chat] ${model} threw:`, err);
        }
      }
    }

    // ---- 8. Parse LLM Decision -------------------------------------------
    let replyText = "";
    let recommendedIds: string[] = [];

    if (rawGeminiText) {
      try {
        const cleaned = rawGeminiText
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/```$/i, "")
          .trim();
        const parsed = JSON.parse(cleaned);
        if (typeof parsed.reply === "string" && parsed.reply.trim().length > 0) {
          replyText = parsed.reply.trim();
        }
        if (Array.isArray(parsed.recommendedServiceIds)) {
          recommendedIds = (parsed.recommendedServiceIds as unknown[])
            .map(String)
            .filter((id: string) => id && id.toLowerCase() !== "none");
        }
      } catch {
        // Fallback if model answered in plain text
        replyText = rawGeminiText.trim();
      }
    }

    // Resilient fallback if all model calls failed
    if (!replyText) {
      replyText =
        "Hello! I'd love to help plan your celebration in Kolkata. Partyfly provides balloon decorations, birthday setups, and custom party themes across the city. What celebration or theme can I help you with today?";
      recommendedIds = [];
    }

    // ---- 9. Resolve Recommended Services ---------------------------------
    const serviceMap = new Map<string, (typeof services)[number]>();
    for (const s of services) {
      if (s._id) serviceMap.set(String(s._id), s);
      if (s.shortId) serviceMap.set(String(s.shortId), s);
      if (s.slug) serviceMap.set(String(s.slug), s);
    }

    const relevantServices = recommendedIds
      .map((id) => serviceMap.get(id))
      .filter((s): s is (typeof services)[number] => Boolean(s))
      .slice(0, 4)
      .map((s) => ({
        id: s._id ? String(s._id) : s.shortId,
        title: s.title,
        description: (s.description ?? "").slice(0, 100),
        price: s.priceDiscounted,
        ...(s.priceActual > s.priceDiscounted ? { originalPrice: s.priceActual } : {}),
        location: s.location || "Kolkata",
        withinBudget: true,
        url: `/services/${getServiceUrlSlug(s)}`,
      }));

    const sessionTitle = generateChatTitle(rawMessage);
    const serviceIdsToStore = relevantServices.map((s) => s.id).filter(Boolean);

    // ---- 10. Persist to MongoDB (non-blocking) ---------------------------
    (async () => {
      try {
        await dbConnect();
        const ua = request.headers.get("user-agent") || "";
        const { browser, os, deviceModel } = parseUserAgent(ua);
        const geo = getGeoInfo(request);
        const ipHash = hashIp(clientIp);

        const existingSession = await ChatSession.findOne({ sessionId }, { title: 1 }).lean();
        const shouldSetTitle = !existingSession || !existingSession.title;

        await ChatSession.findOneAndUpdate(
          { sessionId },
          {
            $set: {
              ...(shouldSetTitle ? { title: sessionTitle } : {}),
              deviceId,
              ipHash,
              rawIp: clientIp,
              userAgent: ua.slice(0, 500),
              browser,
              os,
              deviceModel,
              country: geo.country,
              city: geo.city,
              region: geo.region,
            },
            $push: {
              messages: {
                $each: [
                  { role: "user", text: rawMessage, timestamp: new Date() },
                  {
                    role: "model",
                    text: replyText.slice(0, 2000),
                    serviceIds: serviceIdsToStore.length > 0 ? serviceIdsToStore : undefined,
                    timestamp: new Date(),
                  },
                ],
              },
            },
          },
          { upsert: true, new: true }
        );
      } catch (dbErr) {
        console.error("[chat] Failed to persist session:", dbErr);
      }
    })();

    return NextResponse.json({
      message: replyText,
      services: relevantServices,
      sessionId,
      title: sessionTitle,
    });
  } catch (error) {
    console.error("[chat] Request failed:", error);
    return NextResponse.json({
      message:
        "Hello! I'm here to assist with your Partyfly celebration in Kolkata. Feel free to ask about our balloon decorations, themes, or event planning!",
      services: [],
      sessionId,
    });
  }
}
