import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { getSession } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import Category from "@/models/Category";
import KidsTheme from "@/models/KidsTheme";

type PipelineStatus = "PENDING" | "UPLOADED" | "GEMINI_DONE" | "COMPLETED";

interface PipelineItem {
  fileName: string;
  status: PipelineStatus;
  imageUrl?: string;
  gemini?: {
    title: string;
    description: string;
    features: string[];
  };
  serviceId?: string;
  updatedAt?: string;
  error?: string;
}

interface StoredImageState {
  fileName: string;
  status: PipelineStatus;
  imgbb?: { url?: string };
  gemini?: PipelineItem["gemini"];
  serviceId?: string;
  updatedAt?: string;
  error?: string;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const statePath = path.join(process.cwd(), "scripts", "progress-state.json");
  const requestUrl = new URL(request.url);
  const requestedStatus = requestUrl.searchParams.get("status") || "ALL";
  const offset = Math.max(0, Number(requestUrl.searchParams.get("offset") || 0));
  const limit = Math.min(15, Math.max(10, Number(requestUrl.searchParams.get("limit") || 10)));
  let state: Record<string, StoredImageState> = {};

  try {
    const raw = await fs.readFile(statePath, "utf8");
    state = JSON.parse(raw) as Record<string, StoredImageState>;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      return NextResponse.json({ error: "Unable to read image pipeline state" }, { status: 500 });
    }
  }

  const allItems = Object.values(state).map<PipelineItem>((item) => ({
    fileName: item.fileName,
    status: item.status,
    imageUrl: item.imgbb?.url,
    gemini: item.gemini,
    serviceId: item.serviceId,
    updatedAt: item.updatedAt,
    error: item.error,
  }));

  const filteredItems = requestedStatus === "ALL"
    ? allItems
    : allItems.filter((item) => item.status === requestedStatus);

  const counts = allItems.reduce<Record<string, number>>((result, item) => {
    result[item.status] = (result[item.status] || 0) + 1;
    return result;
  }, { PENDING: 0, UPLOADED: 0, GEMINI_DONE: 0, COMPLETED: 0 });

  try {
    await dbConnect();
    const [categoryRecords, themeRecords] = await Promise.all([
      Category.find({ isActive: true }).select("name icon").sort({ order: 1, name: 1 }).lean(),
      KidsTheme.find({ isActive: true }).select("name icon imageUrl").sort({ name: 1 }).lean(),
    ]);

    return NextResponse.json({
      items: filteredItems.slice(offset, offset + limit),
      total: filteredItems.length,
      offset,
      limit,
      hasMore: offset + limit < filteredItems.length,
      counts: { ALL: allItems.length, ...counts },
      categories: categoryRecords,
      kidsThemes: themeRecords,
    });
  } catch {
    return NextResponse.json({ error: "Unable to load categories and kids themes" }, { status: 500 });
  }
}
