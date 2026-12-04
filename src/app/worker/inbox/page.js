import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireRole, ROLES } from "@/app/lib/auth/require-role";
import { getWorkerInbox, WorkerInboxError } from "@/app/lib/worker/inbox";
import WorkerInboxList from "./WorkerInboxList";

export const metadata = { title: "Worker inbox | Sahalak" };

export default function WorkerInboxPage() {
  return (
    <main className="min-h-svh bg-[#06110C] px-4 py-7 font-[Poppins,system-ui,sans-serif] text-[#F5F5F2] sm:px-7 sm:py-9">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/worker/dashboard" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-[#F0A19C] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">← Worker dashboard</Link>
          <Link href="/dashboard/Home" className="inline-flex min-h-11 items-center rounded-xl border border-white/15 bg-[#101915] px-4 text-sm font-semibold text-[#F5F5F2] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Customer view</Link>
        </div>
        <Suspense fallback={<p className="mt-6 text-sm text-[#C3CBC6]" aria-busy="true">Loading your inbox…</p>}>
          <WorkerInboxContent />
        </Suspense>
      </div>
    </main>
  );
}

async function WorkerInboxContent() {
  await connection();
  const user = await requireRole(ROLES.USER, { callbackUrl: "/worker/inbox" });
  let requests;
  try {
    requests = await getWorkerInbox(user.id);
  } catch (error) {
    if (error instanceof WorkerInboxError && error.status === 403) redirect("/worker/activate");
    if (error?.code === "42P01" && error?.message?.includes("worker_notifications")) {
      return <section className="mt-6 rounded-2xl border border-white/15 bg-[#101915] p-5"><h1 className="mb-2 text-2xl font-bold">Worker inbox setup pending</h1><p role="alert" className="mb-0 text-sm text-[#C3CBC6]">Apply <code>db/016-worker-notifications.sql</code> to enable the worker inbox, then refresh this page.</p></section>;
    }
    console.error("Worker inbox load failed", { name: error?.name, code: error?.code });
    return <section className="mt-6 rounded-2xl border border-white/15 bg-[#101915] p-5"><h1 className="mb-2 text-2xl font-bold">Worker inbox</h1><p role="alert" className="mb-0 text-sm text-[#C3CBC6]">Your inbox is unavailable right now. Please try again later.</p></section>;
  }

  return (
    <div className="mt-6">
      <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">Worker space</p>
      <h1 className="mb-2 text-3xl font-extrabold tracking-tight">Matching requests</h1>
      <WorkerInboxList initialRequests={requests}/>
    </div>
  );
}
