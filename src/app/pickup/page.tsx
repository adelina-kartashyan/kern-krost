import type { Metadata } from "next";
import Link from "next/link";
import { SHOP } from "@/data/site";
import { asset, cx } from "@/lib/format";
import { SiteFaq } from "@/components/page/SiteFaq";
import { TrustBadges } from "@/components/page/TrustBadges";
import page from "@/components/page/page.module.css";
import { PickupPlanner } from "@/components/pickup/PickupPlanner";
import { Button } from "@/components/ui/Button";
import { Cart, Clock, CreditCard, FreshBread, Location, ShoppingBag } from "@/components/ui/icons";
import styles from "./pickup.module.css";

export const metadata: Metadata = { title: "How pickup works" };

export default function PickupPage() {
  return (
    <div className={page.page}>
      <section className={styles.hero}>
        <div className={styles.heroCopy}>
          <h1 className={cx(styles.heroTitle, "t-heading-page-title")}>
            Fresh bread, <span className={styles.accent}>ready</span> when you are.
          </h1>
          <p className={cx(styles.heroText, "t-body-xmd")}>
            Reserve today&apos;s bread online, choose a 30-minute pickup slot, and collect it warm from our shop in
            Munich. No queue, no sold-out surprises.
          </p>
          <Button variant="primary" href="/bread" iconLeft={
              <>
                {/* Figma: cart on desktop and tablet, bag on phone */}
                <Cart size={24} className={styles.iconWide} />
                <ShoppingBag size={24} className={styles.iconPhone} />
              </>
            }
          >
            Start your order
          </Button>
        </div>
        <img
          src={asset("/images/pickup-hero-bag3.webp")}
          alt="Two warm loaves in a Kern & Krost paper bag, ready for pickup"
          className={styles.heroImage}
          width={699}
          height={520}
        />
      </section>

      <section className={styles.how} aria-labelledby="how-title">
        <h2 id="how-title" className={cx(page.sectionTitle, "t-heading-h5")}>
          How pickup works
        </h2>
        <TrustBadges
          items={[
            { icon: <Cart size={22} />, title: "1. Choose your bread", text: "See what's left from today's bake." },
            { icon: <Clock size={22} />, title: "2. Pick a slot", text: "Any 30 minutes, up to 3 days ahead." },
            { icon: <CreditCard size={22} />, title: "3. Pay your way", text: "Online now, or at the counter." },
            { icon: <FreshBread size={22} />, title: "4. Collect it warm", text: "Your name is on the bag by the door." },
          ]}
        />
      </section>

      <section className={styles.slots} aria-labelledby="slots-title">
        <h2 id="slots-title" className={cx(page.sectionTitleLeft, "t-heading-h5")}>
          Choose your pickup time
        </h2>
        <PickupPlanner />
      </section>

      <section className={styles.where}>
        <Location size={24} className={styles.whereIcon} />
        <p className="t-body-md">
          <strong>Collect from {SHOP.name}</strong>, {SHOP.street}, Munich · Open every day
        </p>
        <Link href="/visit" className={cx(styles.whereLink, "t-label-xmd")}>
          Map &amp; opening hours
        </Link>
      </section>

      <section className={styles.faq} aria-labelledby="faq-title">
        <h2 id="faq-title" className={cx(page.sectionTitleLeft, "t-heading-h5")}>
          Frequently asked questions
        </h2>
        <SiteFaq panel />
      </section>
    </div>
  );
}
