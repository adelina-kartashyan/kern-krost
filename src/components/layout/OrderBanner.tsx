"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { clock, collectBy, orderStage } from "@/lib/orderStatus";
import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { haptic } from "@/lib/sound";
import { ArrowRight, ShoppingBag } from "@/components/ui/icons";
import styles from "./OrderBanner.module.css";

/**
 * Site-wide nudge when an order is ready for pickup (the web version of a
 * "your bread is ready" notification). Hidden on the order page itself.
 */
export function OrderBanner() {
  const pathname = usePathname();
  const { lastOrder } = useStore();
  const [now, setNow] = useState<Date | null>(null);
  const [dismissed, setDismissed] = useState<string | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const visible = Boolean(now && lastOrder && pathname !== "/order" && orderStage(lastOrder, now) === "ready" && dismissed !== lastOrder.number);
  // Gentle double tap on phones when the "ready" banner first appears
  useEffect(() => {
    if (visible) haptic([18, 60, 18]);
  }, [visible]);

  if (!now || !lastOrder || pathname === "/order") return null;
  if (orderStage(lastOrder, now) !== "ready" || dismissed === lastOrder.number) return null;

  return (
    <div className={styles.banner} role="status">
      <div className={styles.inner}>
        <span className={styles.icon} aria-hidden="true">
          <ShoppingBag size={18} />
        </span>
        <Link href="/order" className={cx(styles.text, "t-label-md")}>
          <strong>Your bread is ready.</strong>
          <span className={styles.orderNo}>Order {lastOrder.number},</span>
          <span className={styles.nowrap}>
            collect by {clock(collectBy(lastOrder))} <ArrowRight size={16} />
          </span>
        </Link>
        <button type="button" className={styles.close} aria-label="Dismiss" onClick={() => setDismissed(lastOrder.number)}>
          ×
        </button>
      </div>
    </div>
  );
}
