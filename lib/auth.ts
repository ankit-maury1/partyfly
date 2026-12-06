import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/mongodb";
import AdminUser from "@/models/AdminUser";
import {
  ALL_ADMIN_ACCESS_ROLES,
  DEFAULT_ADMIN_ROLE,
  hasRequiredRole,
  isAdminRole,
  normalizeAdminRole,
  type AdminRole,
} from "@/lib/roles";

export type { AdminRole } from "@/lib/roles";

const COOKIE_NAME = "pf_admin_session";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days

function getEncodedKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  return new TextEncoder().encode(secret);
}

// ── JWT Operations ──────────────────────────────────────

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: AdminRole;
  avatar?: string;
}

export async function signJWT(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getEncodedKey());
}

export async function verifyJWT(token: string): Promise<SessionPayload | null> {
  const encodedKey = getEncodedKey();
  try {
    const { payload } = await jwtVerify(token, encodedKey, {
      algorithms: ["HS256"],
    });
    const role = normalizeAdminRole(payload.role);
    if (typeof payload.userId !== "string" || !role) {
      return null;
    }
    return {
      userId: payload.userId,
      email: typeof payload.email === "string" ? payload.email : "",
      name: typeof payload.name === "string" ? payload.name : "",
      role,
      avatar: typeof payload.avatar === "string" ? payload.avatar : undefined,
    };
  } catch {
    return null;
  }
}

// ── Password Operations ─────────────────────────────────

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ── Session Management ──────────────────────────────────

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await signJWT(payload);
  const expiresAt = new Date(Date.now() + SESSION_DURATION);
  const cookieStore = await cookies();

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
    sameSite: "lax",
    path: "/",
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  const session = await verifyJWT(token);
  if (!session) return null;

  await dbConnect();
  const activeUser = await AdminUser.findOne({
    _id: session.userId,
    isActive: true,
  })
    .select("role name email avatar")
    .lean();

  if (!activeUser) return null;

  const role = normalizeAdminRole(activeUser.role) ?? DEFAULT_ADMIN_ROLE;
  if (!isAdminRole(role)) return null;

  return {
    userId: session.userId,
    email: activeUser.email || session.email,
    name: activeUser.name || session.name,
    role,
    avatar: activeUser.avatar ?? session.avatar,
  };
}

export function hasAdminAccess(
  session: SessionPayload | null | undefined,
  allowedRoles: readonly AdminRole[] = ALL_ADMIN_ACCESS_ROLES
): session is SessionPayload {
  return Boolean(session && hasRequiredRole(session.role, allowedRoles));
}

export async function getAdminSession(
  allowedRoles: readonly AdminRole[] = ALL_ADMIN_ACCESS_ROLES
): Promise<SessionPayload | null> {
  const session = await getSession();
  return hasAdminAccess(session, allowedRoles) ? session : null;
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

// ── Auth Guard Helper ───────────────────────────────────

export async function requireAuth(
  allowedRoles: readonly AdminRole[] = ALL_ADMIN_ACCESS_ROLES
): Promise<SessionPayload> {
  const session = await getSession();
  if (!hasAdminAccess(session, allowedRoles)) {
    throw new Error("Unauthorized");
  }
  return session;
}

// ── API Auth Check ──────────────────────────────────────

export async function getAuthOrThrow(
  allowedRoles: readonly AdminRole[] = ALL_ADMIN_ACCESS_ROLES
): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }
  if (!hasAdminAccess(session, allowedRoles)) {
    throw new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }
  return session;
}
