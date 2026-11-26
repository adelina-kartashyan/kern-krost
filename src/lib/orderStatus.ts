/**
 * Where a pickup order is in its life, worked out from the pickup time.
 * A real shop would get this from the bakery's order system; here it is
 * derived from the clock, plus a demo override so visitors can preview later stages.
 */
import { pickupUntilFor } from "@/data/site";
import type { PickupOrder } from "@/lib/store";

export type Stage = "placed" | "baking" | "ready" | "collected" | "cancelled";

export const STAGES: { id: Exclude<Stage, "cancelled">; label: string; hint: string }[] = [
  { id: "placed", label: "Order received", hint: "We've got it and reserved your bread." },
  { id: "baking", label: "Baking", hint: "In the oven the morning of your pickup." },
  { id: "ready", label: "Ready for pickup", hint: "Bagged with your name at the counter." },
  { id: "collected", label: "Collected", hint: "Enjoy! See you next time." },
];

/** Changes are allowed until this long before the slot (same rule as booking: 1 hour notice). */
const CHANGE_CUTOFF_MIN = 60;

export function slotDate(order: Pick<PickupOrder, "date" | "slot">): Date {
  const [y, m, d] = order.date.split("-").map(Number);
  const [hh, mm] = order.slot.split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm);
}

/** When the pickup shelf closes on the pickup day: the order can be collected until then. */
export function collectBy(order: Pick<PickupOrder, "date" | "slot">): Date {
  const start = slotDate(order);
  const close = new Date(start);
  close.setHours(pickupUntilFor(start.getDay()), 0, 0, 0);
  return close;
}

export function orderStage(order: PickupOrder, now = new Date()): Stage {
  if (order.cancelledAt) return "cancelled";
  if (order.status) return order.status; // set by the bakery (admin board)
  if (order.demoStage) return order.demoStage;
  const slot = slotDate(order);
  const bakeStart = new Date(slot);
  bakeStart.setHours(4, 0, 0, 0); // ovens go on at 4 am
  if (now >= collectBy(order)) return "collected";
  if (now >= slot) return "ready";
  if (now >= bakeStart) return "baking";
  return "placed";
}

/** Can the customer still move or cancel the order? */
export function canChange(order: PickupOrder, now = new Date()): boolean {
  const stage = orderStage(order, now);
  if (stage !== "placed" && stage !== "baking") return false;
  return slotDate(order).getTime() - now.getTime() > CHANGE_CUTOFF_MIN * 60_000;
}

export const pad2 = (n: number) => String(n).padStart(2, "0");
export const clock = (d: Date) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
