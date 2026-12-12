import mongoose from 'mongoose';
import { ensureMongoTls } from "@/lib/mongodb-uri";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/partyfly";
const SECURE_MONGODB_URI = ensureMongoTls(MONGODB_URI);

if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
}

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development and reuse connection across serverless invocations.
 */
let cached = (global as any).mongoose;

if (!cached) {
    cached = (global as any).mongoose = { conn: null, promise: null };
}

async function dbConnect() {
    // 1. If connection already established and ready, return it immediately
    if (mongoose.connection.readyState === 1) {
        cached.conn = mongoose;
        return cached.conn;
    }

    // 2. If a connection is already in progress, await it
    if (cached.promise) {
        try {
            cached.conn = await cached.promise;
            return cached.conn;
        } catch (e) {
            cached.promise = null;
            throw e;
        }
    }

    // 3. Configure connection options tuned for Serverless & Atlas M0 (500 connections limit)
    const opts: mongoose.ConnectOptions = {
        bufferCommands: false,
        dbName: "partyfly",
        maxPoolSize: 2, // Maximum 2 connections per container (prevents exhausting Atlas M0 500 conn limit)
        minPoolSize: 0, // Closes idle connections down to 0
        maxIdleTimeMS: 5000, // Close idle connections after 5 seconds to free Atlas capacity
        serverSelectionTimeoutMS: 5000, // Fail fast if unreachable
        socketTimeoutMS: 30000, // Close sockets after 30s
        connectTimeoutMS: 8000,
    };

    cached.promise = mongoose.connect(SECURE_MONGODB_URI, opts).then((mongooseInstance) => {
        cached.conn = mongooseInstance;
        return mongooseInstance;
    }).catch((err) => {
        cached.promise = null;
        cached.conn = null;
        throw err;
    });

    try {
        cached.conn = await cached.promise;
    } catch (e) {
        cached.promise = null;
        cached.conn = null;
        throw e;
    }

    return cached.conn;
}

export async function dbDisconnect() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        cached.conn = null;
        cached.promise = null;
    }
}

export default dbConnect;

