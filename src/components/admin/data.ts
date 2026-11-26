/**
 * Helpers for the bakery view: today's and tomorrow's orders (demo orders
 * from other customers + the real ones placed in this browser) and their stage.
 */
import { products } from "@/data/products";
import { hoursFor, pickupUntilFor } from "@/data/site";
import { dateValue, seedOrders, type AdminState } from "@/lib/bakery";
import type { Stage } from "@/lib/orderStatus";
import type { PickupOrder } from "@/lib/store";

export type Column = "prep" | "ready" | "done";
export type BoardOrder = PickupOrder & {
  key: string;
  /** Placed in this browser (the visitor's own order). */
  real: boolean;
  /** Added with "Simulate a new order". */
  extra: boolean;
  stage: Stage;
  column: Column;
  late: boolean;
  /** Pickup within the next 30 minutes. */
  soon: boolean;
};

/**
 * Three columns, matching how a counter thinks: what still needs bagging,
 * what's waiting on the shelf, and what's finished (collected, no-show, cancelled).
 */
export const BOARD: { id: Column; label: string; short: string; hint: string; action?: string }[] = [
  { id: "prep", label: "To prepare", short: "Prepare", hint: "Bag and label", action: "Mark ready" },
  { id: "ready", label: "Ready", short: "Ready", hint: "On the pickup shelf", action: "Handed over" },
  { id: "done", label: "Done", short: "Done", hint: "Collected or closed" },
];

export const columnOf = (stage: Stage): Column =>
  stage === "ready" ? "ready" : stage === "collected" || stage === "cancelled" ? "done" : "prep";

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

export const seedKey = (date: string, number: string) => `${date}|${number}`;

/**
 * Stage on the board. Whatever the counter sets wins. Otherwise: before 4 am
 * everything is "New", after that "Baking". Real orders wait for the counter;
 * demo orders from other customers move along with the clock so the board
 * looks like a real morning.
 */
function stageOnBoard(o: PickupOrder, explicit: Stage | undefined, now: Date, real = false): Stage {
  if (o.cancelledAt) return "cancelled";
  if (o.noShow) return "collected";
  if (explicit) return explicit;
  if (o.demoStage) return o.demoStage;
  const today = dateValue(now);
  if (o.date > today) return "placed";
  if (o.date < today) return "collected";
  if (now.getHours() < 4) return "placed";
  // Demo morning: other customers' earlier pickups have already been handed out.
  if (!real) {
    const [h, m] = o.slot.split(":").map(Number);
    const mins = now.getHours() * 60 + now.getMinutes() - (h * 60 + m);
    if (mins >= 30) return "collected";
    if (mins >= -30) return "ready";
  }
  return "baking";
}

export function ordersFor(date: string, real: PickupOrder[], admin: AdminState, now: Date): BoardOrder[] {
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const today = dateValue(now);
  const minsTo = (o: PickupOrder) => {
    const [h, m] = o.slot.split(":").map(Number);
    return h * 60 + m - nowMin;
  };
  const finish = (o: PickupOrder, key: string, isReal: boolean, isExtra: boolean, stage: Stage): BoardOrder => {
    const open = stage === "placed" || stage === "baking";
    return {
      ...o,
      key,
      real: isReal,
      extra: isExtra,
      stage,
      column: columnOf(stage),
      late: date === today && open && minsTo(o) <= 0,
      soon: date === today && open && minsTo(o) > 0 && minsTo(o) <= 30,
    };
  };
  const demo = (o: PickupOrder, isExtra: boolean) => {
    const key = seedKey(date, o.number);
    const reason = admin.seedCancel[key];
    const withFlags: PickupOrder = {
      ...o,
      ...(reason ? { cancelledAt: now.toISOString(), cancelledBy: "bakery" as const, cancelReason: reason } : {}),
      noShow: admin.seedNoShow.includes(key),
    };
    // Simulated orders arrive "now", so they wait for the counter like real ones.
    return finish(withFlags, key, false, isExtra, stageOnBoard(withFlags, admin.seedStatus[key], now, isExtra));
  };
  const seeds = seedOrders(date).map((o) => demo(o, false));
  const extras = admin.extra.filter((o) => o.date === date).map((o) => demo(o, true));
  const mine = real
    .filter((o) => o.date === date)
    .map((o) => finish(o, `real|${o.number}`, true, false, stageOnBoard(o, o.status, now, true)));
  return [...mine, ...extras, ...seeds].sort(
    (a, b) => a.slot.localeCompare(b.slot) || Number(b.real || b.extra) - Number(a.real || a.extra),
  );
}

/** Every 30-minute slot the shop is open on that day. */
export function slotsFor(date: string) {
  const d = new Date(`${date}T12:00:00`);
  const { open } = hoursFor(d.getDay());
  const close = pickupUntilFor(d.getDay());
  const out: string[] = [];
  for (let m = Math.max(open, 7) * 60; m < close * 60; m += 30) {
    out.push(`${String(Math.floor(m / 60)).padStart(2, "0")}:${m % 60 ? "30" : "00"}`);
  }
  return out;
}

/** Loaves reserved per bread on a day (cancelled orders don't count). */
export function reservedFor(orders: BoardOrder[]) {
  const map: Record<string, number> = Object.fromEntries(products.map((p) => [p.id, 0]));
  for (const o of orders) {
    if (o.stage === "cancelled") continue;
    for (const l of o.lines) map[l.productId] = (map[l.productId] ?? 0) + l.qty;
  }
  return map;
}

export const dayName = (date: string, now: Date) => {
  const today = dateValue(now);
  if (date === today) return "Today";
  if (date === dateValue(addDays(now, 1))) return "Tomorrow";
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long" });
};

export const longDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

export const summary = (o: PickupOrder) => o.lines.map((l) => `${l.qty}× ${l.product.name}`).join(", ");
