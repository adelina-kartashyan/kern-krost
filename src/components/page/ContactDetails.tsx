"use client";

import { pickupNote, SHOP } from "@/data/site";
import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { Clock, Location, Mail, Navigation, Phone } from "@/components/ui/icons";
import styles from "./page.module.css";

type Props = {
  title: string;
  eyebrow?: string;
  headingLevel?: "h1" | "h2";
};

/** Address, phone, email, hours + Get directions / Call (Pickup and Our Location pages). */
export function ContactDetails({ title, eyebrow, headingLevel = "h2" }: Props) {
  useStore(); // re-render when the bakery edits its details
  const Heading = headingLevel;
  return (
    <div className={styles.contact}>
      <div className={styles.contactHead}>
        {eyebrow && (
          <p className={cx(styles.dotLabel, "t-label-md")}>
            <span className={styles.dot} aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <Heading className={cx(styles.contactTitle, "t-heading-h6")}>{title}</Heading>
      </div>

      <ul className={styles.contactList}>
        <li className={styles.contactRow}>
          <Location size={24} className={styles.contactIcon} />
          <span className="t-body-md">{SHOP.address}</span>
        </li>
        <li className={styles.contactRow}>
          <Phone size={24} className={styles.contactIcon} />
          <a href={SHOP.phoneHref} className={cx(styles.contactLink, "t-body-md")}>
            {SHOP.phone}
          </a>
        </li>
        <li className={styles.contactRow}>
          <Mail size={24} className={styles.contactIcon} />
          <a href={`mailto:${SHOP.email}`} className={cx(styles.contactLink, "t-body-md")}>
            {SHOP.email}
          </a>
        </li>
        <li className={cx(styles.contactRow, styles.contactRowTop)}>
          <Clock size={24} className={styles.contactIcon} />
          <div className={styles.hours}>
            <span className="t-heading-h8">Opening Hours</span>
            <span className="t-body-md">
              {SHOP.hours.map((h) => (
                <span key={h.days} className={styles.hoursLine}>
                  <span>{h.long}</span>
                  <span>
                    {h.time}
                    {pickupNote(h) && <span className={styles.pickupNote}>{pickupNote(h)}</span>}
                  </span>
                </span>
              ))}
            </span>
          </div>
        </li>
      </ul>

      <div className={styles.contactActions}>
        <Button variant="secondary" href={SHOP.mapsUrl} external fullWidth iconLeft={<Navigation size={24} />}>
          Get directions
        </Button>
        <a href={SHOP.phoneHref} className={cx("pressable", styles.outlineBtn, "t-label-xmd")}>
          <Phone size={24} />
          Call
        </a>
      </div>
    </div>
  );
}
