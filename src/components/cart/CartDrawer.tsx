"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { asset, cx, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { Stepper } from "@/components/ui/Stepper";
import { formatPickup, PickupPicker } from "@/components/pickup/PickupPicker";
import { ArrowRight, Bread } from "@/components/ui/icons";
import styles from "./CartDrawer.module.css";

export function CartDrawer() {
  const { cartOpen, closeCart, lines, subtotal, count, setQty, removeFromCart, pickup } = useStore();
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape to close, lock page scroll, move focus into the drawer.
  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [cartOpen, closeCart]);

  return (
    <div className={cx(styles.root, cartOpen && styles.open)} aria-hidden={!cartOpen}>
      <div className={styles.backdrop} onClick={closeCart} />
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabIndex={-1}
      >
        <header className={styles.head}>
          <h2 id="cart-title" className="t-heading-h6">
            Your pickup order
          </h2>
          <button type="button" className={styles.close} onClick={closeCart} aria-label="Close cart">
            ×
          </button>
        </header>

        {lines.length === 0 ? (
          <div className={styles.empty}>
            <Bread size={48} />
            <p className="t-body-md">Your basket is empty — today&apos;s loaves won&apos;t wait long.</p>
            <Button variant="secondary" href="/bread" onClick={closeCart} iconRight={<ArrowRight size={24} />}>
              Browse today&apos;s bread
            </Button>
          </div>
        ) : (
          <>
            <ul className={styles.lines}>
              {lines.map(({ product, qty, lineTotal }) => (
                <li key={product.id} className={styles.line}>
                  <img src={asset(product.image)} alt="" className={styles.thumb} width={96} height={66} />
                  <div className={styles.lineInfo}>
                    <Link href={`/bread/${product.slug}`} onClick={closeCart} className="t-label-xmd">
                      {product.name}
                    </Link>
                    <span className={cx(styles.unit, "t-label-sm")}>
                      {formatPrice(product.price)} {product.unit} · {product.weight}
                    </span>
                    <div className={styles.lineActions}>
                      <Stepper
                        size="sm"
                        value={qty}
                        min={0}
                        max={product.stock}
                        onChange={(v) => setQty(product.id, v)}
                        label={`${product.name} quantity`}
                      />
                      <button
                        type="button"
                        className={cx(styles.remove, "t-label-sm")}
                        onClick={() => removeFromCart(product.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <span className={cx(styles.lineTotal, "t-label-xmd")}>{formatPrice(lineTotal)}</span>
                </li>
              ))}
            </ul>

            <section className={styles.pickup} aria-labelledby="drawer-pickup">
              <h3 id="drawer-pickup" className="t-label-xmd">
                Pickup time{pickup ? <span className={styles.pickupChosen}> · {formatPickup(pickup.date, pickup.slot)}</span> : null}
              </h3>
              {cartOpen && <PickupPicker size="compact" idPrefix="drawer" />}
            </section>

            <footer className={styles.foot}>
              <div className={styles.row}>
                <span className="t-body-md">
                  Subtotal · {count} {count === 1 ? "item" : "items"}
                </span>
                <span className={cx(styles.total, "t-heading-h6")}>{formatPrice(subtotal)}</span>
              </div>
              <p className={cx(styles.note, "t-label-md")}>Pay online or at pickup. Pickup is free.</p>
              <Button
                variant="primary"
                href="/checkout"
                onClick={closeCart}
                fullWidth
                iconRight={<ArrowRight size={24} />}
              >
                Continue to checkout
              </Button>
              <button type="button" className={cx(styles.keep, "t-label-md")} onClick={closeCart}>
                Keep browsing
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

/** Small confirmation toast bottom-center. */
export function Toast() {
  const { toast, openCart, cartOpen } = useStore();
  // While the cart is open it already shows the change, so the toast would only cover it.
  const show = toast && !cartOpen;
  return (
    <div className={cx(styles.toast, show && styles.toastShow)} role="status" aria-live="polite">
      {show && (
        <>
          <span className="t-label-md">{toast.message}</span>
          {toast.cart && (
            <button type="button" className={cx(styles.toastAction, "t-label-md")} onClick={openCart}>
              View order
            </button>
          )}
        </>
      )}
    </div>
  );
}
