import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { getWorkerDashboard, WorkerDashboardError } from "@/app/lib/worker/dashboard";

const headers = { "Cache-Control": "private, no-store" };

export const GET = withRole(ROLES.USER, async (_request, { user }) => {
  try {
    const summary = await getWorkerDashboard(user.id);
    return NextResponse.json(summary, { headers });
  } catch (error) {
    if (error instanceof WorkerDashboardError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers });
    }
    console.error("Worker dashboard refresh failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not refresh your worker dashboard." }, { status: 500, headers });
  }
});
