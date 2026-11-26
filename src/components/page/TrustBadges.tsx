import { Fragment, type ReactNode } from "react";
import { cx } from "@/lib/format";
import styles from "./page.module.css";

export type TrustItem = { icon: ReactNode; title: string; text: string };

/** Row of icon + title + text, split by vertical dividers (Figma "Footer Trust Badges Section"). */
export function TrustBadges({ items }: { items: TrustItem[] }) {
  return (
    <ul className={styles.trust}>
      {items.map((item, i) => (
        <Fragment key={item.title}>
          {i > 0 && <li className={styles.trustDivider} aria-hidden="true" />}
          <li className={styles.trustItem}>
            <span className={styles.iconTile}>{item.icon}</span>
            <h3 className={cx(styles.trustTitle, "t-heading-h8")}>{item.title}</h3>
            <p className={cx(styles.trustText, "t-body-md")}>{item.text}</p>
          </li>
        </Fragment>
      ))}
    </ul>
  );
}
