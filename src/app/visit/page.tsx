import type { Metadata } from "next";
import { SHOP } from "@/data/site";
import { cx } from "@/lib/format";
import { ContactDetails } from "@/components/page/ContactDetails";
import { MapCard } from "@/components/page/MapCard";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import styles from "./visit.module.css";

export const metadata: Metadata = { title: "Visit us" };

/** Merges the former "Visit us" and "Our location" pages: one place for address, hours and map. */
export default function VisitPage() {
  return (
    <div className={page.page}>
      <PageTitle
        title="Visit"
        accent="us"
        accentTone="secondary"
        subtitle="There is nothing quite like the smell of a sourdough bakery early in the morning. Come by, talk with our bakers, and collect your order warm."
      />

      <section className={styles.split} aria-label="Address and map">
        <ContactDetails title="Find us here" />
        <MapCard src="/images/map-visit.webp" width={758} height={482} pin={{ x: 49, y: 52 }} />
      </section>

      <section className={styles.getting} aria-labelledby="getting-title">
        <h2 id="getting-title" className={cx(page.sectionTitleLeft, "t-heading-h6")}>
          Getting here
        </h2>
        <ul className={styles.ways}>
          {SHOP.gettingThere.map((w) => (
            <li key={w.title} className={styles.way}>
              <h3 className={cx(styles.wayTitle, "t-heading-h8")}>{w.title}</h3>
              <p className={cx(styles.wayText, "t-body-md")}>{w.text}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
