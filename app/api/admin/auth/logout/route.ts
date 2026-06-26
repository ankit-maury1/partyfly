import { destroySession } from "@/lib/auth";

export async function POST() {
  await destroySession();
  return Response.json({ success: true });
}

export async function GET() {
  await destroySession();
  const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
  return Response.redirect(`${baseUrl}/admin/login`);
}
