import { NextRequest } from "next/server";
import dbConnect from "@/lib/mongodb";
import SiteConfigModel from "@/models/SiteConfig";
import { getSession } from "@/lib/auth";
import { formatPhoneDisplay, formatWhatsAppNumber } from "@/lib/phone";
import { revalidateTag } from "next/cache";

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

    // ── Normalize contact phone & whatsapp in the returned payload ──
    if (config?.contact) {
      const waRaw =
        typeof config.contact.whatsapp === "object"
          ? config.contact.whatsapp?.number || config.contact.whatsapp?.displayNumber
          : config.contact.whatsapp;
      const cleanWa = formatWhatsAppNumber(waRaw);
      const displayWa = formatPhoneDisplay(waRaw);
      config.contact.whatsapp = {
        number: cleanWa,
        displayNumber: displayWa,
        defaultMessage:
          (typeof config.contact.whatsapp === "object"
            ? config.contact.whatsapp?.defaultMessage
            : "") || "Hi! I want to book a decoration.",
      };
      if (config.contact.phone) {
        config.contact.phone = formatPhoneDisplay(config.contact.phone);
      }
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

    // ── Normalize contact.whatsapp and contact.phone in incoming body ──
    if (body?.contact) {
      if (body.contact.whatsapp) {
        const waRaw =
          typeof body.contact.whatsapp === "object"
            ? body.contact.whatsapp.number || body.contact.whatsapp.displayNumber
            : body.contact.whatsapp;
        body.contact.whatsapp = {
          number: formatWhatsAppNumber(waRaw),
          displayNumber: formatPhoneDisplay(waRaw),
          defaultMessage:
            (typeof body.contact.whatsapp === "object"
              ? body.contact.whatsapp.defaultMessage
              : "") || "Hi! I want to book a decoration.",
        };
      }
      if (body.contact.phone) {
        body.contact.phone = formatPhoneDisplay(body.contact.phone);
      }
    }

    let config = await SiteConfigModel.findOne();
    if (!config) {
      config = await SiteConfigModel.create(body);
    } else {
      // Deep merge nested fields to avoid overwriting defaults
      deepMerge(config, body);
      // Ensure phone and whatsapp are consistently formatted on Mongoose document
      if (config.contact) {
        if (config.contact.whatsapp) {
          const waRaw =
            typeof config.contact.whatsapp === "object"
              ? (config.contact.whatsapp as any).number || (config.contact.whatsapp as any).displayNumber
              : (config.contact as any).whatsapp;
          (config.contact as any).whatsapp = {
            number: formatWhatsAppNumber(waRaw),
            displayNumber: formatPhoneDisplay(waRaw),
            defaultMessage:
              (typeof config.contact.whatsapp === "object"
                ? (config.contact.whatsapp as any).defaultMessage
                : "") || "Hi! I want to book a decoration.",
          };
        }
        if (config.contact.phone) {
          config.contact.phone = formatPhoneDisplay(config.contact.phone);
        }
      }
      await config.save();
    }

    revalidateTag("siteConfig", "max");
    return Response.json({ config });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
