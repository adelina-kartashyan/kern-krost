import type { ReactNode } from "react";
import { asset, cx } from "@/lib/format";
import { SectionHeader } from "@/components/ui/SectionHeader";
import styles from "./FeatureColumns.module.css";

export type Feature = {
  title: string;
  text: string;
  image: string;
  alt: string;
};

type Props = {
  id: string;
  title: string;
  subtitle: string;
  features: Feature[];
  /** Image height in px from the design (368 for Our craft, 412 for Pickup). */
  imageHeight: number;
  action?: ReactNode;
};

/** Three image columns with a title + caption — "Our craft" and "Pickup & Visit". */
export function FeatureColumns({ id, title, subtitle, features, imageHeight, action }: Props) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <SectionHeader id={`${id}-title`} title={title} subtitle={subtitle} />
      <div className={styles.content}>
        <ul className={styles.columns}>
          {features.map((f, i) => (
            <li key={f.title} className={styles.column}>
              <div className={styles.imageWrap} style={{ height: imageHeight }}>
                <img src={asset(f.image)} alt={f.alt} className={styles.image} loading="lazy" />
                <span className={cx(styles.step, "t-label-md")} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div className={styles.description}>
                <h3 className={cx(styles.title, "t-heading-h6")}>{f.title}</h3>
                <p className={cx(styles.text, "t-body-md")}>{f.text}</p>
              </div>
            </li>
          ))}
        </ul>
        {action}
      </div>
    </section>
  );
}
