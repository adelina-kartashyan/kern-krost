import { pickupUntilFor } from "@/data/site";
import { slotRules } from "@/lib/bakery";

export type PickupDay = { value: string; label: string; short: string; weekday: number };
export type PickupSlot = { time: string; available: boolean; reason?: "past" | "full" | "closed"; load?: number };

const pad = (n: number) => String(n).padStart(2, "0");
const toValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Today plus the next two days. */
export function pickupDays(now = new Date()): PickupDay[] {
  const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
  return [0, 1, 2].map((offset) => {
    const d = new Date(now);
    d.setDate(d.getDate() + offset);
    const short = offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : fmt.format(d).split(" ")[0];
    return { value: toValue(d), label: `${short}, ${fmt.format(d).split(" ").slice(1).join(" ")}`, short, weekday: d.getDay() };
  });
}

/** A slot is full once it has as many orders as the bakery allows per slot (set in admin). */
function isFull(date: string, time: string) {
  return slotRules.load(date, time) >= slotRules.capacity;
}

/** 30-minute slots from 08:00 until 30 min before the pickup shelf closes. Same day needs 1 hour notice. */
export function pickupSlots(day: PickupDay, now = new Date()): PickupSlot[] {
  const close = pickupUntilFor(day.weekday);
  const isToday = day.value === toValue(now);
  const earliest = now.getHours() * 60 + now.getMinutes() + 60;
  const slots: PickupSlot[] = [];
  for (let m = 8 * 60; m <= close * 60 - 30; m += 30) {
    const time = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    if (isToday && m < earliest) slots.push({ time, available: false, reason: "past" });
    else if (slotRules.closed.has(`${day.value}|${time}`)) slots.push({ time, available: false, reason: "closed" });
    else if (isFull(day.value, time)) slots.push({ time, available: false, reason: "full" });
    else slots.push({ time, available: true });
  }
  return slots;
}

/** First bookable slot across the next three days. */
export function nextAvailable(now = new Date()) {
  for (const day of pickupDays(now)) {
    const slot = pickupSlots(day, now).find((s) => s.available);
    if (slot) return { day, slot };
  }
  return null;
}
