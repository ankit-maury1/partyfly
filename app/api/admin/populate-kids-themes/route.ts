import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getSession, hasAdminAccess } from "@/lib/auth";
import dbConnect from "@/lib/mongodb";
import KidsTheme from "@/models/KidsTheme";
import { getPublicKidsThemeName } from "@/lib/public-kids-theme-name";
import crypto from 'crypto';

const girlsThemes = [
    "BARBIE", "FROZEN", "LABUBU", "MERMAID", "PRINCESS", "BOSS BABY GIRL",
    "UNICORN", "BUTTERFLY", "MINION", "CASTLE COUTURE", "BULEY", "MINI MOUSE",
    "BUNNY", "GABBY's DOLL HOUSE", "K-POP DEMON", "KUROMI", "RAINBOW", "FLAMINGO",
    "PINK FARMYARD", "DINO PARK", "ADVENTURE", "GALAXY WISH", "PINK POOL PARTY",
    "AQUA ADVENTURE", "POOH", "SUMMER", "LEMONADE", "RAINBOW FRUIT DELIGHT",
    "LEGO", "BTS EUPHORIA JUNGKOOK", "FAIRYTALE", "WARM TONES", "EXPERIMENT WITH EINSTEIN",
    "BARNYARD", "SCIENCE", "KICK OFF", "AEROPLANE", "WALL POP CONSTRUCTION",
    "COLORFUL POP", "TAYLOR SWIFT"
];

const boysThemes = [
    "SHINCHAN", "SPORTS", "SUPERHERO", "PEPA PIG", "PENGUIN", "COCOMELON",
    "SPIDERMAN", "ASTRONAUT", "CARNIVAL", "CAR", "BIKE", "BOSS BABY", "BABY SHARK",
    "POKEMON", "BEN 10", "LITTLE KRISHNA", "PRINCE", "RACING CAR", "MINNIE MOUSE",
    "MARVEL", "MICKY MOUSE", "HARRY PORTER", "JUNGLE", "HOT AIR BALLOON", "TEDDY",
    "CASINO", "PLAYING CARD", "AVENGER"
];

function slugify(text: string) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

function toTitleCase(str: string) {
    return str.replace(/\w\S*/g, (txt) => {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
    });
}

export async function POST() {
    try {
        const session = await getSession();
        if (!hasAdminAccess(session)) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        await dbConnect();

        let created = 0;
        let updated = 0;

        // Process Girls Themes
        for (const theme of girlsThemes) {
            const sourceName = toTitleCase(theme);
            const name = getPublicKidsThemeName(sourceName);
            const slug = slugify(sourceName);

            const existing = await KidsTheme.findOne({ slug });
            if (!existing) {
                await KidsTheme.create({
                    name,
                    slug,
                    altText: name,
                    gender: "girl",
                    gradient: "from-fuchsia-400 to-pink-500",
                    shortId: crypto.randomBytes(3).toString("hex"),
                    isActive: true
                });
                created++;
            } else {
                existing.name = name;
                existing.altText = name;
                existing.gender = "girl";
                existing.gradient = "from-fuchsia-400 to-pink-500";
                if (!existing.shortId) existing.shortId = crypto.randomBytes(3).toString("hex");
                await existing.save();
                updated++;
            }
        }

        // Process Boys Themes
        for (const theme of boysThemes) {
            const sourceName = toTitleCase(theme);
            const name = getPublicKidsThemeName(sourceName);
            const slug = slugify(sourceName);

            const existing = await KidsTheme.findOne({ slug });
            if (!existing) {
                await KidsTheme.create({
                    name,
                    slug,
                    altText: name,
                    gender: "boy",
                    gradient: "from-blue-400 to-cyan-500",
                    shortId: crypto.randomBytes(3).toString("hex"),
                    isActive: true
                });
                created++;
            } else {
                existing.name = name;
                existing.altText = name;
                existing.gender = "boy";
                existing.gradient = "from-blue-400 to-cyan-500";
                if (!existing.shortId) existing.shortId = crypto.randomBytes(3).toString("hex");
                await existing.save();
                updated++;
            }
        }

        revalidateTag("kids-themes", "max");
        return NextResponse.json({ success: true, created, updated });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
