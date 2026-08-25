import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import SiteConfigModel from "@/models/SiteConfig";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    let config: any = await SiteConfigModel.findOne().lean();
    if (!config) {
      const created = await SiteConfigModel.create({});
      config = created.toObject();
    }

    // ── Normalize legacy string whatsapp in the returned payload ──
    if (config?.contact?.whatsapp && typeof config.contact.whatsapp === "string") {
      const rawNumber = config.contact.whatsapp.replace(/\D/g, "");
      config.contact.whatsapp = {
        number: rawNumber,
        displayNumber: `+${rawNumber}`,
        defaultMessage: "Hi! I want to book a decoration.",
      };
    }

    return Response.json({ config });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

function deepMerge(target: any, source: any) {
  for (const key in source) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      if (source[key] !== null && typeof source[key] === "object" && !Array.isArray(source[key])) {
        if (!target[key]) target[key] = {};
        deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    await dbConnect();
    const body = await request.json();

    // ── Normalize contact.whatsapp: old DB stores it as a plain string ──
    // Mongoose schema expects an object { number, displayNumber, defaultMessage }
    if (body?.contact?.whatsapp && typeof body.contact.whatsapp === "string") {
      const rawNumber = body.contact.whatsapp.replace(/\D/g, "");
      body.contact.whatsapp = {
        number: rawNumber,
        displayNumber: `+${rawNumber}`,
        defaultMessage: "Hi! I want to book a decoration.",
      };
    }

    let config = await SiteConfigModel.findOne();
    if (!config) {
      config = await SiteConfigModel.create(body);
    } else {
      // Deep merge nested fields to avoid overwriting defaults
      deepMerge(config, body);
      // Also fix the live Mongoose document if whatsapp is currently a string
      if (config.contact?.whatsapp && typeof (config.contact as any).whatsapp === "string") {
        const rawNumber = ((config.contact as any).whatsapp as string).replace(/\D/g, "");
        (config.contact as any).whatsapp = {
          number: rawNumber,
          displayNumber: `+${rawNumber}`,
          defaultMessage: "Hi! I want to book a decoration.",
        };
      }
      await config.save();
    }

    return Response.json({ config });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
