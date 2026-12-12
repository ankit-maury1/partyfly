import { NextRequest, NextResponse } from "next/server";
import { getSession, hasAdminAccess } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import ChatSession from "@/models/ChatSession";
import { getServices } from "@/lib/data-fetchers";
import { getServiceUrlSlug } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  // Auth guard
  let session;
  try {
    session = await getSession();
  } catch {
    return NextResponse.json({ error: "Auth check failed." }, { status: 500 });
  }
  if (!hasAdminAccess(session)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const offset = Math.max(0, parseInt(searchParams.get("offset") || "0", 10));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
  const search = (searchParams.get("search") || "").trim().toLowerCase();

  try {
    await dbConnect();

    const projection = {
      sessionId: 1,
      deviceId: 1,
      title: 1,
      browser: 1,
      os: 1,
      deviceModel: 1,
      country: 1,
      city: 1,
      region: 1,
      deletedByUser: 1,
      createdAt: 1,
      updatedAt: 1,
      messages: search ? 1 : { $slice: 1 },
    };
    const sessionQuery = ChatSession.find({}, projection).sort({
      updatedAt: -1,
    });

    let sessions: any[];
    let total: number;
    if (search) {
      const allSessions = await sessionQuery.lean();
      const matchingSessions = allSessions.filter((chatSession: any) =>
        (chatSession.messages || []).some(
          (message: { text?: string }) =>
            typeof message.text === "string" &&
            message.text.toLowerCase().includes(search)
        )
      );
      total = matchingSessions.length;
      sessions = matchingSessions.slice(offset, offset + limit);
    } else {
      [sessions, total] = await Promise.all([
        sessionQuery.skip(offset).limit(limit).lean(),
        ChatSession.countDocuments(),
      ]);
    }

    // Compute message count separately
    const sessionIds = sessions.map((s: any) => s.sessionId);
    const msgCounts = await ChatSession.aggregate([
      { $match: { sessionId: { $in: sessionIds } } },
      { $project: { sessionId: 1, msgCount: { $size: "$messages" } } },
    ]);
    const countMap = msgCounts.reduce(
      (acc: Record<string, number>, s: any) => {
        acc[s.sessionId] = s.msgCount;
        return acc;
      },
      {}
    );

    const enriched = sessions.map((s: any) => ({
      ...s,
      messageCount: countMap[s.sessionId] || 0,
      _id: undefined,
    }));

    return NextResponse.json({ sessions: enriched, total, offset, limit });
  } catch (err) {
    console.error("[admin/chat-history] GET error:", err);
    return NextResponse.json({ error: "Failed to fetch sessions." }, { status: 500 });
  }
}

// Get full session for admin view
export async function POST(request: NextRequest) {
  let session;
  try {
    session = await getSession();
  } catch {
    return NextResponse.json({ error: "Auth check failed." }, { status: 500 });
  }
  if (!hasAdminAccess(session)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid body." }, { status: 400 });
  }

  const sessionId = typeof body.sessionId === "string" ? body.sessionId : "";
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId required." }, { status: 400 });
  }

  try {
    await dbConnect();
    const chatSession = await ChatSession.findOne(
      { sessionId },
      { messages: 1, sessionId: 1, deviceId: 1, title: 1, browser: 1, os: 1, deviceModel: 1, country: 1, city: 1, region: 1, rawIp: 1, deletedByUser: 1, createdAt: 1, updatedAt: 1, _id: 0 }
    ).lean();

    if (!chatSession) {
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    // Collect and resolve serviceIds
    const allServiceIds = new Set<string>();
    for (const msg of (chatSession as any).messages || []) {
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
        if (s._id) serviceMap.set(String(s._id), s);
        if (s.shortId) serviceMap.set(String(s.shortId), s);
        if (s.slug) serviceMap.set(String(s.slug), s);
      }
    }

    const populatedMessages = ((chatSession as any).messages || []).map((msg: any) => {
      let servicesList: any[] | undefined = undefined;
      if (Array.isArray(msg.serviceIds) && msg.serviceIds.length > 0) {
        servicesList = msg.serviceIds
          .map((id: string) => serviceMap.get(String(id)))
          .filter(Boolean)
          .map((s: any) => ({
            id: String(s._id),
            title: s.title,
            description: (s.description ?? "").slice(0, 100),
            price: s.priceDiscounted,
            ...(s.priceActual > s.priceDiscounted ? { originalPrice: s.priceActual } : {}),
            location: s.location || "Kolkata",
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

    return NextResponse.json({
      session: {
        ...chatSession,
        messages: populatedMessages,
      },
    });
  } catch (err) {
    console.error("[admin/chat-history] POST error:", err);
    return NextResponse.json({ error: "Failed to fetch session." }, { status: 500 });
  }
}
