import mongoose from 'mongoose';
import dbConnect, { dbDisconnect } from '../lib/mongodb';
import Category from '../models/Category';
import Service from '../models/Service';


const themes = [
    "BIRTHDAY",
    "Baby shower",
    "BABY WELCOME",
    "Rice ceremony",
    "Kids birthday",
    "Adult birthday",
    "Surprise birthday",
    "Ring setup",
    "wedding anniversary",
    "Bride to be",
    "First night decoration",
    "Pool party",
    "HOUSE WARMING DECORATION",
    "Kids activities",
    "Kids birthday decoration",
    "Personalised gift",
    "Proposal setup",
    "Bachelorette decoration",
    "FLOWER DECORATION",
    "Helium balloons",
    "Birthday balloon gift",
    "Banquet stage decoration",
    "All party decoration",
    "Neon decoration",
    "Gift hampers & combos",
    "Balloon bouquets",
    "Candlelight dinner",
    "Food catering",
    "New year decoration",
    "Navratri decoration",
    "Republic day decoration",
    "Valentines day special",
    "Holi decoration",
    "Independence day decoration",
    "Rakhi special",
    "Janmashtami decoration",
    "Ganesh chaturthi decoration",
    "New shop opening decoration",
    "New car reveal decoration",
    "Something else 🔍"
];

function slugify(text: string) {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

async function run() {
    try {
        await dbConnect();
        console.log("Connected to DB");
        
        // 1. Get counts from Service for category
        const serviceCounts = await Service.aggregate([
            { $match: { isActive: true } },
            { $unwind: "$category" },
            { $group: { _id: "$category", count: { $sum: 1 } } }
        ]);
        
        // Get counts from Service for theme too, in case they are stored there
        const themeCounts = await Service.aggregate([
            { $match: { isActive: true } },
            { $unwind: "$theme" },
            { $group: { _id: "$theme", count: { $sum: 1 } } }
        ]);
        
        const countMap: Record<string, number> = {};
        serviceCounts.forEach(c => { countMap[c._id] = (countMap[c._id] || 0) + c.count; });
        themeCounts.forEach(c => { countMap[c._id] = (countMap[c._id] || 0) + c.count; });
        
        // 2. Map themes to include count
        const themeData = themes.map(name => {
            const slug = slugify(name);
            return {
                name,
                slug,
                count: countMap[slug] || 0
            };
        });
        
        // 3. Sort by count descending
        themeData.sort((a, b) => b.count - a.count);
        
        // 4. Update or insert categories in DB
        for (let i = 0; i < themeData.length; i++) {
            const item = themeData[i];
            const order = i + 1;
            
            await Category.findOneAndUpdate(
                { slug: item.slug },
                { 
                    $set: { 
                        name: item.name,
                        order,
                        imageUrl: "", // removing image
                        icon: "", // remove icon if any, so they are plain text pills
                        isActive: true
                    }
                },
                { upsert: true, new: true }
            );
            console.log(`Updated ${item.name} (slug: ${item.slug}) with order ${order} and count ${item.count}`);
        }

        console.log("Done updating categories.");
    } catch (error) {
        console.error("Error populating categories:", error);
    } finally {
        await dbDisconnect();
        process.exit(0);
    }
}

run().catch(console.error);
