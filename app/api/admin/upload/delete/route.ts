import { NextRequest } from "next/server";
import { getSession, hasAdminAccess } from "@/lib/auth";
import { DELETE_ALLOWED_ROLES } from "@/lib/roles";
import { deleteFromImgbb } from "@/lib/imgbb";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!hasAdminAccess(session)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasAdminAccess(session, DELETE_ALLOWED_ROLES)) {
    return Response.json(
      { error: "Forbidden. Reviewer account cannot delete any data." },
      { status: 403 }
    );
  }

  try {
    const { deleteUrl } = await request.json();
    if (!deleteUrl) {
      return Response.json({ error: "No deleteUrl provided" }, { status: 400 });
    }

    const success = await deleteFromImgbb(deleteUrl);
    return Response.json({ success });
  } catch (error: any) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
