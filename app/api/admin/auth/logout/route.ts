import { destroySession } from "@/lib/auth";
import { resolveSecureBaseUrl } from "@/lib/secure-url";

export async function POST() {
  await destroySession();
  return Response.json({ success: true });
}

export async function GET() {
  await destroySession();
  const baseUrl = resolveSecureBaseUrl(
    process.env.NEXTAUTH_URL,
    "NEXTAUTH_URL"
  );
  return Response.redirect(`${baseUrl}/admin/login`);
}
