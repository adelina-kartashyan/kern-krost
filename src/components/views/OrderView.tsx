"use client";

import { useEffect, useRef, useState } from "react";
import { SHOP } from "@/data/site";
import { asset, cx, formatPrice } from "@/lib/format";
import { canChange, clock, collectBy, orderStage, STAGES, type Stage } from "@/lib/orderStatus";
import { pickupDays, pickupSlots } from "@/lib/pickup";
import { useStore, type PickupChoice } from "@/lib/store";
import { formatPickup, PickupPicker } from "@/components/pickup/PickupPicker";
import { PickupBag } from "@/components/order/PickupBag";
import { haptic } from "@/lib/sound";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { Button } from "@/components/ui/Button";
import { ArrowRight, BreadLoaf, Calendar, Check, Location, Oven, Phone, ShoppingBag, Tick } from "@/components/ui/icons";
import styles from "./OrderView.module.css";

const STAGE_ICON = {
  placed: <Check size={22} />,
  baking: <Oven size={22} />,
  ready: <ShoppingBag size={22} />,
  collected: <BreadLoaf size={22} />,
} as const;

/** Re-render every 30 s so the stage moves on by itself (e.g. to "Ready" at the slot time). */
function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function OrderView() {
  const { lastOrder: order, ready, changeOrderPickup, cancelOrder, setOrderDemoStage, addToCart, openCart, account } = useStore();
  const now = useNow();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<PickupChoice | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  // A gentle double tap on phones the moment the order becomes ready
  const readyNow = Boolean(order && now && orderStage(order, now) === "ready");
  const wasReady = useRef(false);
  useEffect(() => {
    if (readyNow && !wasReady.current) haptic([18, 60, 18]);
    wasReady.current = readyNow;
  }, [readyNow]);

  if (!ready || !now) return <div className={page.page} aria-busy="true" style={{ minHeight: 480 }} />;

  if (!order) {
    return (
      <div className={cx(page.page, page.pageNarrow)}>
        <PageTitle title="Your" accent="order" subtitle="Once you order, you can follow it here: baking, ready for pickup, collected." />
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">
            <BreadLoaf size={40} />
          </span>
          <h2 className="t-heading-h6">No order yet</h2>
          <p className="t-body-md">Reserve today&apos;s bread and pick it up warm.</p>
          <Button variant="primary" href="/bread" iconRight={<ArrowRight size={24} />}>
            Browse bread
          </Button>
        </div>
      </div>
    );
  }

  const stage: Stage = orderStage(order, now);
  const changeable = canChange(order, now);
  const until = clock(collectBy(order));
  const currentIndex = STAGES.findIndex((s) => s.id === stage);
  const pickupLabel = formatPickup(order.date, order.slot, now);
  // "today" / "tomorrow" / "on Sat" for the pickup day
  const dayLabel = pickupDays(now).find((d) => d.value === order.date);
  const onDay = !dayLabel ? `on ${order.date}` : /^(Today|Tomorrow)$/.test(dayLabel.short) ? dayLabel.short.toLowerCase() : `on ${dayLabel.short}`;
  const itemCount = order.lines.reduce((n, l) => n + l.qty, 0);

  // A draft is only savable if it's a different, still-free slot.
  const draftValid =
    draft &&
    (draft.date !== order.date || draft.slot !== order.slot) &&
    pickupDays(now).some((d) => d.value === draft.date && pickupSlots(d, now).some((s) => s.time === draft.slot && s.available));

  const startEdit = () => {
    setDraft({ date: order.date, slot: order.slot });
    setEditing(true);
    setConfirmCancel(false);
  };

  const reorder = () => {
    for (const l of order.lines) addToCart(l.productId, l.qty);
    openCart();
  };

  return (
    <div className={cx(page.page, page.pageNarrow, styles.page)}>
      <PageTitle
        eyebrow={`Order ${order.number}`}
        title="Your"
        accent="order"
        subtitle={
          stage === "cancelled"
            ? order.cancelledBy === "bakery"
              ? `Sorry, we had to cancel this order (${order.cancelReason?.toLowerCase() ?? "a problem at the bakery"}). Nothing will be charged; card payments are refunded.`
              : "This order was cancelled. Nothing will be charged."
            : `Pickup at ${SHOP.name}, ${SHOP.street}.`
        }
      />

      {/* ----- Status ----- */}
      <section className={cx(styles.status, styles[`status_${stage}`])} aria-live="polite" aria-labelledby="order-status">
        {stage === "ready" ? (
          <div className={styles.ready}>
            <PickupBag name={order.name} number={order.number} />
            <div className={styles.readyText}>
              <h2 id="order-status" className="t-heading-h5">
                Ready for pickup
              </h2>
              <p className="t-body-md">
                Your bread is bagged with your name at the counter. Collect it by <strong>{until}</strong> {onDay}.
              </p>
            </div>
            <div className={styles.code}>
              <span className="t-label-sm">Show at the counter</span>
              <strong className="t-heading-h6">{order.number}</strong>
            </div>
          </div>
        ) : (
          <h2 id="order-status" className={cx(styles.statusTitle, "t-heading-h6")}>
            {stage === "cancelled"
              ? order.cancelledBy === "bakery"
                ? "Cancelled by the bakery"
                : "Order cancelled"
              : stage === "collected"
                ? "Collected. Enjoy your bread!"
                : stage === "baking"
                  ? `Baking now · ready at ${order.slot}`
                  : `Booked for ${pickupLabel}`}
          </h2>
        )}

        {account?.notifySms && account.phone && (stage === "placed" || stage === "baking") && (
          <p className={cx(styles.sms, "t-label-md")}>We&apos;ll text {account.phone} the moment it&apos;s ready.</p>
        )}
        {stage !== "cancelled" && (
          <ol className={styles.timeline}>
            {STAGES.map((s, i) => {
              const state = i < currentIndex ? "done" : i === currentIndex ? "current" : "todo";
              return (
                <li key={s.id} className={cx(styles.step, styles[state])} aria-current={state === "current" ? "step" : undefined}>
                  <span className={styles.stepDot} aria-hidden="true">
                    {state === "done" ? <Tick size={18} /> : STAGE_ICON[s.id]}
                  </span>
                  <span className={styles.stepText}>
                    <span className="t-label-md-bold">{s.label}</span>
                    <span className={cx(styles.stepHint, "t-body-xxsm")}>
                      {s.id === "ready" ? `From ${order.slot}, until ${until}` : s.hint}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* ----- Pickup time ----- */}
      {stage !== "cancelled" && stage !== "collected" && (
        <section className={styles.card} aria-labelledby="pickup-time">
          <div className={styles.cardHead}>
            <span className={styles.cardIcon} aria-hidden="true">
              <Calendar size={22} />
            </span>
            <div className={styles.cardHeadText}>
              <h2 id="pickup-time" className="t-heading-h8">
                Pickup time
              </h2>
              <p className={cx(styles.muted, "t-body-sm")}>
                {pickupLabel}
                {order.changedAt && <span className={styles.changed}> · changed</span>}
              </p>
            </div>
            {changeable && !editing && (
              <Button variant="secondary" size="medium" onClick={startEdit}>
                Change time
              </Button>
            )}
          </div>

          {editing && (
            <div className={styles.edit}>
              <PickupPicker idPrefix="order" value={draft} onChange={setDraft} />
              <div className={styles.editActions}>
                <Button variant="tertiary" size="medium" onClick={() => setEditing(false)}>
                  Keep {order.slot}
                </Button>
                <Button
                  variant="primary"
                  size="medium"
                  disabled={!draftValid}
                  onClick={() => {
                    if (!draft) return;
                    changeOrderPickup(draft.date, draft.slot);
                    setEditing(false);
                  }}
                >
                  {draftValid && draft ? `Move to ${formatPickup(draft.date, draft.slot, now)}` : "Pick a new time"}
                </Button>
              </div>
            </div>
          )}

          {!changeable && (stage === "placed" || stage === "baking") && (
            <p className={cx(styles.note, "t-body-xsm")}>
              It&apos;s too close to your pickup to change it online. Need to? Call us on{" "}
              <a href={SHOP.phoneHref}>{SHOP.phone}</a>.
            </p>
          )}

          <div className={styles.cardActions}>
            <Button variant="secondary" size="medium" href={SHOP.mapsUrl} external iconLeft={<Location size={20} />}>
              Directions
            </Button>
            <Button variant="tertiary" size="medium" href={SHOP.phoneHref} external iconLeft={<Phone size={20} />}>
              Call the bakery
            </Button>
          </div>
        </section>
      )}

      {/* ----- Items ----- */}
      <section className={styles.card} aria-labelledby="order-items">
        <h2 id="order-items" className="t-heading-h8">
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </h2>
        <ul className={styles.items}>
          {order.lines.map((l) => (
            <li key={l.productId} className={styles.item}>
              <img src={asset(l.product.image)} alt="" width={64} height={48} />
              <span className="t-body-md">
                {l.qty} × {l.product.name}
              </span>
              <span className={cx(styles.price, "t-label-md-bold")}>{formatPrice(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className={styles.total}>
          <span className="t-label-md">
            {stage === "cancelled" ? "Not charged" : order.payment === "at-pickup" ? "To pay at pickup" : "Paid online"}
          </span>
          <strong className="t-heading-h7">{formatPrice(order.total)}</strong>
        </div>

        <div className={styles.cardActions}>
          {(stage === "collected" || stage === "cancelled") && (
            <Button variant="primary" size="medium" onClick={reorder} iconRight={<ArrowRight size={20} />}>
              Order the same again
            </Button>
          )}
          {changeable && !confirmCancel && (
            <button type="button" className={cx(styles.cancelLink, "t-label-md")} onClick={() => setConfirmCancel(true)}>
              Cancel order
            </button>
          )}
        </div>

        {confirmCancel && (
          <div className={styles.confirm} role="alertdialog" aria-labelledby="cancel-q">
            <p id="cancel-q" className="t-label-md-bold">
              Cancel order {order.number}? Your bread will go back on the shelf.
            </p>
            <div className={styles.editActions}>
              <Button variant="tertiary" size="medium" onClick={() => setConfirmCancel(false)}>
                Keep my order
              </Button>
              <Button
                variant="primary"
                size="medium"
                className={styles.danger}
                onClick={() => {
                  cancelOrder();
                  setConfirmCancel(false);
                  setEditing(false);
                }}
              >
                Yes, cancel
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* ----- Portfolio demo controls ----- */}
      {stage !== "cancelled" && (
        <aside className={styles.demo} aria-label="Demo controls">
          <p className="t-label-sm">
            <strong>Demo:</strong> orders normally move on with the clock. Preview the later stages here.
          </p>
          <div className={styles.demoButtons}>
            {(
              [
                [undefined, "Live"],
                ["baking", "Baking"],
                ["ready", "Ready"],
                ["collected", "Collected"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={label}
                type="button"
                className={cx(styles.demoBtn, "t-label-sm")}
                aria-pressed={order.demoStage === value}
                onClick={() => setOrderDemoStage(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}
