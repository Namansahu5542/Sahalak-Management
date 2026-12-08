import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { getWorkerInbox, WorkerInboxError } from "@/app/lib/worker/inbox";

const headers = { "Cache-Control": "private, no-store" };

export const GET = withRole(ROLES.USER, async (_request, { user }) => {
  try {
    const requests = await getWorkerInbox(user.id, { includeOwnerPhone: true });
    return NextResponse.json({ requests }, { headers });
  } catch (error) {
    if (error instanceof WorkerInboxError) return NextResponse.json({ error: error.message }, { status: error.status, headers });
    console.error("Worker inbox refresh failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not refresh matching requests." }, { status: 500, headers });
  }
});
