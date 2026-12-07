import { NextResponse } from "next/server";
import { z } from "zod";
import { ROLES, withRole } from "@/app/lib/auth/require-role";
import { getWorkerReviewCounts, listWorkersForReview, WORKER_REVIEW_STATUSES } from "@/app/lib/admin/workers";

const headers = { "Cache-Control": "private, no-store" };

export const GET = withRole(ROLES.ADMIN, async (request) => {
  const status = z.enum(WORKER_REVIEW_STATUSES).safeParse(new URL(request.url).searchParams.get("status") || "pending");
  if (!status.success) return NextResponse.json({ error: "Choose a valid review queue." }, { status: 400, headers });
  try {
    const [applications, counts] = await Promise.all([
      listWorkersForReview(status.data),
      getWorkerReviewCounts(),
    ]);
    return NextResponse.json({ status: status.data, applications, counts }, { headers });
  } catch (error) {
    console.error("Admin worker queue refresh failed", { name: error?.name, code: error?.code });
    return NextResponse.json({ error: "Could not refresh the review queue." }, { status: 500, headers });
  }
});
