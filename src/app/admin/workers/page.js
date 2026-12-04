import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { ROLES, requireRole } from "@/app/lib/auth/require-role";
import { getWorkerReviewCounts, listWorkersForReview, WORKER_REVIEW_STATUSES } from "@/app/lib/admin/workers";
import WorkerReviewActions from "./WorkerReviewActions";

export const metadata = { title: "Review workers | Sahalak admin" };

export default function AdminWorkersPage({ searchParams }) {
  return (
    <Suspense fallback={<p className="text-sm text-[#c3cbc6]" aria-busy="true">Loading workers…</p>}>
      <AdminWorkersContent searchParams={searchParams} />
    </Suspense>
  );
}

async function AdminWorkersContent({ searchParams }) {
  await connection();
  const params = await searchParams;
  const requestedStatus = Array.isArray(params?.status) ? null : params?.status;
  const status = requestedStatus || "pending";
  if (!WORKER_REVIEW_STATUSES.includes(status)) redirect("/admin/workers?status=pending");
  await requireRole(ROLES.ADMIN, { callbackUrl: "/admin/workers" });
  const [applications, counts] = await Promise.all([
    listWorkersForReview(status),
    getWorkerReviewCounts(),
  ]);
  return <WorkerReviewActions status={status} applications={applications} counts={counts} />;
}
