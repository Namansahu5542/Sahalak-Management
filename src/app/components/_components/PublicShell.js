import Link from "next/link";
import BrandMark from "../BrandMark";
import styles from "./PublicShell.module.css";

const routes = [
  { href: "/for-business", label: "For business" },
  { href: "/about-sahalak", label: "About Sahalak" },
  { href: "/for-workers", label: "For workers" },
  { href: "/contact", label: "Contact" },
  { href: "/how-it-works", label: "How it works" },
];

function Illustration({ art }) {
  const common = {
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  };

  return (
    <svg
      className={styles.illustration}
      viewBox="0 0 360 260"
      aria-hidden="true"
      focusable="false"
    >
      <circle className={styles.artHalo} cx="180" cy="130" r="105" fill="#24477f" opacity=".25" />
      <circle className={styles.artRing} cx="180" cy="130" r="83" fill="none" stroke="#72a9ff" opacity=".22" />
      <path d="M43 218h274" stroke="#d0c4c5" opacity=".3" />
      {art === "business" && (
        <g className={styles.businessScene} {...common} strokeWidth="3">
          <path d="M95 114h170v100H95z" fill="#342a29" stroke="#d0c4c5" />
          <path d="M85 114l20-45h150l20 45" fill="#24477f" stroke="#72a9ff" />
          <path d="M86 114c0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 28 18 28 0 0 18 22 18 22 0" stroke="#d4ff19" />
          <path d="M112 143h62v46h-62zM200 140h45v74h-45z" stroke="#d0c4c5" />
          <path d="M220 168h1" stroke="#d4ff19" strokeWidth="6" />
          <path d="M125 157h36M125 170h25" stroke="#72a9ff" />
        </g>
      )}
      {art === "about" && (
        <g className={styles.aboutScene} {...common} strokeWidth="3">
          <circle cx="180" cy="130" r="48" fill="#342a29" stroke="#d0c4c5" />
          <path d="M158 133c12-24 32-24 44 0-12 24-32 24-44 0z" stroke="#d4ff19" />
          <circle cx="180" cy="133" r="5" fill="#72a9ff" stroke="none" />
          <circle cx="93" cy="91" r="15" fill="#24477f" stroke="#72a9ff" />
          <circle cx="267" cy="91" r="15" fill="#24477f" stroke="#72a9ff" />
          <circle cx="180" cy="218" r="15" fill="#24477f" stroke="#72a9ff" />
          <path d="M106 100l34 20M254 100l-34 20M180 178v25" stroke="#d0c4c5" />
          <path d="M79 63l8-8M273 56l8 8M75 177h17M268 177h17" stroke="#d4ff19" />
        </g>
      )}
      {art === "workers" && (
        <g className={styles.workerScene} {...common} strokeWidth="3">
          <rect x="86" y="87" width="188" height="126" rx="18" fill="#342a29" stroke="#d0c4c5" />
          <path d="M145 87V73c0-9 7-16 16-16h38c9 0 16 7 16 16v14" stroke="#72a9ff" />
          <path d="M86 136h188M164 136v14h32v-14" stroke="#d4ff19" />
          <circle cx="180" cy="177" r="17" fill="#24477f" stroke="#72a9ff" />
          <path d="m172 177 6 6 11-12" stroke="#d4ff19" />
          <path d="M105 106h22M233 106h22" stroke="#d0c4c5" opacity=".6" />
        </g>
      )}
      {art === "contact" && (
        <g className={styles.contactScene} {...common} strokeWidth="3">
          <path d="M80 82h164a18 18 0 0 1 18 18v76a18 18 0 0 1-18 18h-71l-35 25v-25H80a18 18 0 0 1-18-18v-76a18 18 0 0 1 18-18z" fill="#342a29" stroke="#d0c4c5" />
          <path d="M97 115h113M97 140h81M97 165h56" stroke="#72a9ff" />
          <circle cx="251" cy="69" r="29" fill="#24477f" stroke="#72a9ff" />
          <path d="M239 69h24M251 57v24" stroke="#d4ff19" />
        </g>
      )}
      {art === "how" && (
        <g className={styles.journeyScene} {...common} strokeWidth="3">
          <path d="M85 172c36-70 63-82 95-42s55 34 95-48" stroke="#72a9ff" strokeDasharray="7 9" />
          <circle cx="85" cy="172" r="23" fill="#342a29" stroke="#d4ff19" />
          <circle cx="180" cy="130" r="23" fill="#342a29" stroke="#d4ff19" />
          <circle cx="275" cy="82" r="23" fill="#342a29" stroke="#d4ff19" />
          <path d="M79 172h12M180 124v12M174 130h12M269 82l4 4 8-9" stroke="#f3eff0" />
          <path d="M61 205h48M156 163h48M251 115h48" stroke="#d0c4c5" opacity=".5" />
        </g>
      )}
    </svg>
  );
}

function Navigation({ label, currentPage }) {
  const currentRoutes = {
    business: "/for-business",
    about: "/about-sahalak",
    workers: "/for-workers",
    contact: "/contact",
    how: "/how-it-works",
  };

  return (
    <nav className={styles.nav} aria-label={label}>
      {routes.map((route) => (
        <Link
          key={route.href}
          href={route.href}
          aria-current={currentRoutes[currentPage] === route.href ? "page" : undefined}
        >
          {route.label}
        </Link>
      ))}
    </nav>
  );
}

export default function PublicPage({ eyebrow, title, description, art, children }) {
  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main-content">Skip to content</a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link className={styles.brand} href="/about-sahalak">
            <BrandMark className={styles.brandLogo} />
            <span>Sahalak</span>
          </Link>
          <Navigation label="Public pages" currentPage={art} />
        </div>
      </header>

      <main className={styles.main} id="main-content">
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
            <h1>{title}</h1>
            {description && <div className={styles.heroDescription}>{description}</div>}
          </div>
          <div className={styles.art}><Illustration art={art} /></div>
        </section>
        <div className={styles.content}>{children}</div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div>
            <strong>Sahalak</strong>
            <p>Local markets, made easier.</p>
          </div>
          <Navigation label="Footer navigation" currentPage={art} />
        </div>
      </footer>
    </div>
  );
}

export function ContentSection({ eyebrow, title, children, id }) {
  return (
    <section className={styles.section} id={id}>
      {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
      {title && <h2>{title}</h2>}
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

export function CardGrid({ children }) {
  return <div className={styles.cardGrid}>{children}</div>;
}

export function InfoCard({ title, children }) {
  return (
    <article className={styles.card}>
      {title && <h3>{title}</h3>}
      <div className={styles.cardBody}>{children}</div>
    </article>
  );
}

export function ActionLink({ href, children, secondary }) {
  return (
    <Link className={`${styles.action} ${secondary ? styles.secondary : ""}`} href={href}>
      {children}<span aria-hidden="true">→</span>
    </Link>
  );
}

export function StepList({ items }) {
  return (
    <ol className={styles.steps}>
      {items.map((item, index) => (
        <li key={`${index}-${item.title}`}>
          <span className={styles.stepNumber} aria-hidden="true">
            {String(index + 1).padStart(2, "0")}
          </span>
          <div>
            <h3>{item.title}</h3>
            <div className={styles.stepDescription}>{item.description}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
