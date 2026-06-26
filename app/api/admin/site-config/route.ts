import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import SiteConfigModel from "@/models/SiteConfig";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    let config = await SiteConfigModel.findOne().lean();
    if (!config) {
      config = await SiteConfigModel.create({});
      config = config.toObject();
    }
    return Response.json({ config });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const body = await request.json();

    let config = await SiteConfigModel.findOne();
    if (!config) {
      config = await SiteConfigModel.create(body);
    } else {
      Object.assign(config, body);
      await config.save();
    }

    return Response.json({ config });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
