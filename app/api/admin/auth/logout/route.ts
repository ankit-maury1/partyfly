import { destroySession } from "@/lib/auth";

export async function POST() {
  await destroySession();
  return Response.json({ success: true });
}

export async function GET() {
  await destroySession();
  const baseUrl = process.env.NEXTAUTH_URL || "https://partyfly.in";
  return Response.redirect(`${baseUrl}/admin/login`);
}
