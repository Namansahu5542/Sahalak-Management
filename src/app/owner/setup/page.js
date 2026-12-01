import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth/auth";
import { connection } from "next/server";
import { getCategories, getMarkets } from "@/app/lib/markets";
import { getOwnerShopForEdit } from "@/app/lib/shops/owner-shop";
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
          <Link href="/dashboard/Home" className="rounded-full px-3 py-2 text-xs font-semibold text-white/80 no-underline transition hover:bg-white/10 hover:text-white sm:px-4 sm:text-sm">Dashboard</Link>
          <Link href="/dashboard/Home#settings" aria-label="Settings" className="grid size-9 place-items-center rounded-full border border-white/30 text-white no-underline transition hover:bg-white/10" title="Settings">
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

async function OwnerSetupContent() {
  await connection();
  const session = await auth();
  if (!session?.user) redirect("/choose-role/login?callbackUrl=%2Fowner%2Fsetup");
  const [markets, categories, initialShop] = await Promise.all([
    getMarkets({ includeDraft: true }),
    getCategories(),
    getOwnerShopForEdit(session.user.id),
  ]);

  return (
    <div className="mx-auto grid min-h-[calc(100svh-120px)] w-full max-w-7xl place-items-center">
      <section aria-label="Business setup" className="w-full overflow-hidden rounded-[26px] border border-transparent bg-transparent shadow-none backdrop-blur-none">
        {/* <aside className="flex flex-col justify-between gap-2 p-6 text-white sm:p-9 lg:p-10">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-white/85"><i className="size-1.5 rounded-full bg-[#CC5500] shadow-[0_0_12px_#CC5500]" />For market owners</span>
            <h1 className="mb-4 mt-4 max-w-[11ch] text-[2.618rem] font-extrabold leading-[.98] tracking-[-.065em] sm:text-6xl">Put your shop <span className="text-[#ff9b59]">on the map.</span></h1>
            <p className="mb-0 max-w-[42ch] text-sm leading-7 text-white/85 sm:text-base">Bring your shop online, reach nearby customers, and find trusted people for the shifts you need covered. Set up once; keep your market moving.</p>
          </div>
          <div className="relative mx-auto h-36 w-full max-w-2xl rounded-2xl border border-[#F8F4E7]/20 bg-[#F8F4E7]/[.06] px-2 backdrop-blur-lg sm:h-40">
            <SignupRouteAnimation />
            <span className="absolute bottom-3 left-4 text-[10px] text-white/75">A worker nearby</span>
            <span className="absolute bottom-3 right-4 text-[10px] text-white/75">Your location</span>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#F8F4E7]/20 bg-[#F8F4E7]/10 p-4 backdrop-blur-lg">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#CC5500]/30 text-[#ffad70]" aria-hidden="true">✦</span>
            <p className="mb-0 text-xs leading-relaxed text-white/80"><strong className="text-white">Local shops. Reliable people.</strong><br />One simple place to bring them together.</p>
          </div>
        </aside> */}
        <div>
          <OwnerSetupForm markets={markets} categories={categories} initialShop={initialShop} />
        </div>
      </section>
    </div>
  );
}

