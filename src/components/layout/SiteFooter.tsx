"use client";

import { useStore } from "@/lib/store";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { pickupNote, SHOP } from "@/data/site";
import { asset, cx } from "@/lib/format";
import { Send } from "@/components/ui/icons";
import styles from "./SiteFooter.module.css";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All bread", href: "/bread" },
      { label: "How pickup works", href: "/pickup" },
      { label: "Wishlist", href: "/wishlist" },
      { label: "Your order", href: "/order" },
      { label: "My bakery", href: "/account" },
      { label: "Bakery view (demo)", href: "/admin" },
    ],
  },
  {
    title: "Bakery",
    links: [
      { label: "Our story", href: "/our-story" },
      { label: "Visit us", href: "/visit" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
    ],
  },
];

/** "Bread baked daily, for everyday life." strip above the footer. */
export function Tagline() {
  return (
    <section className={styles.tagline} aria-label="Our promise">
      <img className={styles.taglineArt} src={asset("/images/warm-bread.png")} alt="" width={134} height={100} />
      <p className="t-body-xlg">Bread baked daily, for everyday life.</p>
    </section>
  );
}

export function SiteFooter() {
  useStore(); // re-render when the bakery edits its details
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "done">("idle");

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    setStatus(valid ? "done" : "error");
    if (valid) setEmail("");
  };

  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <Link href="/" className={styles.logo} aria-label="Kern & Krost — home">
          <img src={asset("/icons/logo-footer.svg")} alt="Kern & Krost" width={472} height={134} />
        </Link>

        <div className={styles.columns}>
          {COLUMNS.map((col) => (
            <div key={col.title} className={styles.column}>
              <h2 className={cx(styles.title, "t-heading-h6")}>{col.title}</h2>
              <ul className={styles.list}>
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className={cx(styles.link, "t-body-sm")}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className={styles.column}>
            <h2 className={cx(styles.title, "t-heading-h6")}>Find us</h2>
            <ul className={styles.list}>
              <li className="t-body-sm">
                <address className={styles.address}>
                  {SHOP.street}
                  <br />
                  {SHOP.city}
                </address>
              </li>
              <li className="t-body-sm">
                {SHOP.hours.map((h) => (
                  <span key={h.days} className={styles.hoursRow}>
                    <span>{h.days}</span>
                    <span>
                      {h.time}
                      {pickupNote(h) && <span className={styles.pickupNote}>{pickupNote(h)}</span>}
                    </span>
                  </span>
                ))}
              </li>
              <li className={styles.socials}>
                <a href={SHOP.social.instagram} target="_blank" rel="noreferrer" className={cx(styles.link, "t-body-sm")}>
                  Instagram
                </a>
                <a href={SHOP.social.facebook} target="_blank" rel="noreferrer" className={cx(styles.link, "t-body-sm")}>
                  Facebook
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <form className={styles.subscribe} onSubmit={onSubmit} noValidate>
        <label htmlFor="footer-email" className="sr-only">
          Email address
        </label>
        <input
          id="footer-email"
          type="email"
          className={cx(styles.input, "t-body-xsm", status === "error" && styles.inputError)}
          placeholder="Enter your email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          aria-invalid={status === "error"}
          aria-describedby="footer-email-msg"
        />
        <button type="submit" className={cx("pressable", styles.subscribeBtn, "t-label-xmd")}>
          Subscribe <Send size={24} />
        </button>
        <p id="footer-email-msg" className={cx(styles.formMsg, "t-label-md")} role="status">
          {status === "error" && "Please enter a valid email address."}
          {status === "done" && "Thanks! Fresh news every Friday."}
        </p>
      </form>

      <hr className={styles.divider} />
      <p className={cx(styles.legal, "t-body-sm")}>© 2026 Kern &amp; Krost. All rights reserved.</p>
    </footer>
  );
}
