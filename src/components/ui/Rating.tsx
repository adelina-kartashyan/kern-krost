import { Star } from "./icons";
import styles from "./ui.module.css";

/** Five stars with partial fill, e.g. 4.5 → four full + one half. */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className={styles.stars} role="img" aria-label={`Rated ${value} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i));
        return (
          <span key={i} className={styles.star} style={{ width: size, height: size }}>
            <Star size={size} />
            <span className={styles.starFill} style={{ width: `${fill * 100}%` }}>
              <Star size={size} />
            </span>
          </span>
        );
      })}
    </span>
  );
}
