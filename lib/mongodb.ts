import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/partyfly";

if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
}

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections growing exponentially
 * during API Route usage.
 */
let cached = (global as any).mongoose;

if (!cached) {
    cached = (global as any).mongoose = { conn: null, promise: null };
}

async function dbConnect() {
    if (cached.conn && cached.conn.readyState === 1) {
        return cached.conn;
    }

    if (mongoose.connection.readyState === 1) {
        cached.conn = mongoose;
        return cached.conn;
    }

    if (!cached.promise) {
        const opts = {
            bufferCommands: false,
            dbName: "partyfly", // Ensures we always use the "partyfly" database
            maxPoolSize: 10, // Max 10 connections per serverless / container instance
            minPoolSize: 0, // Allow idle connections to scale down to 0
            maxIdleTimeMS: 10000, // Close idle connections after 10s of inactivity
            serverSelectionTimeoutMS: 5000, // Fail fast if server is unreachable
            socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
            connectTimeoutMS: 10000,
        };

        // If Mongoose has a stale/dirty connection (e.g. from hot reload with updated URI), disconnect first
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }

        cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongooseInstance) => {
            return mongooseInstance;
        });
    }

    try {
        cached.conn = await cached.promise;
    } catch (e) {
        cached.promise = null;
        throw e;
    }

    return cached.conn;
}

export async function dbDisconnect() {
    if (cached.conn || mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
        cached.conn = null;
        cached.promise = null;
    }
}

export default dbConnect;
