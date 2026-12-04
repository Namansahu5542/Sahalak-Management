import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole, ROLES } from "@/app/lib/auth/require-role";
import { getWorkerApplications } from "@/app/lib/worker/applications";
import WorkerApplicationsList from "./WorkerApplicationsList";

export const metadata = { title: "My applications | Sahalak" };

export default function WorkerApplicationsPage() {
  return <main className="min-h-svh bg-[#06110C] px-4 py-7 font-[Poppins,system-ui,sans-serif] text-[#F5F5F2] sm:px-7 sm:py-9"><div className="mx-auto max-w-4xl"><header className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#101915] p-3 sm:p-4"><Link href="/worker/dashboard" className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-[#F0A19C] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">← Worker dashboard</Link><Link href="/dashboard/Home" className="inline-flex min-h-10 items-center rounded-xl border border-white/15 px-4 text-sm font-semibold text-[#F5F5F2] no-underline hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f0a19c]">Customer view</Link></header><Suspense fallback={<p className="mt-6 text-sm text-[#C3CBC6]" aria-busy="true">Loading your applications…</p>}><ApplicationsContent/></Suspense></div></main>;
}

async function ApplicationsContent() {
  await connection();
  const user = await requireRole(ROLES.USER, { callbackUrl: "/worker/applications" });
  const applications = await getWorkerApplications(user.id);
  return <section><p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[.18em] text-[#C3CBC6]">Worker space</p><h1 className="mb-5 text-3xl font-extrabold tracking-tight">My applications</h1><WorkerApplicationsList initialApplications={applications}/></section>;
}
