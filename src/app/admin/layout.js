import AdminNavigation from "./AdminNavigation";

// Static shell only. Every admin PAGE checks the role itself (requireRole), so this holds nothing private.
export default function AdminLayout({ children }) {
  return (
    <div className="min-h-svh text-[#F5F5F2]" style={{ backgroundImage: "linear-gradient(135deg, rgba(6,17,12,.45) 8%, transparent 55%), linear-gradient(120deg, #06110C 0%, #171717 49%, #611715 77%, #06110C 100%)", backgroundAttachment: "fixed" }}>
      <div className="mx-auto min-h-svh max-w-[1800px] lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
        <AdminNavigation />
        <div className="min-w-0">
          <main className="mx-auto min-h-[calc(100svh-102px)] w-full max-w-6xl px-4 py-7 sm:px-7 sm:py-9 lg:min-h-svh lg:px-9 lg:py-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
