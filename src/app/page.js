import { Suspense } from "react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import MarketJourney from "./components/MarketJourney";
import Footer from "./components/Footer";
import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<div className="topbar" aria-hidden="true" />}>
        <Header />
      </Suspense>
      <main id="top">
        <Hero />
        <section className="intro" id="businesses">
          <div className="eyebrow"><i /> A better way to work local <i /></div>
          <h2>Good people make<br />great markets.</h2>
          <p>Find nearby workers when business gets busy, or find flexible work close to home. Sahalak helps both sides connect.</p>
          <div className="audiences">
            <Link className="audience" href="/for-business"><span>For businesses</span><strong>Bring in the help you need.</strong><b>Post a shift or longer role <i>→</i></b></Link>
            <Link className="audience" id="workers" href="/for-workers"><span>For workers</span><strong>Find work that fits your life.</strong><b>Explore nearby opportunities <i>→</i></b></Link>
          </div>
        </section>
        <MarketJourney />
      </main>
      <Footer />
    </>
  );
}
