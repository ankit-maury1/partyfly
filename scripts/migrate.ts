import mongoose from 'mongoose';
import crypto from 'crypto';
import fs from 'fs';
import { ensureMongoTls } from '../lib/mongodb-uri';

const envContent = fs.readFileSync('.env.local', 'utf8');
const match = envContent.match(/MONGODB_URI=(.*)/);
let MONGODB_URI = match ? match[1].trim() : process.env.MONGODB_URI;
if (MONGODB_URI) {
    MONGODB_URI = MONGODB_URI.replace(/^['"]|['"]$/g, '');
}


if (!MONGODB_URI) {
    console.error("No MONGODB_URI in env");
    process.exit(1);
}

const ServiceSchema = new mongoose.Schema({
    shortId: String,
    category: mongoose.Schema.Types.Mixed,
    theme: mongoose.Schema.Types.Mixed,
}, { strict: false });

async function run() {
    try {
        await mongoose.connect(ensureMongoTls(MONGODB_URI as string));
        const Service = mongoose.model('Service', ServiceSchema);

        const services = await Service.find({});
        let count = 0;

        for (const service of services) {
            let changed = false;

            if (!service.shortId) {
                service.shortId = crypto.randomBytes(3).toString("hex");
                changed = true;
            }

            if (typeof service.category === "string") {
                service.category = [service.category];
                changed = true;
            }

            if (typeof service.theme === "string") {
                service.theme = service.theme ? [service.theme] : [];
                changed = true;
            }

            if (changed) {
                await service.save();
                count++;
            }
        }

        console.log(`Migrated ${count} services.`);
    } catch (error) {
        console.error("Migration error:", error);
    } finally {
        await mongoose.disconnect();
        process.exit(0);
    }
}

run();
