import Link from "next/link";
import BrandMark from "./BrandMark";
import { connection } from "next/server";
import { auth } from "../lib/auth/auth";
export default async function Header() {
    await connection();
    const session = await auth();
    const dashboardHref = session?.user?.role === "admin"
        ? "/admin/shops"
        : session?.user?.role === "owner" ? "/owner/dashboard" : "/dashboard/Home";

    return (

        <header className="topbar">
            <Link className="brand" href="/" aria-label="Sahalak home">
                <BrandMark className="h-10 w-12" />Sahalak
            </Link>
            <nav className="nav" aria-label="Main navigation">
                <Link href="/how-it-works">How it works</Link>
                <Link href="/for-business">For businesses</Link>
                <Link href="/for-workers">For workers</Link>
            </nav>

            {
                !session?.user ? (
                    <div className="auth">
                        <Link className="login" href="/choose-role/login">
                            Log in
                        </Link>
                        <Link className="signup" href="/choose-role/signup">
                            Sign up
                        </Link>
                    </div>
                ) : (
                    <div className="dashboard text-sm text-gray-300 font-bold">
                        <Link className="redirect" href={dashboardHref}>
                            Go to dashboard
                        </Link>
                    </div>
                )
            }

            <details className="mobile-menu">
                <summary aria-label="Open menu">☰</summary>
                <nav aria-label="Mobile navigation">
                    <Link href="/how-it-works">How it works</Link>
                    <Link href="/for-business">For businesses</Link>
                    <Link href="/for-workers">For workers</Link>
                </nav>
            </details>
        </header>
    );
}
