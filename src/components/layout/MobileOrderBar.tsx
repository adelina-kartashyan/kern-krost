"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { cx, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { CartFilled } from "@/components/ui/icons";
import styles from "./MobileOrderBar.module.css";

/** Reserve space at the bottom of the page while a bottom bar is showing (mobile only, via CSS). */
export function useBottomBarSpace(visible: boolean) {
  useEffect(() => {
    if (!visible) return;
    document.body.dataset.bottomBar = "";
    return () => {
      delete document.body.dataset.bottomBar;
    };
  }, [visible]);
}

/** Fixed bottom bar shell, shown on phones only. */
export function BottomBar({ visible, children, label }: { visible: boolean; children: ReactNode; label: string }) {
  useBottomBarSpace(visible);
  return (
    <div className={cx(styles.bar, visible && styles.barShow)} role="region" aria-label={label} aria-hidden={!visible}>
      <div className={styles.inner}>{children}</div>
    </div>
  );
}

/**
 * "View order" bar: appears once the basket has items.
 * Product pages show their own "Add to order" bar instead; checkout has "Place order".
 */
export function MobileOrderBar() {
  const pathname = usePathname();
  const { count, subtotal, openCart, cartOpen, advisorOpen, ready } = useStore();
  const hidden = pathname.startsWith("/bread/") || pathname.startsWith("/checkout");
  const visible = ready && count > 0 && !hidden && !cartOpen && !advisorOpen;

  return (
    <BottomBar visible={visible} label="Your order">
      <button type="button" className={cx("pressable", styles.primary)} onClick={openCart} tabIndex={visible ? 0 : -1}>
        <span className={styles.badge}>
          <CartFilled size={20} />
          <span className={styles.count}>{count}</span>
        </span>
        <span className="t-label-md-bold">View order</span>
        <span className={cx(styles.total, "t-label-md-bold")}>{formatPrice(subtotal)}</span>
      </button>
    </BottomBar>
  );
}
