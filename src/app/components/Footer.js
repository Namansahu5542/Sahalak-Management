import Link from "next/link";

export default function Footer() {
    return (
        <footer className="footer" id="signup">
            <div className="footer-inner">
                <div>
                    <div className="eyebrow eyebrow-light"><i /> Your market is waiting</div>
                    <h2>Good work<br />starts nearby.</h2>
                    <p>Bring local businesses and local talent together, one shift at a time.</p>
                    <div className="footer-actions">
                        <Link className="footer-cta" href="/for-business">I need a worker →</Link>
                    <Link className="footer-cta secondary" href="/for-workers">I’m looking for work</Link>
                    </div>
                </div>
                <nav aria-label="Footer navigation"><Link href="/about-sahalak">About Sahalak</Link><Link href="/how-it-works">How it works</Link><Link href="/for-business">For businesses</Link><Link href="/for-workers">For workers</Link><Link href="/contact">Contact</Link>
                </nav>
            </div>
            <div className="footer-bottom"><span>© 2026 Sahalak Management</span><span>Made for the markets we call home.</span></div>
        </footer>
    );
}
