import { NextResponse } from "next/server";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { getWorkerApplications } from "@/app/lib/worker/applications";

const headers = { "Cache-Control": "private, no-store" };

export const GET = withRole(ROLES.USER, async (_request, { user }) => {
  try {
    const applications = await getWorkerApplications(user.id);
    return NextResponse.json({ applications }, { headers });
  } catch (error) {
    console.error("Worker applications refresh failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not refresh your applications." }, { status: 500, headers });
  }
});
