import Link from "next/link";
import styles from "./not-found.module.css";

export const metadata = {
  title: "Page not found | Sahalak",
  description: "The page you are looking for could not be found.",
};

export default function NotFound() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="Sahalak home">
          <span className={styles.mark} aria-hidden="true">s</span>
          <span>Sahalak</span>
        </Link>
        <span className={styles.status}><i aria-hidden="true" /> Sahalak / Page not found</span>
      </header>

      <section className={styles.content} aria-labelledby="not-found-title">
        <div className={styles.route} aria-hidden="true">
          <span className={styles.node}>01</span>
          <span className={styles.path} />
          <span className={`${styles.node} ${styles.nodeActive}`}>?</span>
        </div>
        <p className={styles.eyebrow}>ERROR 404 <span>·</span> WRONG TURN</p>
        <h1 id="not-found-title">This page<br />is off the map<span>.</span></h1>
        <p className={styles.description}>
          We couldn’t find that address. Head back to Sahalak and find your way from there.
        </p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/">Back to home <span aria-hidden="true">↗</span></Link>
          <Link className={styles.secondary} href="/markets">Explore markets</Link>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>SAHALAK <span className={styles.footerDot}>·</span> LOCAL, CONNECTED</span>
        <span>Looks like this route ends here.</span>
      </footer>
    </main>
  );
}
