import type { Metadata } from "next";
import { cx } from "@/lib/format";
import { SiteFaq } from "@/components/page/SiteFaq";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { Button } from "@/components/ui/Button";
import styles from "./faq.module.css";

export const metadata: Metadata = { title: "FAQ" };

export default function FaqPage() {
  return (
    <div className={cx(page.page, page.pageNarrow)}>
      <section className={styles.top}>
        <PageTitle eyebrow="Have a question?" title="FAQ" size="h3" subtitle="Everything you need to know." />
        <SiteFaq panel defaultOpen={0} />
      </section>

      <section className={cx(page.mildPanel, styles.cta)}>
        <h2 className={cx(styles.ctaTitle, "t-heading-h3")}>Still have a question?</h2>
        <p className={cx(styles.ctaText, "t-body-xmd")}>We&apos;re here to help.</p>
        <Button variant="primary" href="/contact" width={177}>
          Contact us
        </Button>
      </section>
    </div>
  );
}
