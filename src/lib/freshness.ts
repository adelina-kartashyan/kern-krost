/**
 * "Fresh from the oven" helpers. Everything is derived from each bread's real
 * bake time (`bakedAt`, e.g. "7 am") and the shop's hours, so the copy is always true.
 */
import { hoursFor } from "@/data/site";
import { products, type Product } from "@/data/products";

/** "7 am" → today at 07:00. */
export function bakeTime(product: Pick<Product, "bakedAt">, now: Date): Date {
  const m = product.bakedAt.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  const d = new Date(now);
  if (!m) return d;
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === "pm") h += 12;
  d.setHours(h, Number(m[2] ?? 0), 0, 0);
  return d;
}

export type Freshness =
  | { kind: "baking"; label: string } // before today's bake
  | { kind: "warm"; minutes: number; label: string } // first 3 hours: still warm
  | { kind: "today"; label: string }; // the rest of the day

const WARM_MINUTES = 180;

export function freshness(product: Product, now: Date): Freshness {
  const baked = bakeTime(product, now);
  const mins = Math.floor((now.getTime() - baked.getTime()) / 60_000);
  if (mins < 0) return { kind: "baking", label: `In the oven · ready at ${product.bakedAt}` };
  if (mins < WARM_MINUTES) {
    const ago = mins < 1 ? "just now" : mins < 60 ? `${mins} min ago` : `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min ` : ""}ago`;
    return { kind: "warm", minutes: mins, label: mins < 1 ? "Out of the oven just now" : `Out of the oven ${ago}` };
  }
  return { kind: "today", label: `Fresh today · baked at ${product.bakedAt}` };
}

/** Steam only while a loaf is genuinely warm. */
export const isWarm = (product: Product, now: Date) => freshness(product, now).kind === "warm";

/** Greeting for the hero, honest to the hour and to today's stock. */
/** `short` (optional) replaces `line` on phones, where the badge has less room. */
export function greeting(now: Date): { hello: string; line: string; short?: string } {
  const h = now.getHours() + now.getMinutes() / 60;
  const { open, close } = hoursFor(now.getDay());
  const warm = products.filter((p) => !p.hidden && p.stock > 0 && isWarm(p, now));
  const hello = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  if (h < open) return { hello, line: `The ovens are on. We open at ${String(open).padStart(2, "0")}:00. Reserve now, collect warm.`, short: `Ovens on. We open at ${String(open).padStart(2, "0")}:00.` };
  if (h >= close) return { hello, line: "We're closed for today. Order now for tomorrow morning.", short: "Closed. Order for tomorrow." };
  if (close - h <= 1.5) return { hello, line: "Last loaves of the day. Reserve yours before we close.", short: "Last loaves of the day." };
  if (warm.length) {
    const names = warm.slice(0, 2).map((p) => p.name);
    return { hello, line: `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} still warm from the oven.`, short: `${names[0]} is still warm.` };
  }
  return { hello, line: "Everything on the shelf was baked this morning.", short: "All baked this morning." };
}
