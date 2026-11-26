import type { ReactNode } from "react";

/** Shop details used across the site — the single source for address and hours. */
export const SHOP = {
  name: "Kern & Krost Bakery",
  street: "Ludwigstraße 25",
  city: "80333 Munich, Germany",
  address: "Ludwigstraße 25, 80333 Munich, Germany",
  phone: "+49 89 2456 7810",
  phoneHref: "tel:+498924567810",
  email: "hello@kernandkrost.com",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Ludwigstra%C3%9Fe+25+80333+M%C3%BCnchen",
  /** Opening hours. `open`/`close` are 24h hours, keyed by JS weekday (0 = Sunday). */
  hours: [
    { days: "Mon – Fri", long: "Monday – Friday", time: "07:00 – 18:00", weekdays: [1, 2, 3, 4, 5], open: 7, close: 18, pickupUntil: 19 },
    { days: "Saturday", long: "Saturday", time: "07:00 – 16:00", weekdays: [6], open: 7, close: 16, pickupUntil: 16 },
    { days: "Sunday", long: "Sunday", time: "08:00 – 14:00", weekdays: [0], open: 8, close: 14, pickupUntil: 14 },
  ],
  gettingThere: [
    { title: "By U-Bahn / S-Bahn", text: "Marienplatz station, 4 minutes on foot via Theatinerstraße." },
    { title: "By bike", text: "Bike racks right outside the shop window on Ludwigstraße." },
    { title: "By car", text: "Short-stay parking in the Salvatorgarage, 5 minutes away." },
  ],
  social: {
    instagram: "https://instagram.com",
    facebook: "https://facebook.com",
    youtube: "https://youtube.com",
    pinterest: "https://pinterest.com",
  },
};

/**
 * Reserved bags can be collected from the pickup shelf after the shop closes:
 * on weekdays until 19:00, so people can come after work (user interviews, Nov 2026).
 */
export function pickupUntilFor(weekday: number) {
  const h = hoursFor(weekday);
  return Math.max(h.close, h.pickupUntil ?? h.close);
}

/** "Pickup until 19:00" when the pickup shelf stays open after closing, otherwise null. */
export function pickupNote(h: { close: number; pickupUntil?: number }) {
  return h.pickupUntil && h.pickupUntil > h.close ? `Pickup until ${String(h.pickupUntil).padStart(2, "0")}:00` : null;
}

export function hoursFor(weekday: number) {
  return SHOP.hours.find((h) => h.weekdays.includes(weekday)) ?? SHOP.hours[0];
}

export type Faq = { q: string; a: ReactNode };

export const FAQS: Faq[] = [
  {
    q: "How does pickup work?",
    a: "Choose your bread, pick a pickup day and a 30-minute slot, and pay online or at the counter. Your order is bagged with your name on the pickup shelf by the door.",
  },
  {
    q: "How far ahead can I order?",
    a: "Up to three days ahead. Slots open at 08:00 and close 30 minutes before the shop closes. Same-day orders need at least one hour.",
  },
  {
    q: "What happens if a bread sells out?",
    a: "We bake a fixed amount each morning. When a bread is sold out it shows on the site straight away, so you never pay for something we can't give you.",
  },
  {
    q: "How long does your fermentation process take?",
    a: "Every loaf ferments for 24 to 36 hours. Mixing happens the afternoon before; the dough rests overnight in the cold and is shaped and baked from 4 am.",
  },
  {
    q: "Where can I find allergen information?",
    a: "Every product page lists full ingredients, the 14 EU allergens it contains, and nutrition per 100 g. Ask us in the shop if you have a severe allergy — all breads are made in one kitchen.",
  },
  {
    q: "How long does fresh sourdough keep, and how should I store it?",
    a: "Three to five days. Keep it cut-side down on a board or in a linen bag. Freeze sliced bread you won't finish and toast it straight from frozen.",
  },
  {
    q: "What if I'm late for my pickup?",
    a: "No stress. We hold orders on the pickup shelf until it closes that day (19:00 on weekdays). After that, unclaimed bread is donated to a local food bank.",
  },
];
