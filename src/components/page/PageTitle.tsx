import type { ReactNode } from "react";
import { cx } from "@/lib/format";
import styles from "./page.module.css";

type Props = {
  /** Main title. Use `accent` for the coloured word(s) that follow it. */
  title: string;
  accent?: string;
  /** Words after the accent, e.g. "Our craft. [Your] daily loaf." */
  after?: string;
  subtitle?: ReactNode;
  eyebrow?: string;
  align?: "left" | "center";
  size?: "h2" | "h3";
  /** Figma uses two accent browns: quaternary (#a76a2e) and secondary (#835322). */
  accentTone?: "quaternary" | "secondary";
};

/** Big page heading with optional accent word (Figma "Hero – Key Message"). */
export function PageTitle({
  title,
  accent,
  after,
  subtitle,
  eyebrow,
  align = "left",
  size = "h3",
  accentTone = "quaternary",
}: Props) {
  return (
    <header className={cx(styles.title, align === "center" && styles.titleCenter)}>
      {eyebrow && <p className={cx(styles.eyebrow, "t-label-md-bold")}>{eyebrow}</p>}
      <h1 className={cx(styles.titleText, size === "h2" ? "t-heading-h2" : "t-heading-h3")}>
        {title}
        {accent && (
          <>
            {" "}
            <span className={accentTone === "secondary" ? styles.accentSecondary : styles.accent}>{accent}</span>
          </>
        )}
        {after && <> {after}</>}
      </h1>
      {subtitle && <div className={cx(styles.subtitle, "t-body-xmd")}>{subtitle}</div>}
    </header>
  );
}
