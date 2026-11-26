import { cx } from "@/lib/format";
import styles from "./Steam.module.css";

/**
 * Three soft wisps rising over a warm loaf. Pure CSS/SVG, decorative only.
 * Render it only while the bread is genuinely warm (see lib/freshness.ts).
 */
export function Steam({ className }: { className?: string }) {
  return (
    <span className={cx(styles.steam, className)} aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <svg key={i} className={styles.wisp} viewBox="0 0 40 120" width="40" height="120">
          <path
            d="M20 118 C 6 100, 34 86, 20 68 S 6 36, 20 18 S 30 4, 22 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </span>
  );
}
