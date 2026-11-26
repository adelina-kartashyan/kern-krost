import type { ReactNode } from "react";
import { cx } from "@/lib/format";
import styles from "./ui.module.css";

type Props = {
  title: string;
  subtitle?: string;
  id?: string;
  as?: "h1" | "h2";
  /** Optional action under the subtitle. */
  children?: ReactNode;
};

/** Centered title + subtitle used at the top of most sections. */
export function SectionHeader({ title, subtitle, id, as: Tag = "h2", children }: Props) {
  return (
    <header className={styles.sectionHeader}>
      <Tag id={id} className={cx(styles.sectionTitle, "t-heading-h5")}>
        {title}
      </Tag>
      {subtitle && <p className={cx(styles.sectionSubtitle, "t-body-xmd")}>{subtitle}</p>}
      {children}
    </header>
  );
}

/** Pill dots under carousels (Figma "Dot carousel"). */
export function DotCarousel({
  count,
  active,
  onSelect,
  label,
}: {
  count: number;
  active: number;
  onSelect: (index: number) => void;
  label: string;
}) {
  return (
    <div className={styles.dots} role="tablist" aria-label={label}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          role="tab"
          className={styles.dot}
          aria-current={i === active}
          aria-selected={i === active}
          aria-label={`Slide ${i + 1} of ${count}`}
          onClick={() => onSelect(i)}
        />
      ))}
    </div>
  );
}
