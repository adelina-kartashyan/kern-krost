"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ROLE_LABEL, STAFF, type Staff } from "@/data/staff";
import { asset, cx } from "@/lib/format";
import { haptic } from "@/lib/sound";
import { ArrowLeft } from "@/components/ui/icons";
import shared from "./admin.module.css";
import own from "./PinSignIn.module.css";

/** Shared bakery-view styles plus this screen’s own. */
const styles = { ...shared, ...own };

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

/**
 * Shared counter tablet: tap your name, type your 4-digit PIN.
 * (A real system would check the PIN on the server and lock after a few tries.)
 */
export function PinSignIn({ onSignIn }: { onSignIn: (s: Staff) => void }) {
  const [who, setWho] = useState<Staff>(STAFF[0]);
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);

  const press = (k: string) => {
    if (k === "⌫") return setPin((p) => p.slice(0, -1));
    if (!k || pin.length >= 4) return;
    setWrong(false);
    setPin((p) => p + k);
  };

  useEffect(() => {
    if (pin.length < 4) return;
    if (pin === who.pin) {
      haptic(12);
      onSignIn(who);
      return;
    }
    setWrong(true);
    haptic([30, 40, 30]);
    const t = setTimeout(() => setPin(""), 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, who]);

  // Physical keyboard too
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === "Backspace") press("⌫");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <div className={styles.signPage}>
      <div className={styles.signCard}>
        <div className={styles.signBrand}>
          <span className={styles.signMark}>
            <img src={asset("/icons/logo-mark.svg")} alt="" width={44} height={44} />
          </span>
          <div>
            <h1 className="t-heading-h7">Bakery view</h1>
            <p className={cx(styles.muted, "t-body-xsm")}>Orders, stock and the bake list for the team.</p>
          </div>
        </div>

        <fieldset className={styles.who}>
          <legend className="t-label-md-bold">Who&apos;s on shift?</legend>
          <div className={styles.whoGrid}>
            {STAFF.map((s) => (
              <button
                key={s.id}
                type="button"
                className={styles.whoBtn}
                aria-pressed={who.id === s.id}
                onClick={() => {
                  setWho(s);
                  setPin("");
                  setWrong(false);
                }}
              >
                <span className={styles.avatarLg} aria-hidden="true">
                  {s.name[0]}
                </span>
                <span className="t-label-md-bold">{s.name}</span>
                <span className={cx(styles.muted, "t-label-sm")}>{ROLE_LABEL[s.role]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className={styles.pinArea}>
          <p className="t-label-md-bold" id="pin-label">
            {who.name}, enter your PIN
          </p>
          <div className={cx(styles.dots, wrong && styles.shake)} aria-live="polite" aria-labelledby="pin-label">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={cx(styles.dot, i < pin.length && styles.dotOn)} />
            ))}
            <span className="sr-only">{wrong ? "Wrong PIN, try again" : `${pin.length} of 4 digits`}</span>
          </div>
          <p className={cx(styles.pinError, "t-label-sm")} aria-hidden={!wrong}>
            {wrong ? "That's not it. Try again." : " "}
          </p>
          <div className={styles.keypad}>
            {KEYS.map((k, i) =>
              k ? (
                <button
                  key={i}
                  type="button"
                  className={cx(styles.key, k === "⌫" && styles.keyBack, "t-heading-h8")}
                  aria-label={k === "⌫" ? "Delete digit" : k}
                  onClick={() => press(k)}
                >
                  {k}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>
        </div>

        <div className={styles.demoPins}>
          <p className="t-label-sm">
            <strong>Demo PINs</strong> · {STAFF.map((s) => `${s.name} ${s.pin}`).join(" · ")}
          </p>
          <p className={cx(styles.muted, "t-label-sm")}>Owners see everything. Counter staff see orders and stock.</p>
        </div>
      </div>
      <Link href="/" className={cx(styles.backLink, "t-label-md")}>
        <ArrowLeft size={18} /> Back to the shop
      </Link>
    </div>
  );
}
