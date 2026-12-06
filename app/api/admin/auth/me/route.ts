import { getSession, hasAdminAccess } from "@/lib/auth";

export async function GET() {
  const session = await getSession();

  if (!hasAdminAccess(session)) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  return Response.json({ user: session });
}
