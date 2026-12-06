import { initializeApp, getApps, cert, App } from "firebase-admin/app";
import {
  getMessaging,
  MulticastMessage,
  SendResponse,
} from "firebase-admin/messaging";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import { ADMIN_ROLES } from "@/lib/roles";

/**
 * Initializes and returns the Firebase Admin App instance.
 * Supports credentials from individual env vars (FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY)
 * or a single FIREBASE_SERVICE_ACCOUNT_KEY JSON/base64 string.
 */
export function getFirebaseAdminApp(): App | null {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return existingApps[0];
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

  try {
    if (serviceAccountJson) {
      // Decode from base64 if needed, otherwise parse JSON directly
      const jsonStr = serviceAccountJson.startsWith("{")
        ? serviceAccountJson
        : Buffer.from(serviceAccountJson, "base64").toString("utf-8");
      const serviceAccount = JSON.parse(jsonStr);

      return initializeApp({
        credential: cert(serviceAccount),
      });
    }

    if (projectId && clientEmail && privateKey) {
      // Normalize escaped newlines in the private key
      privateKey = privateKey.replace(/\\n/g, "\n");

      return initializeApp({
        credential: cert({
          projectId,
          clientEmail,
          privateKey,
        }),
      });
    }

    console.warn(
      "[firebase-admin] Firebase credentials not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY."
    );
    return null;
  } catch (error) {
    console.error("[firebase-admin] Error initializing Firebase Admin SDK:", error);
    return null;
  }
}

export interface BookingPushData {
  bookingId: string;
  customerName: string;
  customerPhone?: string;
  serviceName: string;
  price?: number | string;
  bookingDate?: string;
  bookingTime?: string;
}

/**
 * Dispatches a high-priority data-only push notification to all active admin devices.
 * This payload wakes up the Android device native background service
 * even when the screen is locked or in Doze mode.
 */
export async function sendAdminBookingPushNotification(data: BookingPushData) {
  try {
    const app = getFirebaseAdminApp();
    if (!app) {
      console.warn("[FCM] Firebase Admin not initialized. Skipping push dispatch.");
      return { success: false, reason: "Firebase Admin not initialized" };
    }

    await dbConnect();

    // 1. Fetch active admins and gather their registered device tokens
    const admins = await AdminUser.find({
      isActive: true,
      $or: [{ role: { $in: ADMIN_ROLES } }, { role: { $exists: false } }],
    })
      .select("fcmTokens")
      .lean();
    const tokenSet = new Set<string>();

    for (const adminUser of admins) {
      if (Array.isArray(adminUser.fcmTokens)) {
        for (const item of adminUser.fcmTokens) {
          if (item?.token && typeof item.token === "string" && item.token.trim().length > 0) {
            tokenSet.add(item.token.trim());
          }
        }
      }
    }

    const tokens = Array.from(tokenSet);
    if (tokens.length === 0) {
      console.log("[FCM] No registered admin device tokens found in MongoDB.");
      return { success: true, count: 0, message: "No tokens found" };
    }

    console.log(`[FCM] Sending high-priority alert to ${tokens.length} admin device(s)...`);

    // 2. Build High-Priority DATA-ONLY message payload
    // Crucial: We do NOT include a top-level 'notification' block.
    // A data-only payload forces Android to pass the message directly to
    // our native FirebaseMessagingService.onMessageReceived, even in background or Doze mode!
    const message: MulticastMessage = {
      tokens,
      data: {
        type: "NEW_BOOKING_ALERT",
        bookingId: String(data.bookingId || ""),
        customerName: String(data.customerName || "Customer"),
        customerPhone: String(data.customerPhone || ""),
        serviceName: String(data.serviceName || "New Party Order"),
        price: String(data.price || "0"),
        bookingDate: String(data.bookingDate || ""),
        bookingTime: String(data.bookingTime || ""),
        clickUrl: `/admin/bookings/${data.bookingId}`,
        timestamp: String(Date.now()),
      },
      android: {
        priority: "high",
        ttl: 60 * 60 * 24, // 24 hours
      },
    };

    // 3. Dispatch to Google FCM
    const messaging = getMessaging(app);
    const response = await messaging.sendEachForMulticast(message);
    console.log(
      `[FCM] Notification sent. Success: ${response.successCount}, Failures: ${response.failureCount}`
    );

    // 4. Auto-cleanup dead/expired tokens if Google reports them invalid
    if (response.failureCount > 0) {
      const deadTokens: string[] = [];
      response.responses.forEach((resp: SendResponse, idx: number) => {
        if (!resp.success) {
          const errCode = resp.error?.code;
          if (
            errCode === "messaging/invalid-registration-token" ||
            errCode === "messaging/registration-token-not-registered"
          ) {
            deadTokens.push(tokens[idx]);
          }
        }
      });

      if (deadTokens.length > 0) {
        console.log(
          `[FCM] Purging ${deadTokens.length} expired/unregistered token(s) from MongoDB...`
        );
        await AdminUser.updateMany(
          {},
          {
            $pull: {
              fcmTokens: { token: { $in: deadTokens } },
            },
          }
        );
      }
    }

    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
    };
  } catch (error) {
    console.error("[FCM] Error dispatching admin push notification:", error);
    return { success: false, error };
  }
}
