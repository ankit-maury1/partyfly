import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import ChatSession from "@/models/ChatSession";
import { checkRateLimit } from "@/lib/rate-limit";
import { getServices } from "@/lib/data-fetchers";
import { getServiceUrlSlug } from "@/lib/format";

function getClientIp(req: NextRequest) {
  return (
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "unknown"
  );
}

function isSafeIdentifier(value: string): boolean {
  return value.length > 0 && value.length <= 128 && /^[\w-]+$/u.test(value);
}

function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const allowed = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return allowed.includes(origin) || origin === new URL(request.url).origin;
}

function deriveTitle(title?: string, messages?: { role: string; text: string }[]): string {
  if (title && title.trim().length > 0) return title.trim();
  const firstUser = (messages || []).find((m) => m.role === "user") || messages?.[0];
  if (firstUser && firstUser.text) {
    const cleaned = firstUser.text
      .replace(/<[^>]*>/g, "")
      .replace(/[^\p{L}\p{N}\s₹,.-]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (cleaned) {
      const words = cleaned.split(" ").slice(0, 6).join(" ");
      return words.charAt(0).toUpperCase() + words.slice(1);
    }
  }
  return "Celebration Chat";
}

export async function GET(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const deviceId = searchParams.get("deviceId") || "";
  const offset = Math.max(0, parseInt(searchParams.get("offset") || "0", 10));
  const limit = Math.min(30, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));

  if (!isSafeIdentifier(deviceId) || deviceId.length < 8) {
    return NextResponse.json({ error: "Invalid device ID." }, { status: 400 });
  }

  // Rate limit history fetches
  const rl = checkRateLimit(`history:${getClientIp(request)}`, {
    windowMs: 60_000,
    maxAttempts: 25,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  try {
    await dbConnect();
    // Fetch first 2 messages so we can always read user's first query if title isn't stored
    const sessions = await ChatSession.find(
      { deviceId, deletedByUser: { $ne: true } },
      { sessionId: 1, title: 1, messages: { $slice: 2 }, createdAt: 1, updatedAt: 1, _id: 0 }
    )
      .sort({ updatedAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean();

    const total = await ChatSession.countDocuments({
      deviceId,
      deletedByUser: { $ne: true },
    });

    const enrichedSessions = sessions.map((sess: any) => ({
      sessionId: sess.sessionId,
      title: deriveTitle(sess.title, sess.messages),
      createdAt: sess.createdAt,
      updatedAt: sess.updatedAt,
      messages: sess.messages,
    }));

    return NextResponse.json({ sessions: enrichedSessions, total, offset, limit });
  } catch (err) {
    console.error("[chat/history] GET error:", err);
    return NextResponse.json({ error: "Failed to fetch history." }, { status: 500 });
  }
}

// GET full session messages and populate recommended services
export async function POST(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const sessionId = typeof payload.sessionId === "string" ? payload.sessionId : "";
  const deviceId = typeof payload.deviceId === "string" ? payload.deviceId : "";

  if (!isSafeIdentifier(sessionId) || !isSafeIdentifier(deviceId)) {
    return NextResponse.json({ error: "Missing sessionId or deviceId." }, { status: 400 });
  }

  try {
    await dbConnect();
    const session = await ChatSession.findOne(
      { sessionId, deviceId, deletedByUser: { $ne: true } },
      { messages: 1, title: 1, sessionId: 1, createdAt: 1, updatedAt: 1, _id: 0 }
    ).lean();

    if (!session) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    // Collect all serviceIds to populate
    const allServiceIds = new Set<string>();
    for (const msg of (session as any).messages || []) {
      if (Array.isArray(msg.serviceIds)) {
        for (const id of msg.serviceIds) {
          if (id) allServiceIds.add(String(id));
        }
      }
    }

    const serviceMap = new Map<string, any>();
    if (allServiceIds.size > 0) {
      const allServices = await getServices();
      for (const s of allServices) {
        if (s._id) serviceMap.set(String(s._id).toLowerCase(), s);
        if (s.shortId) serviceMap.set(String(s.shortId).toLowerCase(), s);
        if (s.slug) serviceMap.set(String(s.slug).toLowerCase(), s);
      }
    }

    const populatedMessages = ((session as any).messages || []).map((msg: any) => {
      let servicesList: any[] | undefined = undefined;
      if (Array.isArray(msg.serviceIds) && msg.serviceIds.length > 0) {
        servicesList = msg.serviceIds
          .map((id: string) => serviceMap.get(String(id).toLowerCase()))
          .filter(Boolean)
          .map((s: any) => ({
            id: String(s._id),
            title: s.title,
            description: (s.description ?? "").slice(0, 100),
            price: s.priceDiscounted,
            ...(s.priceActual > s.priceDiscounted ? { originalPrice: s.priceActual } : {}),
            location: s.location || "Kolkata",
            withinBudget: true,
            url: `/services/${getServiceUrlSlug(s)}`,
          }));
      }

      return {
        role: msg.role,
        text: msg.text,
        services: servicesList && servicesList.length > 0 ? servicesList : undefined,
        timestamp: msg.timestamp,
      };
    });

    const title = deriveTitle((session as any).title, (session as any).messages);

    return NextResponse.json({
      session: {
        sessionId: (session as any).sessionId,
        title,
        messages: populatedMessages,
        createdAt: (session as any).createdAt,
        updatedAt: (session as any).updatedAt,
      },
    });
  } catch (err) {
    console.error("[chat/history] POST error:", err);
    return NextResponse.json({ error: "Failed to fetch session." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId") || "";
  const deviceId = searchParams.get("deviceId") || "";

  if (!isSafeIdentifier(sessionId) || !isSafeIdentifier(deviceId)) {
    return NextResponse.json(
      { error: "sessionId and deviceId are required." },
      { status: 400 }
    );
  }

  const rl = checkRateLimit(`history-delete:${getClientIp(request)}`, {
    windowMs: 60_000,
    maxAttempts: 10,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  try {
    await dbConnect();
    // Soft-delete: only marks as deleted for user, admin still sees it
    const result = await ChatSession.updateOne(
      { sessionId, deviceId, deletedByUser: { $ne: true } },
      { $set: { deletedByUser: true } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[chat/history] DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete session." }, { status: 500 });
  }
}
