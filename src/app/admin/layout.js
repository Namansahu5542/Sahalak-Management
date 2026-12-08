import AdminNavigation from "./AdminNavigation";

// Static shell only. Every admin PAGE checks the role itself (requireRole), so this holds nothing private.
export default function AdminLayout({ children }) {
  return (
    <div className="min-h-svh bg-[#101113] text-[#f2f0ec]">
      <div className="mx-auto min-h-svh max-w-[1800px] lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
        <AdminNavigation />
        <div className="min-w-0">
          <main className="mx-auto min-h-[calc(100svh-102px)] w-full max-w-6xl px-4 py-7 sm:px-7 sm:py-8 lg:min-h-svh lg:px-9 lg:py-9">{children}</main>
        </div>
      </div>
    </div>
  );
}
