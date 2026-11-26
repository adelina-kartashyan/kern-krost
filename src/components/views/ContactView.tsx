"use client";

import { useStore } from "@/lib/store";
import { useState, type FormEvent } from "react";
import { SHOP } from "@/data/site";
import { asset, cx } from "@/lib/format";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { ArrowRight, Clock, Location, Mail, Phone, Tick } from "@/components/ui/icons";
import styles from "./ContactView.module.css";

type Errors = Partial<Record<"name" | "email" | "message", string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactView() {
  useStore(); // re-render when the bakery edits its details
  const [values, setValues] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState<string | null>(null);

  const set = (key: keyof typeof values) => (v: string) => {
    setValues((s) => ({ ...s, [key]: v }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: Errors = {};
    if (!values.name.trim()) next.name = "Please tell us your name.";
    if (!EMAIL.test(values.email.trim())) next.email = "Enter an email like name@example.com.";
    if (values.message.trim().length < 10) next.message = "Write a few words so we know how to help.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setSent(values.name.trim().split(" ")[0]);
    setValues({ name: "", email: "", message: "" });
  };

  return (
    <div className={page.page}>
      <PageTitle title="Contact" subtitle="Order online, pick up fresh & fast." />

      <section className={styles.layout}>
        <aside className={styles.info}>
          <ul className={styles.list}>
            <InfoRow icon={<Phone size={24} />} title="Call us">
              <a href={SHOP.phoneHref}>{SHOP.phone}</a>
            </InfoRow>
            <InfoRow icon={<Mail size={24} />} title="Email">
              <a href={`mailto:${SHOP.email}`}>{SHOP.email}</a>
            </InfoRow>
            <InfoRow icon={<Location size={24} />} title="Visit us">
              <a href={SHOP.mapsUrl} target="_blank" rel="noreferrer">
                {SHOP.address}
              </a>
            </InfoRow>
            <InfoRow icon={<Clock size={24} />} title="Opening Hours" top>
              {SHOP.hours.map((h) => (
                <span key={h.days} className={styles.line}>
                  {h.days}: {h.time}
                </span>
              ))}
            </InfoRow>
          </ul>
        </aside>

        <div className={styles.formCard}>
          {sent ? (
            <div className={styles.success} role="status">
              <span className={styles.successIcon}>
                <Tick size={32} />
              </span>
              <h2 className="t-heading-h5">Thanks, {sent}!</h2>
              <p className="t-body-md">Your message is with our bakers. We reply within one working day.</p>
              <Button variant="secondary" onClick={() => setSent(null)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form className={styles.form} onSubmit={onSubmit} noValidate>
              <TextField
                id="contact-name"
                label="Full Name"
                placeholder="e.g. Clara Smith"
                autoComplete="name"
                value={values.name}
                onChange={(e) => set("name")(e.target.value)}
                error={errors.name}
              />
              <TextField
                id="contact-email"
                label="Email"
                type="email"
                placeholder="e.g. name@gmail.com"
                autoComplete="email"
                value={values.email}
                onChange={(e) => set("email")(e.target.value)}
                error={errors.email}
              />
              <TextArea
                id="contact-message"
                label="Your Message"
                placeholder="Tell us about your catering request, custom orders or feedback..."
                value={values.message}
                onChange={(e) => set("message")(e.target.value)}
                error={errors.message}
              />
              <Button type="submit" variant="primary" fullWidth iconRight={<ArrowRight size={24} />}>
                Submit
              </Button>
            </form>
          )}
        </div>
      </section>

      <div className={styles.social}>
        <span className="t-body-sm">Follow us</span>
        <a href={SHOP.social.youtube} target="_blank" rel="noreferrer" aria-label="YouTube">
          <img src={asset("/icons/social-youtube.svg")} alt="" width={32} height={32} />
        </a>
        <a href={SHOP.social.pinterest} target="_blank" rel="noreferrer" aria-label="Pinterest">
          <img src={asset("/icons/social-pinterest.svg")} alt="" width={32} height={32} />
        </a>
        <a href={SHOP.social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
          <img src={asset("/icons/social-facebook.svg")} alt="" width={32} height={32} />
        </a>
      </div>
    </div>
  );
}

function InfoRow({
  icon,
  title,
  children,
  top = false,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  top?: boolean;
}) {
  return (
    <li className={cx(styles.row, top && styles.rowTop)}>
      <span className={styles.iconTile}>{icon}</span>
      <div className={styles.rowText}>
        <span className="t-heading-h8">{title}</span>
        <span className={cx(styles.small, "t-body-xxsm")}>{children}</span>
      </div>
    </li>
  );
}
