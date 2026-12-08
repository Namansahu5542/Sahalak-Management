import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { requireRole, ROLES } from "@/app/lib/auth/require-role";
import { getWorkerInbox, WorkerInboxError } from "@/app/lib/worker/inbox";
import WorkerInboxList from "./WorkerInboxList";
import WorkerInboxIllustration from "./WorkerInboxIllustration";

export const metadata = { title: "Worker inbox | Sahalak" };

export default function WorkerInboxPage() {
  return (
    <main className="worker-inbox-root min-h-svh bg-[#06070a] px-4 py-7 font-[DM_Sans,system-ui,sans-serif] text-[#efedef] sm:px-7 sm:py-9">
      <style>{`.worker-inbox-root{background-image:radial-gradient(ellipse at 10% 20%,rgba(91,59,43,.39),transparent 38%),radial-gradient(ellipse at 95% 90%,rgba(12,30,60,.54),transparent 38%)}.worker-inbox-root :is(h1,h2,h3){font-family:Manrope,"DM Sans",system-ui,sans-serif}`}</style>
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/worker/dashboard" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-[#d4ff19] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]">← Worker dashboard</Link>
          <Link href="/dashboard/Home" className="inline-flex min-h-11 items-center rounded-full border border-[rgba(235,224,220,.21)] bg-[rgba(255,255,255,.06)] px-4 text-sm font-semibold text-[#efedef] no-underline hover:bg-white/[.1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4ff19]">Customer view</Link>
        </div>
        <div className="mt-6 grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr))] min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(360px,.9fr)]">
          <Suspense fallback={<p className="rounded-[22px] border border-[rgba(235,224,220,.21)] bg-[linear-gradient(135deg,rgba(99,71,56,.87),rgba(54,37,32,.94)_64%,rgba(30,31,39,.96))] p-5 text-sm text-[#d2c6c6]" aria-busy="true">Loading your inbox…</p>}>
            <WorkerInboxContent />
          </Suspense>
          <WorkerInboxIllustration />
        </div>
      </div>
    </main>
  );
}

async function WorkerInboxContent() {
  await connection();
  const user = await requireRole(ROLES.USER, { callbackUrl: "/worker/inbox" });
  let requests;
  try {
    requests = await getWorkerInbox(user.id, { includeOwnerPhone: true });
  } catch (error) {
    if (error instanceof WorkerInboxError && [403, 428].includes(error.status)) redirect("/worker/activate");
    if (error?.code === "42P01" && error?.message?.includes("worker_notifications")) {
      return <section className="mt-6 rounded-2xl border border-white/15 bg-[#101915] p-5"><h1 className="mb-2 text-2xl font-bold">Worker inbox setup pending</h1><p role="alert" className="mb-0 text-sm text-[#C3CBC6]">Apply <code>db/016-worker-notifications.sql</code> to enable the worker inbox, then refresh this page.</p></section>;
    }
    console.error("Worker inbox load failed", { name: error?.name, code: error?.code });
    return <section className="mt-6 rounded-2xl border border-white/15 bg-[#101915] p-5"><h1 className="mb-2 text-2xl font-bold">Worker inbox</h1><p role="alert" className="mb-0 text-sm text-[#C3CBC6]">Your inbox is unavailable right now. Please try again later.</p></section>;
  }

  return (
    <div>
      <p className="mb-2 flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[.16em] text-[#d2c6c6]"><span className="size-2 rounded-full bg-[#d4ff19]" aria-hidden="true"/>Worker space · Request inbox</p>
      <h1 className="mb-3 text-[clamp(42px,9vw,75px)] font-extrabold leading-[1.06] tracking-[-.055em]">Matching requests</h1>
      <WorkerInboxList initialRequests={requests}/>
    </div>
  );
}
