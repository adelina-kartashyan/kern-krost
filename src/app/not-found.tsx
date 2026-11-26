import { cx } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { NewBreadFallback } from "@/components/page/NewBreadFallback";
import styles from "./not-found.module.css";

export default function NotFound() {
  return (
    <NewBreadFallback>
    <section className={styles.wrap}>
      <p className={styles.code} aria-hidden="true">
        404
      </p>
      <h1 className={cx(styles.title, "t-heading-h3")}>No page found…</h1>
      <p className={cx(styles.text, "t-body-xlg")}>The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className={styles.actions}>
        <Button variant="primary" href="/" width={177}>
          Back home
        </Button>
        <Button variant="secondary" href="/bread" width={177}>
          Browse shop
        </Button>
      </div>
    </section>
    </NewBreadFallback>
  );
}
