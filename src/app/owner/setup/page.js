import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth/auth";
import { connection } from "next/server";
import { getCategories, getMarkets } from "@/app/lib/markets";
import { sql } from "@/app/lib/db";
import { getOwnerShopForEdit, getWorkerBlockStatus, WORKER_ACCOUNT_MESSAGE } from "@/app/lib/shops/owner-shop";
import OwnerSetupForm from "@/app/components/OwnerSetupForm";
import VideoBackground from "@/app/components/VideoBackground";

export const metadata = {
  title: "Set up your shop | Sahalak",
  description: "Add your market business details to Sahalak and connect with nearby workers.",
};

export default function OwnerSetupPage() {
  return (
    <main className="relative isolate min-h-svh overflow-hidden bg-transparent text-white">
      <VideoBackground mp4="/background.mp4" />
      <OwnerSetupHeader />
      <div className="relative z-10 isolate min-h-[calc(100svh-72px)] px-3 py-5 sm:px-6 sm:py-8">
        <Suspense fallback={<OwnerSetupFallback />}>
          <OwnerSetupContent />
        </Suspense>
      </div>
    </main>
  );
}

function OwnerSetupHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/20 bg-transparent text-white">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-5 px-4 sm:px-7 lg:px-10">
        <Link href="/" aria-label="Sahalak home" className="inline-flex shrink-0 items-center gap-2.5 text-xl font-extrabold tracking-[-.06em] text-white no-underline">
          <span className="grid size-9 place-items-center rounded-[12px_12px_12px_4px] bg-[#F000D8] text-white">S</span>
          Sahalak
        </Link>
        <nav aria-label="Main navigation" className="flex items-center gap-1 sm:gap-3">
          <Link href="/" className="rounded-full px-3 py-2 text-xs font-semibold text-white/80 no-underline transition hover:bg-white/10 hover:text-white sm:px-4 sm:text-sm">Home</Link>
          <Link href="/owner/dashboard" className="rounded-full px-3 py-2 text-xs font-semibold text-white/80 no-underline transition hover:bg-white/10 hover:text-white sm:px-4 sm:text-sm">Dashboard</Link>
          <Link href="/owner/dashboard#settings" aria-label="Settings" className="grid size-9 place-items-center rounded-full border border-white/30 text-white no-underline transition hover:bg-white/10" title="Settings">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4.5 fill-none stroke-current stroke-[1.7]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m19.4 13.5 1.1.9-1.4 2.4-1.3-.5a7.7 7.7 0 0 1-1.5.9l-.2 1.4h-2.8l-.3-1.4a7.7 7.7 0 0 1-1.5-.9l-1.3.5-1.4-2.4 1.1-.9a6.5 6.5 0 0 1 0-1.8l-1.1-.9 1.4-2.4 1.3.5a7.7 7.7 0 0 1 1.5-.9l.3-1.4h2.8l.2 1.4a7.7 7.7 0 0 1 1.5.9l1.3-.5 1.4 2.4-1.1.9a6.5 6.5 0 0 1 0 1.8Z" transform="translate(-1.6 -1.2) scale(1.14)" />
            </svg>
            <span className="sr-only">Settings</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

function OwnerSetupFallback() {
  return (
    <div className="mx-auto grid min-h-[70svh] max-w-6xl animate-pulse place-items-center" aria-busy="true">
      <div className="h-96 w-full rounded-3xl border border-[#F8F4E7]/30 bg-[#4E342E]/45 backdrop-blur-xl" />
    </div>
  );
}

function WorkerAccountNotice({ status }) {
  const workerHref = status === "approved" ? "/worker/dashboard" : "/worker/activate";
  return (
    <div className="mx-auto grid min-h-[60svh] w-full max-w-xl place-items-center">
      <section role="alert" aria-labelledby="worker-account-title" className="w-full rounded-3xl border border-white/20 bg-black/40 p-6 text-white backdrop-blur-xl sm:p-8">
        <h1 id="worker-account-title" className="mb-3 text-xl font-bold">You cannot register a shop with this account</h1>
        <p className="mb-5 text-sm leading-relaxed text-white/80">{WORKER_ACCOUNT_MESSAGE}</p>
        <div className="flex flex-wrap gap-3">
          <Link href={workerHref} className="inline-flex min-h-11 items-center rounded-xl bg-white px-5 text-sm font-bold text-black no-underline">Go to worker view</Link>
          <Link href="/dashboard/Home" className="inline-flex min-h-11 items-center rounded-xl border border-white/30 px-5 text-sm font-semibold text-white no-underline">Customer dashboard</Link>
        </div>
      </section>
    </div>
  );
}

async function OwnerSetupContent() {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/choose-role/login?callbackUrl=%2Fowner%2Fsetup");
  const [markets, categories, initialShop, workerStatus] = await Promise.all([
    getMarkets({ includeDraft: true }),
    getCategories(),
    getOwnerShopForEdit(session.user.id),
    getWorkerBlockStatus(sql, session.user.id),
  ]);

  // Owners cannot be workers. Say so before the owner fills in a long form that the server would refuse.
  if (!initialShop && workerStatus) return <WorkerAccountNotice status={workerStatus} />;

  return (
    <div className="mx-auto grid min-h-[calc(100svh-120px)] w-full max-w-7xl place-items-center">
      <section aria-label="Business setup" className="w-full overflow-hidden rounded-[26px] border border-transparent bg-transparent shadow-none backdrop-blur-none">

        <div>
          <OwnerSetupForm markets={markets} categories={categories} initialShop={initialShop} />
        </div>
      </section>
    </div>
  );
}

