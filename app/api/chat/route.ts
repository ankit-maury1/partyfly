import { NextRequest, NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { getServices, getSiteConfig } from "@/lib/data-fetchers";
import { getServiceUrlSlug } from "@/lib/format";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  cooldownGeminiModel,
  getAvailableGeminiModels,
  getGeminiApiKey,
  recordGeminiModelRequest,
} from "@/lib/gemini-models";
import { parseUserAgent } from "@/lib/ua-parser";
import dbConnect from "@/lib/mongodb";
import ChatSession from "@/models/ChatSession";

// ---------------------------------------------------------------------------
// Types & Constants
// ---------------------------------------------------------------------------

type ChatMessage = { role: "user" | "model"; text: string };
type BookingState = {
  eventType?: string;
  theme?: string;
  eventDate?: string;
  location?: string;
  budget?: number;
  guests?: number;
  name?: string;
  phone?: string;
  notes?: string;
};
type ParsedGeminiResponse = {
  reply: string;
  recommendedServiceIds: string[];
  bookingState: BookingState;
};

const MIN_MESSAGE_LENGTH = 3;
const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY = 4;
const MAX_HISTORY_ITEM_LEN = 250;
const API_TIMEOUT_MS = 3_000;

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

function normalizeHistory(history: ChatMessage[]): ChatMessage[] {
  const normalized: ChatMessage[] = [];

  for (const item of history) {
    if (normalized.length === 0) {
      if (item.role === "model") continue;
      normalized.push({ ...item });
      continue;
    }

    const previous = normalized[normalized.length - 1];
    if (previous.role === item.role) {
      previous.text = `${previous.text}\n${item.text}`.slice(
        0,
        MAX_HISTORY_ITEM_LEN
      );
    } else {
      normalized.push({ ...item });
    }
  }

  if (normalized.at(-1)?.role === "user") normalized.pop();
  return normalized;
}

function parseGeminiResponse(raw: string): ParsedGeminiResponse {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as {
      reply?: unknown;
      recommendedServiceIds?: unknown;
      bookingState?: unknown;
    };
    return {
      reply: typeof parsed.reply === "string" ? parsed.reply.trim() : "",
      recommendedServiceIds: Array.isArray(parsed.recommendedServiceIds)
        ? parsed.recommendedServiceIds
            .filter((id): id is string => typeof id === "string")
            .map((id) => id.trim())
            .filter(Boolean)
        : [],
      bookingState: sanitizeBookingState(parsed.bookingState),
    };
  } catch {
    // Gemini can finish a stream in the middle of the JSON array. Preserve
    // complete IDs from that partial response instead of discarding all data.
    const replyMatch = /"reply"\s*:\s*"((?:\\.|[^"\\])*)"/.exec(cleaned);
    let reply = "";
    if (replyMatch) {
      try {
        reply = JSON.parse(`"${replyMatch[1]}"`).trim();
      } catch {
        reply = replyMatch[1]
          .replace(/\\n/g, "\n")
          .replace(/\\"/g, '"')
          .trim();
      }
    }

    const idsSection = /"recommendedServiceIds"\s*:\s*\[([\s\S]*)/.exec(cleaned)?.[1] || "";
    const recommendedServiceIds = [...idsSection.matchAll(/"([^"]+)"/g)]
      .map((match) => match[1].trim())
      .filter(Boolean);

    return { reply, recommendedServiceIds, bookingState: {} };
  }
}

function sanitizeBookingState(raw: unknown): BookingState {
  if (!raw || typeof raw !== "object") return {};
  const value = raw as Record<string, unknown>;
  const state: BookingState = {};
  const textFields = ["eventType", "theme", "eventDate", "location", "name", "phone", "notes"] as const;
  for (const field of textFields) {
    if (typeof value[field] === "string" && value[field].trim()) {
      state[field] = value[field].trim().slice(0, field === "notes" ? 300 : 150);
    }
  }
  if (typeof value.budget === "number" && Number.isFinite(value.budget) && value.budget >= 0) {
    state.budget = value.budget;
  }
  if (typeof value.guests === "number" && Number.isFinite(value.guests) && value.guests >= 0) {
    state.guests = value.guests;
  }
  return state;
}

function mergeBookingState(
  storedState: BookingState,
  incomingState: unknown
): BookingState {
  if (!incomingState || typeof incomingState !== "object") {
    return { ...storedState };
  }

  const value = incomingState as Record<string, unknown>;
  const merged = { ...storedState };
  const textFields = [
    "eventType",
    "theme",
    "eventDate",
    "location",
    "name",
    "phone",
    "notes",
  ] as const;

  for (const field of textFields) {
    if (value[field] === null) {
      delete merged[field];
    } else if (typeof value[field] === "string" && value[field].trim()) {
      merged[field] = value[field].trim().slice(
        0,
        field === "notes" ? 300 : field === "phone" ? 30 : 150
      );
    }
  }

  if (value.budget === null) {
    delete merged.budget;
  } else if (
    typeof value.budget === "number" &&
    Number.isFinite(value.budget) &&
    value.budget >= 0
  ) {
    merged.budget = value.budget;
  }

  if (value.guests === null) {
    delete merged.guests;
  } else if (
    typeof value.guests === "number" &&
    Number.isFinite(value.guests) &&
    value.guests >= 0
  ) {
    merged.guests = value.guests;
  }

  return merged;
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

function extractBudget(message: string): number | null {
  const match =
    /(?:under|below|within|less than|up to|upto|max(?:imum)?)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(k|thousand|lakh)?/i.exec(
      message
    );
  if (!match) return null;

  const value = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(value)) return null;
  const unit = match[2]?.toLowerCase();
  if (unit === "k" || unit === "thousand") return value * 1_000;
  if (unit === "lakh") return value * 100_000;
  return value;
}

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
  let apiKey: string;
  try {
    apiKey = getGeminiApiKey();
  } catch {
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

  // ---- 4. Load Server-Held Context ---------------------------------------
  let history: ChatMessage[] = [];
  let bookingState: BookingState = {};
  try {
    await dbConnect();
    const session = await ChatSession.findOne(
      { sessionId, deviceId, deletedByUser: { $ne: true } },
      { messages: { $slice: -MAX_HISTORY }, bookingState: 1 }
    ).lean();

    if (session) {
      history = ((session.messages || []) as Array<{ role: string; text: string }>)
        .filter(
          (item) =>
            (item.role === "user" || item.role === "model") &&
            typeof item.text === "string" &&
            item.text.length > 0
        )
        .map((item) => ({
          role: item.role as "user" | "model",
          text: item.text.slice(0, MAX_HISTORY_ITEM_LEN),
        }));

      const storedState =
        session.bookingState as
          | (BookingState & { expiresAt?: Date })
          | undefined;
      if (
        storedState &&
        (!storedState.expiresAt ||
          new Date(storedState.expiresAt).getTime() > Date.now())
      ) {
        bookingState = sanitizeBookingState(storedState);
      } else if (storedState?.expiresAt) {
        void ChatSession.updateOne(
          { sessionId, deviceId },
          { $unset: { bookingState: 1 } }
        ).catch(() => undefined);
      }
    }
  } catch (dbErr) {
    console.error("[chat] Failed to load server-held chat context:", dbErr);
  }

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
    const allCompactCatalog = services.map((s) => ({
      id: s._id ? String(s._id) : s.shortId,
      title: s.title,
      category: Array.isArray(s.category) ? s.category.join(", ") : s.category,
      theme: Array.isArray(s.theme) ? s.theme.join(", ") : (s.theme || ""),
      price: s.priceDiscounted,
      ...(s.priceActual > s.priceDiscounted ? { originalPrice: s.priceActual } : {}),
      location: s.location || "Kolkata",
      description: (s.description ?? "").slice(0, 140),
    }));
    const requestedBudget = extractBudget(rawMessage);
    const effectiveBudget =
      requestedBudget ?? (typeof bookingState.budget === "number" ? bookingState.budget : null);
    const budgetCatalog =
      effectiveBudget === null
        ? allCompactCatalog
        : allCompactCatalog.filter(
            (item) => item.price <= effectiveBudget * 1
          );
    const catalogSearchText =
      `${rawMessage} ${bookingState.eventType || ""} ${bookingState.theme || ""}`.toLowerCase();
    const relevantCatalog = budgetCatalog
      .filter((item) => {
        const searchable =
          `${item.title} ${item.category} ${item.theme}`.toLowerCase();
        return catalogSearchText
          .split(/\W+/)
          .filter((word) => word.length >= 4)
          .some((word) => searchable.includes(word));
      })
      .slice(0, 20);
    let compactCatalog =
      relevantCatalog.length > 0 ? relevantCatalog : budgetCatalog.slice(0, 20);
    if (relevantCatalog.length === 0) {
      const fallbackGroups = [
        { pattern: /birthday|kids|kids birthday/i },
        { pattern: /wedding|bride|anniversary/i },
        { pattern: /baby|shower|welcome|annaprashan|rice ceremony/i },
        { pattern: /photo|photography/i },
      ];
      const fallbackCatalog: typeof allCompactCatalog = [];
      for (const group of fallbackGroups) {
        const matches = budgetCatalog
          .filter((item) =>
            group.pattern.test(`${item.title} ${item.category} ${item.theme}`)
          )
          .filter((item) =>
            !fallbackCatalog.some((existing) => existing.id === item.id)
          )
          .slice(0, 3);
        fallbackCatalog.push(...matches);
      }
      compactCatalog =
        fallbackCatalog.length > 0
          ? fallbackCatalog.slice(0, 20)
          : budgetCatalog.slice(0, 20);
    }

    // ---- 6. Build LLM decision context -----------------------------------
    const systemInstruction = `You are Partyfly's autonomous AI celebration designer and customer advisor.
Use the server-provided booking state and recent conversation window to decide the most helpful next response. Do not classify messages by keyword, follow a scripted decision tree, or force a recommendation simply because a catalog item exists.

BUSINESS CONTEXT:
- Business: Partyfly Balloon Decoration & Celebration Planning
- City: Kolkata and nearby suburbs
- Contact Info: ${contactLine}

DECISION PRINCIPLES:
- Understand the user's meaning, goal, emotional state, and conversational context before responding.
- Choose independently whether to answer, ask a useful follow-up, explain custom possibilities, recommend verified services, or respectfully let the conversation end.
- Recommendations are optional. Include only services that are genuinely relevant to the user's current need, and never invent services, prices, availability, or capabilities.
- For budget requests, recommend only catalog services whose discounted price is within the stated budget.
- Return no more than 4 exact catalog IDs in recommendedServiceIds and keep the reply under 2–3 short sentences.
- Return bookingState with only fields mentioned or confirmed in the latest turn.
- Omit fields that were not mentioned; the server preserves existing values.
- Return null only when the visitor explicitly cancels or clears a field.
- Overwrite a field only when the visitor provides a new value.
- Exact PII fields are name, phone, eventDate, location, and eventType. Never repeat a phone number unless needed to confirm or hand off a booking.
- If the user is unhappy or wants to stop, prioritize empathy and their autonomy over business promotion. Do not pressure them or continue recommendations unless their later message clearly reopens that request.
- For a request that does not map directly to the catalog, be helpful about custom celebration design without pretending that an unrelated catalog item is a match.
- Be warm, natural, concise, and mobile-friendly. Vary your wording and answer the user's actual question.

Return only the JSON object required by the response schema.`;

    // ---- 7. Call Gemini --------------------------------------------------
    const normalizedHistory = normalizeHistory(history);
    const finalUserContext = `<server_context>${JSON.stringify({
      bookingState,
      verifiedServiceCatalog: compactCatalog,
    })}</server_context>\n${wrapUserMessage(rawMessage)}`;
    const requestPayload = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [
        ...normalizedHistory.map((item) => ({
          role: item.role,
          parts: [{ text: item.text }],
        })),
        { role: "user", parts: [{ text: finalUserContext }] },
      ],
      generationConfig: {
        temperature: 0.6,
        topP: 0.9,
        maxOutputTokens: 650,
        thinkingConfig: { thinkingBudget: 0 },
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          propertyOrdering: ["reply", "recommendedServiceIds", "bookingState"],
          properties: {
            reply: { type: "STRING" },
            recommendedServiceIds: {
              type: "ARRAY",
              items: { type: "STRING" },
            },
            bookingState: {
              type: "OBJECT",
              properties: {
                eventType: { type: "STRING", nullable: true },
                theme: { type: "STRING", nullable: true },
                eventDate: { type: "STRING", nullable: true },
                location: { type: "STRING", nullable: true },
                budget: { type: "NUMBER", nullable: true },
                guests: { type: "NUMBER", nullable: true },
                name: { type: "STRING", nullable: true },
                phone: { type: "STRING", nullable: true },
                notes: { type: "STRING", nullable: true },
              },
            },
          },
          required: ["reply", "recommendedServiceIds", "bookingState"],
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

    const availableModels = getAvailableGeminiModels();
    if (availableModels.length === 0) {
      console.warn("[chat] No Gemini models are currently available");
    }

    const streamUrl = (modelName: string) =>
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

    let selectedModel: { name: string; response: Response } | null = null;

    for (const model of availableModels) {
      try {
        recordGeminiModelRequest(model);
        const res = await fetch(streamUrl(model), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: requestBody,
          signal: AbortSignal.timeout(API_TIMEOUT_MS),
        });

        if (res.status === 404) {
          cooldownGeminiModel(model, "404 not found");
          continue;
        }
        if (res.status === 429) {
          cooldownGeminiModel(model, "429 quota or rate limit");
          continue;
        }
        if ([408, 500, 502, 503, 504].includes(res.status)) {
          cooldownGeminiModel(model, `HTTP ${res.status}`);
          continue;
        }
        if (!res.ok) {
          console.error(`[chat] ${model} returned ${res.status}`);
          cooldownGeminiModel(model, `HTTP ${res.status}`);
          continue;
        }

        selectedModel = { name: model, response: res };
        break;
      } catch (err) {
        if (err instanceof Error && err.name === "TimeoutError") {
          console.warn(`[chat] ${model} timed out after ${API_TIMEOUT_MS}ms`);
        } else {
          console.warn(`[chat] ${model} threw:`, err);
        }
        cooldownGeminiModel(model, "timeout or request failure");
      }
    }

    // ---- 8. Stream LLM Decision ------------------------------------------
    const encoder = new TextEncoder();
    const fallbackReply =
      "Hello! I'd love to help plan your celebration in Kolkata. Partyfly provides balloon decorations, birthday setups, and custom party themes across the city. What celebration or theme can I help you with today?";

    const stream = new ReadableStream({
      async start(controller) {
        let rawGeminiText = "";
        let deliveredReply = "";

        const sendEvent = (event: string, data: unknown) => {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        };

        const extractPartialReply = (raw: string): string => {
          const keyMatch = /"reply"\s*:\s*"/.exec(raw);
          if (!keyMatch) return "";
          const start = keyMatch.index + keyMatch[0].length;
          let escaped = false;
          let end = start;
          for (; end < raw.length; end += 1) {
            const char = raw[end];
            if (char === '"' && !escaped) break;
            if (char === "\\" && !escaped) escaped = true;
            else escaped = false;
          }
          const partial = raw.slice(start, end);
          try {
            return JSON.parse(`"${partial.replace(/\\(?=[^"\\/bfnrtu])/g, "\\\\")}"`).trim();
          } catch {
            return partial
              .replace(/\\n/g, "\n")
              .replace(/\\"/g, '"')
              .replace(/\\\\/g, "\\")
              .trim();
          }
        };

        if (selectedModel?.response.body) {
          try {
            const reader = selectedModel.response.body.getReader();
            const decoder = new TextDecoder();
            let sseBuffer = "";

            const processEventBlock = (eventBlock: string) => {
              const dataLine = eventBlock
                .split(/\r?\n/)
                .find((line) => line.startsWith("data:"));
              if (!dataLine) return;

              try {
                const payload = JSON.parse(dataLine.slice(5).trim());
                const candidate = payload?.candidates?.[0];
                if (candidate?.finishReason === "SAFETY") {
                  rawGeminiText = JSON.stringify({
                    reply:
                      "I'm not able to help with that topic. What celebration can I help you plan with Partyfly?",
                    recommendedServiceIds: [],
                  });
                  return;
                }
                const text =
                  candidate?.content?.parts
                    ?.map((part: { text?: string }) => part.text ?? "")
                    .join("") ?? "";
                if (text) rawGeminiText += text;

                const partialReply = extractPartialReply(rawGeminiText);
                if (
                  partialReply &&
                  partialReply.length > deliveredReply.length &&
                  partialReply !== deliveredReply
                ) {
                  const nextText = partialReply.slice(deliveredReply.length);
                  deliveredReply = partialReply;
                  sendEvent("delta", { text: nextText });
                }
              } catch {
                // Ignore an incomplete SSE payload and continue.
              }
            };

            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              sseBuffer += decoder.decode(value, { stream: true });

              const events = sseBuffer.split(/\r?\n\r?\n/);
              sseBuffer = events.pop() || "";

              for (const eventBlock of events) processEventBlock(eventBlock);
            }
            if (sseBuffer.trim()) processEventBlock(sseBuffer);
          } catch (err) {
            console.warn(`[chat] ${selectedModel.name} stream failed:`, err);
            cooldownGeminiModel(selectedModel.name, "stream failure");
          }
        }

        const parsedGemini = parseGeminiResponse(rawGeminiText);
        let replyText = parsedGemini.reply;
        const recommendedIds = parsedGemini.recommendedServiceIds.filter(
          (id) => id.toLowerCase() !== "none"
        );
        const updatedBookingState = mergeBookingState(
          bookingState,
          parsedGemini.bookingState
        );
        if (!replyText) replyText = fallbackReply;

        if (!deliveredReply) {
          sendEvent("delta", { text: replyText });
        } else if (replyText.length > deliveredReply.length) {
          sendEvent("delta", { text: replyText.slice(deliveredReply.length) });
        }

        // ---- 9. Resolve Recommended Services ---------------------------------
        const serviceMap = new Map<string, (typeof services)[number]>();
        for (const s of services) {
          if (s._id) serviceMap.set(String(s._id).toLowerCase(), s);
          if (s.shortId) serviceMap.set(String(s.shortId).toLowerCase(), s);
          if (s.slug) serviceMap.set(String(s.slug).toLowerCase(), s);
        }

        const relevantServices = recommendedIds
          .map((id) => serviceMap.get(id.toLowerCase()))
          .filter((s): s is (typeof services)[number] => Boolean(s))
          .filter((s, index, list) => list.indexOf(s) === index)
          .filter(
            (s) =>
              effectiveBudget === null ||
              Number(s.priceDiscounted) <= effectiveBudget
          )
          .slice(0, 4)
          .map((s) => ({
            id: s._id ? String(s._id) : s.shortId,
            title: s.title,
            description: (s.description ?? "").slice(0, 100),
            price: s.priceDiscounted,
            ...(s.priceActual > s.priceDiscounted
              ? { originalPrice: s.priceActual }
              : {}),
            location: s.location || "Kolkata",
            withinBudget:
              effectiveBudget === null ||
              Number(s.priceDiscounted) <= effectiveBudget,
            url: `/services/${getServiceUrlSlug(s)}`,
          }));

        const sessionTitle = generateChatTitle(rawMessage);
        const serviceIdsToStore = relevantServices
          .map((s) => s.id)
          .filter(Boolean);

        sendEvent("done", {
          message: replyText,
          services: relevantServices,
          sessionId,
          title: sessionTitle,
        });

        // ---- 10. Persist to MongoDB (non-blocking) ---------------------------
        void (async () => {
          try {
            await dbConnect();
            const ua = request.headers.get("user-agent") || "";
            const { browser, os, deviceModel } = parseUserAgent(ua);
            const geo = getGeoInfo(request);
            const ipHash = hashIp(clientIp);

            const existingSession = await ChatSession.findOne(
              { sessionId },
              { title: 1 }
            ).lean();
            const shouldSetTitle = !existingSession || !existingSession.title;

            await ChatSession.findOneAndUpdate(
              { sessionId },
              {
                $set: {
                  ...(shouldSetTitle ? { title: sessionTitle } : {}),
                  deviceId,
                  bookingState: {
                    ...updatedBookingState,
                    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                  },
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
                        serviceIds:
                          serviceIdsToStore.length > 0
                            ? serviceIdsToStore
                            : undefined,
                        timestamp: new Date(),
                      },
                    ],
                  },
                },
              },
              { upsert: true, returnDocument: "after" }
            );
          } catch (dbErr) {
            console.error("[chat] Failed to persist session:", dbErr);
          }
        })();

        controller.close();
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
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
