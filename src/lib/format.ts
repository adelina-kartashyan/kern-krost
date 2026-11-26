/** Prefix for files in /public. Empty in Next.js; "." in the static preview build. */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const asset = (path: string) => (/^(data:|blob:|https?:)/.test(path) ? path : `${BASE}${path}`);

/** Euro prices, English text: "€14", "€6.50" (a German bakery). */
export const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);

/** Pickup slots for today, every 30 minutes between the given hours. */
export function pickupSlots(fromHour = 12, toHour = 18) {
  const slots: string[] = [];
  for (let h = fromHour; h < toHour; h++) {
    for (const m of [0, 30]) {
      slots.push(`${String(h).padStart(2, "0")}:${m === 0 ? "00" : "30"}`);
    }
  }
  return slots;
}

export const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");
