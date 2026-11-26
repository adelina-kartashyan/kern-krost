"use client";

import { useMemo, useState } from "react";
import { products } from "@/data/products";
import { BASE, dateValue } from "@/lib/bakery";
import { asset, cx, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Stepper } from "@/components/ui/Stepper";
import { ScreenHead, Switch } from "./AdminApp";
import { ordersFor, reservedFor } from "./data";
import styles from "./admin.module.css";

export function StockToday({ now }: { now: Date }) {
  const { admin, setAdmin, staff, orders, lastOrder, showToast } = useStore();
  const owner = staff?.role === "owner";
  const [priceDraft, setPriceDraft] = useState<Record<string, string>>({});

  const real = useMemo(() => {
    const list = [...orders];
    if (lastOrder && !list.some((o) => o.number === lastOrder.number)) list.unshift(lastOrder);
    return list;
  }, [orders, lastOrder]);
  const reserved = useMemo(() => reservedFor(ordersFor(dateValue(now), real, admin, now)), [real, admin, now]);

  const setStock = (id: string, n: number) => setAdmin({ stock: { ...admin.stock, [id]: Math.max(0, n) } });
  const savePrice = (id: string) => {
    const raw = priceDraft[id];
    if (raw === undefined) return;
    const v = Math.round(parseFloat(raw.replace(",", ".")) * 100) / 100;
    const { [id]: _, ...rest } = priceDraft;
    setPriceDraft(rest);
    if (!Number.isFinite(v) || v <= 0) return;
    setAdmin({ price: { ...admin.price, [id]: v } });
    showToast(`${products.find((p) => p.id === id)?.name}: now ${formatPrice(v)}`);
  };
  const setHidden = (id: string, hide: boolean) =>
    setAdmin({ hidden: hide ? [...admin.hidden, id] : admin.hidden.filter((h) => h !== id) });

  const left = products.reduce((s, p) => s + (p.hidden ? 0 : p.stock), 0);

  return (
    <section className={styles.screen} aria-labelledby="stock-title">
      <ScreenHead
        title="Stock today"
        sub={`${left} left on the shelf · counts update the shop at once (“Only 2 left”, “Sold out”).`}
      />

      <div className={styles.table} role="table" aria-label="Stock per bread">
        <div className={cx(styles.tr, styles.th, owner && styles.trOwner, "t-label-sm")} role="row">
          <span role="columnheader">Bread</span>
          <span role="columnheader">Reserved</span>
          <span role="columnheader">On the shelf</span>
          <span role="columnheader">Sold out</span>
          {owner && <span role="columnheader">Price</span>}
          {owner && <span role="columnheader">In the shop</span>}
        </div>
        {products.map((p) => {
          const out = p.stock === 0;
          return (
            <div key={p.id} className={cx(styles.tr, owner && styles.trOwner, p.hidden && styles.rowHidden)} role="row">
              <span className={styles.prod} role="cell">
                <img src={asset(p.image)} alt="" width={56} height={42} />
                <span>
                  <strong className="t-label-md-bold">{p.name}</strong>
                  <span className={cx(styles.muted, "t-label-sm")}>{p.weight}</span>
                </span>
              </span>
              <span role="cell" className={styles.cellNum} data-label="Reserved">
                <span className="t-label-md-bold">{reserved[p.id] ?? 0}</span>
              </span>
              <span role="cell" data-label="On the shelf" className={styles.cellStepper}>
                <Stepper size="sm" label={`${p.name} on the shelf`} value={p.stock} min={0} max={99} onChange={(n) => setStock(p.id, n)} />
              </span>
              <span role="cell" data-label="Sold out">
                <Switch
                  label={`${p.name} sold out`}
                  on={out}
                  onChange={(v) => setStock(p.id, v ? 0 : BASE[p.id].stock || 6)}
                />
              </span>
              {owner && (
                <span role="cell" data-label="Price">
                  <span className={styles.priceInput}>
                    <span aria-hidden="true">€</span>
                    <input
                      inputMode="decimal"
                      className="t-label-md-bold"
                      aria-label={`${p.name} price in euro`}
                      value={priceDraft[p.id] ?? p.price.toFixed(2)}
                      onChange={(e) => setPriceDraft({ ...priceDraft, [p.id]: e.target.value })}
                      onBlur={() => savePrice(p.id)}
                      onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
                    />
                  </span>
                </span>
              )}
              {owner && (
                <span role="cell" data-label="In the shop">
                  <Switch label={`Show ${p.name} in the shop`} on={!p.hidden} onChange={(v) => setHidden(p.id, !v)} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      {!owner && <p className={cx(styles.muted, "t-label-sm")}>Prices and what the shop shows are set by the owners.</p>}
    </section>
  );
}
