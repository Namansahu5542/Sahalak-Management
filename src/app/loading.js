import Image from "next/image";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <main className={styles.screen} role="status" aria-live="polite" aria-label="Loading Sahalak">
      <div className={styles.content}>
        <Image
          className={styles.logo}
          src="/brand/sahalak-logo-v1.svg"
          alt="Sahalak"
          width={320}
          height={256}
          priority
          unoptimized
        />
        <span className={styles.track} aria-hidden="true"><span /></span>
        <p className={styles.label}>Loading</p>
      </div>
    </main>
  );
}
