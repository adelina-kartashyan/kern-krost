"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { dateValue } from "@/lib/bakery";
import { cx, formatPrice } from "@/lib/format";
import { useStore, type PickupOrder } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { Close, Mail, Phone, Search } from "@/components/ui/icons";
import { ScreenHead, Segmented } from "./AdminApp";
import { addDays, BOARD, longDate, ordersFor, seedKey, slotsFor, type BoardOrder, type Column } from "./data";
import shared from "./admin.module.css";
import own from "./OrdersBoard.module.css";

/** Shared bakery-view styles plus this screen’s own. */
const styles = { ...shared, ...own };

const REASONS = [
  { value: "sold-out", label: "Sold out of an item", hint: "We'll tell them what's missing" },
  { value: "oven", label: "Oven problem", hint: "Can't bake this order" },
  { value: "customer", label: "Customer asked by phone" },
  { value: "duplicate", label: "Duplicate order" },
  { value: "other", label: "Other reason" },
];
const reasonLabel = (v?: string) => REASONS.find((r) => r.value === v)?.label ?? v ?? "";

type Props = { now: Date; fresh: Set<string>; ack: (key?: string) => void };

export function OrdersBoard({ now, fresh, ack }: Props) {
  const { orders, lastOrder, admin, setAdmin, setOrderStatus, patchOrder, showToast } = useStore();
  const [day, setDay] = useState<"today" | "tomorrow">("today");
  const [query, setQuery] = useState("");
  const [slot, setSlot] = useState("all");
  const [mobileCol, setMobileCol] = useState<Column>("prep");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const date = dateValue(day === "today" ? now : addDays(now, 1));
  const real = useMemo(() => {
    const list = [...orders];
    if (lastOrder && !list.some((o) => o.number === lastOrder.number)) list.unshift(lastOrder);
    return list;
  }, [orders, lastOrder]);

  const all = useMemo(() => ordersFor(date, real, admin, now), [date, real, admin, now]);
  const live = all.filter((o) => o.stage !== "cancelled");
  const slots = slotsFor(date);
  const open = all.find((o) => o.key === openKey) ?? null;

  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (o) => (slot === "all" || o.slot === slot) && (!q || o.number.toLowerCase().includes(q) || o.name.toLowerCase().includes(q)),
  );

  /* ----- Changes: real orders live in the customer's store, demo ones in admin ----- */
  const demoPatch = (o: BoardOrder, fn: (a: typeof admin) => Partial<typeof admin>) => setAdmin(fn(admin));
  const key = (o: BoardOrder) => seedKey(o.date, o.number);

  const setStage = (o: BoardOrder, to: "baking" | "ready" | "collected") => {
    ack(o.key);
    if (o.real) return setOrderStatus(o.number, to);
    demoPatch(o, (a) => ({
      seedStatus: { ...a.seedStatus, [key(o)]: to },
      seedNoShow: a.seedNoShow.filter((k) => k !== key(o)),
    }));
  };
  const noShow = (o: BoardOrder) => {
    if (o.real) patchOrder(o.number, { status: "collected", noShow: true });
    else demoPatch(o, (a) => ({ seedNoShow: [...a.seedNoShow, key(o)] }));
    showToast(`${o.number} marked as not collected`);
  };
  const cancel = (o: BoardOrder, reason: string) => {
    ack(o.key);
    if (o.real) patchOrder(o.number, { cancelledAt: new Date().toISOString(), cancelledBy: "bakery", cancelReason: reasonLabel(reason) });
    else demoPatch(o, (a) => ({ seedCancel: { ...a.seedCancel, [key(o)]: reasonLabel(reason) } }));
    showToast(`${o.number} cancelled · the customer is told`);
  };
  const reopen = (o: BoardOrder) => {
    if (o.real) patchOrder(o.number, { cancelledAt: undefined, cancelledBy: undefined, cancelReason: undefined, noShow: false, status: "baking" });
    else
      demoPatch(o, (a) => {
        const { [key(o)]: _c, ...seedCancel } = a.seedCancel;
        return {
          seedCancel,
          seedNoShow: a.seedNoShow.filter((k) => k !== key(o)),
          seedStatus: { ...a.seedStatus, [key(o)]: "baking" },
        };
      });
  };

  const next = (o: BoardOrder) => (o.column === "prep" ? "ready" : o.column === "ready" ? "collected" : null);
  const load = (t: string) => live.filter((o) => o.slot === t).length;
  const nowSlot = `${String(now.getHours()).padStart(2, "0")}:${now.getMinutes() < 30 ? "00" : "30"}`;
  const freshHere = shown.filter((o) => fresh.has(o.key)).length;

  return (
    <section className={styles.screen} aria-labelledby="orders-title">
      <ScreenHead
        title="Orders"
        sub={
          <>
            {longDate(date)} · {live.length} pickups · {live.filter((o) => o.column === "prep").length} to prepare
          </>
        }
      >
        <Segmented
          label="Day"
          value={day}
          onChange={(v) => {
            setDay(v);
            setSlot("all");
          }}
          options={[
            { value: "today", label: "Today" },
            { value: "tomorrow", label: "Tomorrow" },
          ]}
        />
      </ScreenHead>

      {freshHere > 0 && (
        <div className={styles.freshBar} role="status">
          <span className={styles.freshDot} aria-hidden="true" />
          <span className="t-label-md-bold">
            {freshHere} new {freshHere === 1 ? "order" : "orders"} since you opened the board
          </span>
          <button type="button" className={cx(styles.ghostBtn, "t-label-sm")} onClick={() => ack()}>
            Mark all as seen
          </button>
        </div>
      )}

      {/* Slot load: how busy each half hour is against the per-slot limit */}
      <ScrollArea axis="x" className={styles.slotStrip} role="list" aria-label="Orders per pickup slot">
        {slots.map((t) => {
          const n = load(t);
          const closed = admin.closed.includes(`${date}|${t}`);
          return (
            <button
              key={t}
              type="button"
              role="listitem"
              className={cx(
                styles.slotChip,
                slot === t && styles.slotChipOn,
                n >= admin.capacity && styles.slotFull,
                closed && styles.slotClosed,
                day === "today" && t === nowSlot && styles.slotNow,
              )}
              aria-pressed={slot === t}
              aria-label={`${t}: ${n} of ${admin.capacity} orders${closed ? ", closed" : ""}`}
              onClick={() => setSlot(slot === t ? "all" : t)}
            >
              <span className="t-label-sm">{t}</span>
              <span className={styles.slotBar} aria-hidden="true">
                <span style={{ width: `${Math.min(1, n / admin.capacity) * 100}%` }} />
              </span>
              <span className={cx(styles.slotCount, "t-label-sm")}>{closed ? "closed" : `${n}/${admin.capacity}`}</span>
            </button>
          );
        })}
      </ScrollArea>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={20} />
          <span className="sr-only">Search orders</span>
          <input
            type="search"
            className="t-label-md"
            placeholder="Order number or name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <Select
          ariaLabel="Pickup slot"
          size="sm"
          className={styles.toolSelect}
          value={slot}
          onChange={setSlot}
          options={[
            { value: "all", label: "All pickup times", hint: `${live.length} orders` },
            ...slots.map((t) => ({ value: t, label: t, hint: `${load(t)} of ${admin.capacity}` })),
          ]}
        />
      </div>

      {/* Phones: one column at a time */}
      <div className={styles.stageTabs} role="tablist" aria-label="Order stage">
        {BOARD.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={mobileCol === c.id}
            className="t-label-md-bold"
            onClick={() => setMobileCol(c.id)}
          >
            {c.short}
            <span className={styles.count}>{shown.filter((o) => o.column === c.id && o.stage !== "cancelled").length}</span>
          </button>
        ))}
      </div>

      <div className={styles.board}>
        {BOARD.map((col) => {
          const list = shown.filter((o) => o.column === col.id);
          const count = list.filter((o) => o.stage !== "cancelled").length;
          return (
            <div key={col.id} className={cx(styles.column, mobileCol === col.id && styles.columnActive)} aria-labelledby={`col-${col.id}`}>
              <h2 id={`col-${col.id}`} className={cx(styles.colHead, "t-label-md-bold")}>
                <span>
                  {col.label}
                  <span className={cx(styles.colHint, "t-label-sm")}>{col.hint}</span>
                </span>
                <span className={styles.count}>{count}</span>
              </h2>
              {list.length === 0 && (
                <p className={cx(styles.colEmpty, "t-label-sm")}>{col.id === "ready" ? "Shelf is empty" : "Nothing here"}</p>
              )}
              <ScrollArea as="ul" className={styles.cards}>
                {list.map((o) => (
                  <OrderRow
                    key={o.key}
                    order={o}
                    isNew={fresh.has(o.key)}
                    action={col.action}
                    onAction={() => {
                      const to = next(o);
                      if (to) setStage(o, to);
                    }}
                    onOpen={() => {
                      setOpenKey(o.key);
                      ack(o.key);
                    }}
                  />
                ))}
              </ScrollArea>
            </div>
          );
        })}
      </div>

      {open && (
        <OrderDrawer
          order={open}
          onClose={() => setOpenKey(null)}
          onStage={(to) => setStage(open, to)}
          onNoShow={() => noShow(open)}
          onCancel={(r) => cancel(open, r)}
          onReopen={() => reopen(open)}
        />
      )}
    </section>
  );
}

/* ---------- Two-line card: time · name · total / items · payment ---------- */
function OrderRow({
  order: o,
  isNew,
  action,
  onAction,
  onOpen,
}: {
  order: BoardOrder;
  isNew: boolean;
  action?: string;
  onAction: () => void;
  onOpen: () => void;
}) {
  const items = o.lines.map((l) => `${l.qty}× ${l.product.name}`).join(", ");
  const status =
    o.stage === "cancelled" ? "Cancelled" : o.noShow ? "No-show" : o.late ? "Slot started" : o.soon ? "Next up" : null;
  return (
    <li
      className={cx(
        styles.row,
        o.real && styles.rowMine,
        isNew && styles.rowNew,
        o.late && styles.rowLate,
        (o.stage === "cancelled" || o.noShow) && styles.rowMuted,
      )}
    >
      <button type="button" className={styles.rowMain} onClick={onOpen} aria-label={`Open order ${o.number}, ${o.name}, ${o.slot}`}>
        <span className={styles.rowLine}>
          <strong className={cx(styles.rowTime, "t-label-md-bold")}>{o.slot}</strong>
          <span className={cx(styles.rowName, "t-label-md-bold")}>{o.name}</span>
          {isNew && <span className={styles.newTag}>New</span>}
          {o.real && !isNew && <span className={styles.tag}>Yours</span>}
          {status && <span className={cx(styles.stateTag, o.stage === "cancelled" && styles.stateCancel, "t-label-sm")}>{status}</span>}
        </span>
        <span className={styles.rowLine}>
          <span className={cx(styles.rowItems, "t-label-sm")}>
            {items}
            {o.notes ? " · “" + o.notes + "”" : ""}
          </span>
          <span className={cx(styles.rowPay, o.payment === "at-pickup" && o.column !== "done" && styles.payDue, "t-label-sm")}>
            {o.payment === "at-pickup" && o.column !== "done" ? `Due ${formatPrice(o.total)}` : formatPrice(o.total)}
          </span>
        </span>
      </button>
      {action && o.stage !== "cancelled" && (
        <Button
          variant={o.column === "ready" ? "primary" : "accent"}
          size="medium"
          width={o.column === "ready" ? 128 : 116}
          className={styles.rowAction}
          onClick={onAction}
          aria-label={`${action}: ${o.number}`}
        >
          {action}
        </Button>
      )}
    </li>
  );
}

/* ---------- Detail panel ---------- */
function OrderDrawer({
  order: o,
  onClose,
  onStage,
  onNoShow,
  onCancel,
  onReopen,
}: {
  order: BoardOrder;
  onClose: () => void;
  onStage: (to: "baking" | "ready" | "collected") => void;
  onNoShow: () => void;
  onCancel: (reason: string) => void;
  onReopen: () => void;
}) {
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("sold-out");
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => setCancelling(false), [o.key]);

  const done = o.stage === "cancelled" || o.noShow;
  const items = o.lines.reduce((n, l) => n + l.qty, 0);

  return (
    <div className={styles.drawerLayer}>
      <button type="button" className={styles.scrim} aria-hidden="true" onClick={onClose} tabIndex={-1} />
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header className={styles.drawerHead}>
          <div>
            <p className={cx(styles.muted, "t-label-sm")}>
              {o.number} · {longDate(o.date)}
            </p>
            <h2 id="drawer-title" className="t-heading-h7">
              {o.slot} · {o.name}
            </h2>
          </div>
          <button ref={closeRef} type="button" className={styles.iconBtn} onClick={onClose} aria-label="Close">
            <Close size={22} />
          </button>
        </header>

        <ScrollArea rootClassName={styles.drawerScroll} className={styles.drawerBody}>
          <div className={styles.stateLine}>
            <span className={cx(styles.statePill, styles[`pill_${o.noShow ? "noshow" : o.stage}`], "t-label-sm")}>
              {o.stage === "cancelled"
                ? "Cancelled"
                : o.noShow
                  ? "Not collected"
                  : o.column === "ready"
                    ? "Ready on the shelf"
                    : o.column === "done"
                      ? "Collected"
                      : "To prepare"}
            </span>
            {o.real && <span className={styles.tag}>Placed in this browser</span>}
          </div>
          {o.stage === "cancelled" && (
            <p className={cx(styles.cancelNote, "t-label-sm")}>
              {o.cancelledBy === "bakery" && o.cancelReason ? `Cancelled by the bakery: ${o.cancelReason}.` : "Cancelled by the customer."}
            </p>
          )}

          <section className={styles.contact} aria-label="Customer">
            <a href={`tel:${o.phone.replace(/\s/g, "")}`} className={cx(styles.contactBtn, "t-label-md-bold")}>
              <Phone size={20} /> Call {o.phone || "—"}
            </a>
            {o.email && (
              <a href={`mailto:${o.email}?subject=Your Kern %26 Krost order ${o.number}`} className={cx(styles.contactBtn, styles.contactQuiet, "t-label-md")}>
                <Mail size={20} /> Email
              </a>
            )}
          </section>

          <section aria-labelledby="drawer-items">
            <h3 id="drawer-items" className={cx(styles.drawerSub, "t-label-md-bold")}>
              {items} {items === 1 ? "item" : "items"}
            </h3>
            <ul className={styles.drawerItems}>
              {o.lines.map((l) => (
                <li key={l.productId} className="t-label-md">
                  <span>
                    <strong>{l.qty}×</strong> {l.product.name}
                  </span>
                  <span className={styles.cellNum}>{formatPrice(l.lineTotal)}</span>
                </li>
              ))}
              <li className={cx(styles.drawerTotal, "t-label-md-bold")}>
                <span>{o.payment === "at-pickup" ? "To pay at pickup" : "Paid online"}</span>
                <span className={styles.cellNum}>{formatPrice(o.total)}</span>
              </li>
            </ul>
            {o.notes && <p className={cx(styles.note, "t-label-md")}>“{o.notes}”</p>}
          </section>

          {cancelling && (
            <div className={styles.confirm} role="group" aria-label="Cancel order">
              <Select label="Why are you cancelling?" value={reason} onChange={setReason} options={REASONS} />
              <p className={cx(styles.muted, "t-label-sm")}>
                The customer sees the reason on their order page{o.payment === "card" ? " and is refunded" : ""}.
              </p>
              <div className={styles.cardActions}>
                <button type="button" className={cx(styles.ghostBtn, "t-label-sm")} onClick={() => setCancelling(false)}>
                  Keep the order
                </button>
                <button
                  type="button"
                  className={cx(styles.dangerBtn, "t-label-md-bold")}
                  onClick={() => {
                    onCancel(reason);
                    setCancelling(false);
                  }}
                >
                  Cancel order
                </button>
              </div>
            </div>
          )}
        </ScrollArea>

        {!cancelling && (
          <footer className={styles.drawerFoot}>
            {o.column === "prep" && (
              <button type="button" className={cx(styles.primaryBtn, "t-label-md-bold")} onClick={() => onStage("ready")}>
                Mark ready
              </button>
            )}
            {o.column === "ready" && (
              <>
                <button type="button" className={cx(styles.primaryBtn, styles.primaryStrong, "t-label-md-bold")} onClick={() => onStage("collected")}>
                  Handed over
                </button>
                <button type="button" className={cx(styles.secondaryBtn, "t-label-md-bold")} onClick={onNoShow}>
                  Not collected
                </button>
              </>
            )}
            {o.column === "done" && !done && (
              <button type="button" className={cx(styles.secondaryBtn, "t-label-md-bold")} onClick={() => onStage("ready")}>
                Back to the shelf
              </button>
            )}
            {done && (
              <button type="button" className={cx(styles.secondaryBtn, "t-label-md-bold")} onClick={onReopen}>
                Reopen order
              </button>
            )}
            {o.column !== "done" && (
              <button type="button" className={cx(styles.ghostBtn, styles.ghostDanger, "t-label-sm")} onClick={() => setCancelling(true)}>
                Cancel order…
              </button>
            )}
          </footer>
        )}
      </aside>
    </div>
  );
}

export type { PickupOrder };
