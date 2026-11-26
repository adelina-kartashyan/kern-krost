"use client";

import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";
import { formatPickup, PickupPicker } from "./PickupPicker";
import styles from "./PickupPlanner.module.css";

/** Pickup page block: choose a slot first, then go shopping. The slot carries through to checkout. */
export function PickupPlanner() {
  const { pickup, count, openCart } = useStore();
  return (
    <div className={styles.planner}>
      <div className={styles.picker}>
        <PickupPicker idPrefix="planner" />
      </div>
      <aside className={styles.side} aria-live="polite">
        {pickup ? (
          <>
            <p className={cx(styles.label, "t-label-md-bold")}>YOUR PICKUP</p>
            <p className={cx(styles.choice, "t-heading-h7")}>{formatPickup(pickup.date, pickup.slot)}</p>
            <p className={cx(styles.text, "t-body-md")}>
              We&apos;ll hold this slot while you choose your bread. You can change it any time before checkout.
            </p>
            {count > 0 ? (
              <Button variant="primary" onClick={openCart} fullWidth className={styles.sideBtn} iconRight={<ArrowRight size={24} />}>
                Review your order ({count})
              </Button>
            ) : (
              <Button variant="primary" href="/bread" fullWidth className={styles.sideBtn} iconRight={<ArrowRight size={24} />}>
                Choose your bread
              </Button>
            )}
          </>
        ) : (
          <>
            <p className={cx(styles.label, "t-label-md-bold")}>STEP 1</p>
            <p className={cx(styles.choice, "t-heading-h7")}>Pick a day and time</p>
            <p className={cx(styles.text, "t-body-md")}>
              Slots are 30 minutes. Same-day pickup needs an hour&apos;s notice; crossed-out slots are fully booked.
            </p>
            <Button variant="secondary" href="/bread" fullWidth className={styles.sideBtn}>
              Or browse bread first
            </Button>
          </>
        )}
      </aside>
    </div>
  );
}
