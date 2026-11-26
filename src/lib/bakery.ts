/**
 * The bakery's side of the data (admin). In this prototype it lives in the same
 * browser store as the shop, so a change in /admin shows up in the shop at once
 * — even in another tab (see the `storage` listener in lib/store.tsx).
 *
 * A real system would keep all of this on a server.
 */
import { products, type Allergen, type Product, type ProductBadge, type ProductCategory, type ProductTag } from "@/data/products";
import { SHOP } from "@/data/site";
import type { CartLineWithProduct, PickupOrder } from "@/lib/store";
import type { Stage } from "@/lib/orderStatus";

export type DayHours = [open: number, close: number];

export type AdminState = {
  /** Loaves left on the shelf today (overrides the catalogue). */
  stock: Record<string, number>;
  price: Record<string, number>;
  hidden: string[];
  /** Walk-in loaves planned for tomorrow's bake (on top of pre-orders). */
  shelf: Record<string, number>;
  hours: { weekdays: DayHours; saturday: DayHours; sunday: DayHours };
  /** Max orders per 30-minute pickup slot. */
  capacity: number;
  /** Closed slots, "YYYY-MM-DD|HH:MM". */
  closed: string[];
  /** Status of demo orders from other customers, set on the board. */
  seedStatus: Record<string, Stage>;
  /** Demo orders cancelled by the bakery: key → reason. */
  seedCancel: Record<string, string>;
  /** Demo orders marked as not collected. */
  seedNoShow: string[];
  /** Orders added with "Simulate a new order" (demo). */
  extra: PickupOrder[];
  /** Content: the bakery's edits to each bread's text and badge (Content screen). */
  content: Record<string, BreadContent>;
  /** Content: a short notice shown at the top of every shop page. */
  announcement: { text: string; on: boolean };
  /** Content: editable page text. Empty = the original copy. */
  pages: { heroText: string };
  /** Content: the FAQ list. null = the original questions. */
  faqs: FaqItem[] | null;
  /** Content: breads the bakery added (not in the original catalogue). */
  newBreads: NewBread[];
  /** Content: shop details. Empty fields = the original. */
  shop: ShopDetails;
};

export type ShopDetails = { phone?: string; email?: string; street?: string; city?: string };

/** A bread added in Bakery view → Content. Ids start with "new-". */
export type NewBread = {
  id: string;
  slug: string;
  name: string;
  descriptor: string;
  category: ProductCategory;
  price: number;
  weight: string;
  stock: number;
  image: string;
  longDescription: string;
  badge: ProductBadge | null;
  tags: ProductTag[];
  ingredients: string;
  allergens: Allergen[];
  mayContain: Allergen[];
};

/** An FAQ entry the bakery can edit. */
export type FaqItem = { id: string; q: string; a: string; hidden?: boolean };

/** What the bakery can rewrite on a bread. `badge: null` = no badge. */
export type BreadContent = {
  name?: string;
  descriptor?: string;
  weight?: string;
  longDescription?: string;
  badge?: ProductBadge | null;
  /** Labels such as Vegan or Organic. */
  tags?: ProductTag[];
  /** Main photo, replaced by the bakery (a data URL in this demo). */
  image?: string;
  ingredients?: string;
  allergens?: Allergen[];
  mayContain?: Allergen[];
};

export const HERO_TEXT = "Slow-fermented sourdough, traditional recipes, baked fresh every morning.";

/* ----- Catalogue defaults, captured once so "Reset demo" can restore them ----- */
export const BASE = Object.fromEntries(
  products.map((p) => [
    p.id,
    {
      stock: p.stock,
      price: p.price,
      name: p.name,
      descriptor: p.descriptor,
      weight: p.weight,
      longDescription: p.longDescription,
      badge: p.badge ?? null,
      tags: [...p.tags],
      image: p.image,
      gallery: [...p.gallery],
      ingredients: p.ingredients,
      allergens: [...p.allergens],
      mayContain: [...p.mayContain],
    },
  ]),
) as Record<string, BaseBread>;

type BaseBread = {
  stock: number;
  price: number;
  name: string;
  descriptor: string;
  weight: string;
  longDescription: string;
  badge: ProductBadge | null;
  tags: ProductTag[];
  image: string;
  gallery: string[];
  ingredients: string;
  allergens: Allergen[];
  mayContain: Allergen[];
};

const ORIGINAL_IDS = new Set(products.map((p) => p.id));
const SHOP_BASE = { phone: SHOP.phone, email: SHOP.email, street: SHOP.street, city: SHOP.city };

/** A full catalogue entry for a bread added in Bakery view. */
function breadFromNew(n: NewBread): Product {
  return {
    id: n.id,
    slug: n.slug,
    name: n.name,
    descriptor: n.descriptor,
    category: n.category,
    description: n.longDescription.split(". ")[0] || n.descriptor,
    longDescription: n.longDescription,
    taste: { sour: 3, crumb: 3 },
    price: n.price,
    unit: "per loaf",
    weight: n.weight,
    image: n.image,
    gallery: [n.image],
    rating: 0,
    reviewCount: 0,
    tags: n.tags,
    badge: n.badge ?? undefined,
    bakedAt: "7:00",
    stock: n.stock,
    ingredients: n.ingredients,
    allergens: n.allergens,
    mayContain: n.mayContain,
    storage: "Keep cut-side down on a board or in a linen bag for 3–5 days. Freeze sliced and toast from frozen.",
  };
}

export const DEFAULT_ADMIN: AdminState = {
  stock: {},
  price: {},
  hidden: [],
  shelf: {},
  hours: { weekdays: [7, 18], saturday: [7, 16], sunday: [8, 14] },
  capacity: 5,
  closed: [],
  seedStatus: {},
  seedCancel: {},
  seedNoShow: [],
  extra: [],
  content: {},
  announcement: { text: "", on: false },
  pages: { heroText: "" },
  faqs: null,
  newBreads: [],
  shop: {},
};

const pad = (n: number) => String(n).padStart(2, "0");
export const dateValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = (h: number) => `${pad(h)}:00`;

/* ----- Slot rules read by lib/pickup.ts ----- */
type SlotRules = { capacity: number; closed: Set<string>; load: (date: string, time: string) => number };
export const slotRules: SlotRules = { capacity: DEFAULT_ADMIN.capacity, closed: new Set(), load: () => 0 };

/**
 * Apply the bakery's settings to the shared catalogue, hours and slot rules.
 * Called by the store whenever its state changes (cheap: a few small loops).
 */
export function applyBakery(admin: AdminState | undefined, realOrders: PickupOrder[]) {
  const a = { ...DEFAULT_ADMIN, ...admin };
  // Breads added by the bakery: add new ones, refresh edited ones, drop deleted ones.
  const added = new Map(a.newBreads.map((n) => [n.id, n]));
  for (let i = products.length - 1; i >= 0; i--) {
    const id = products[i].id;
    if (!ORIGINAL_IDS.has(id) && !added.has(id)) {
      products.splice(i, 1);
      delete BASE[id];
    }
  }
  for (const n of a.newBreads) {
    const fresh = breadFromNew(n);
    const at = products.findIndex((p) => p.id === n.id);
    if (at === -1) products.push(fresh);
    else Object.assign(products[at], fresh);
    BASE[n.id] = {
      stock: n.stock,
      price: n.price,
      name: n.name,
      descriptor: n.descriptor,
      weight: n.weight,
      longDescription: n.longDescription,
      badge: n.badge,
      tags: n.tags,
      image: n.image,
      gallery: [n.image],
      ingredients: n.ingredients,
      allergens: n.allergens,
      mayContain: n.mayContain,
    };
  }
  for (const p of products) {
    p.stock = a.stock[p.id] ?? BASE[p.id].stock;
    p.price = a.price[p.id] ?? BASE[p.id].price;
    p.hidden = a.hidden.includes(p.id);
    const b = BASE[p.id];
    const c = a.content[p.id] ?? {};
    p.name = c.name || b.name;
    p.descriptor = c.descriptor || b.descriptor;
    p.weight = c.weight || b.weight;
    p.longDescription = c.longDescription || b.longDescription;
    const badge = c.badge === undefined ? b.badge : c.badge;
    p.badge = badge ?? undefined;
    p.tags = c.tags ?? b.tags;
    p.image = c.image || b.image;
    p.gallery = c.image ? [c.image, ...b.gallery.slice(1)] : b.gallery;
    p.ingredients = c.ingredients || b.ingredients;
    p.allergens = c.allergens ?? b.allergens;
    p.mayContain = c.mayContain ?? b.mayContain;
  }
  // Shop details (footer, Visit, Contact, checkout…)
  const shop = { ...SHOP_BASE, ...Object.fromEntries(Object.entries(a.shop).filter(([, v]) => v && v.trim())) };
  SHOP.phone = shop.phone;
  SHOP.phoneHref = `tel:${shop.phone.replace(/[^+\d]/g, "")}`;
  SHOP.email = shop.email;
  SHOP.street = shop.street;
  SHOP.city = shop.city;
  SHOP.address = `${shop.street}, ${shop.city}`;
  SHOP.mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.street} ${shop.city}`)}`;
  const groups: [number, DayHours][] = [
    [0, a.hours.weekdays],
    [1, a.hours.saturday],
    [2, a.hours.sunday],
  ];
  for (const [i, [open, close]] of groups) {
    const h = SHOP.hours[i];
    h.open = open;
    h.close = close;
    // Weekdays: pickup shelf stays open until 19:00 (or closing, if later)
    h.pickupUntil = i === 0 ? Math.max(close, 19) : close;
    h.time = `${hhmm(open)} – ${hhmm(close)}`;
  }
  slotRules.capacity = a.capacity;
  slotRules.closed = new Set(a.closed);
  slotRules.load = (date, time) =>
    seedOrders(date).filter((o) => o.slot === time && !a.seedCancel[`${date}|${o.number}`]).length +
    a.extra.filter((o) => o.date === date && o.slot === time && !a.seedCancel[`${date}|${o.number}`]).length +
    realOrders.filter((o) => !o.cancelledAt && o.date === date && o.slot === time).length;
}

/* ----- Demo orders from other customers, stable per day ----- */
const NAMES = [
  "Anna B.", "Lukas H.", "Mia S.", "Jonas F.", "Sophie L.", "Felix O.", "Lea M.", "Paul W.", "Emma K.", "Noah R.",
  "Hannah G.", "Ben A.", "Marie D.", "Elias T.", "Lina V.", "Max G.", "Ida P.", "Leon C.", "Greta N.", "Karl E.",
  "Nora J.", "Theo Z.", "Clara M.", "Ole B.",
];

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const cache = new Map<string, PickupOrder[]>();

export function seedOrders(date: string): PickupOrder[] {
  const hit = cache.get(date);
  if (hit) return hit;
  const r = rng(`kk-${date}`);
  const d = new Date(`${date}T12:00:00`);
  const group = d.getDay() === 0 ? DEFAULT_ADMIN.hours.sunday : d.getDay() === 6 ? DEFAULT_ADMIN.hours.saturday : DEFAULT_ADMIN.hours.weekdays;
  const first = Math.max(8, group[0]) * 2;
  const last = group[1] * 2 - 1;
  const count = 16 + Math.floor(r() * 8);
  const catalogue = products;
  const orders: PickupOrder[] = [];
  for (let i = 0; i < count; i++) {
    // morning-heavy pickup times
    const half = first + Math.floor(Math.pow(r(), 1.8) * (last - first + 1));
    const slot = `${pad(Math.floor(half / 2))}:${half % 2 ? "30" : "00"}`;
    const n = 1 + Math.floor(r() * 3);
    const lines: CartLineWithProduct[] = [];
    for (let k = 0; k < n; k++) {
      const product = catalogue[Math.floor(r() * catalogue.length)] as Product;
      if (lines.some((l) => l.productId === product.id)) continue;
      const qty = product.id === "broetchen" ? 1 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2);
      lines.push({ productId: product.id, product, qty, lineTotal: BASE[product.id].price * qty });
    }
    const name = NAMES[Math.floor(r() * NAMES.length)];
    const phone = `+49 15${1 + Math.floor(r() * 9)} ${String(1000 + Math.floor(r() * 9000))} ${String(100 + Math.floor(r() * 900))}`;
    orders.push({
      name,
      email: `${name.split(" ")[0].toLowerCase()}@example.com`,
      phone,
      date,
      slot,
      notes: r() < 0.15 ? "Sliced, please" : "",
      payment: r() < 0.3 ? "at-pickup" : "card",
      number: `KK-${1000 + Math.floor(r() * 8999)}`,
      lines,
      total: lines.reduce((s, l) => s + l.lineTotal, 0),
      placedAt: new Date(`${date}T07:00:00`).toISOString(),
    });
  }
  orders.sort((a, b) => a.slot.localeCompare(b.slot));
  cache.set(date, orders);
  return orders;
}

/** Demo revenue for past days (for the weekly chart). */
export function seedRevenue(date: string) {
  return seedOrders(date).reduce((s, o) => s + o.total, 0) + Math.round(rng(`walkin-${date}`)() * 180 + 220);
}

/** "Simulate a new order" on the board: a believable order for a later slot today (or tomorrow morning). */
export function makeDemoOrder(now: Date, slots: string[]): PickupOrder {
  const nowMin = now.getHours() * 60 + now.getMinutes() + 60;
  const later = slots.filter((t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m >= nowMin;
  });
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const date = later.length ? dateValue(now) : dateValue(tomorrow);
  const slot = later.length ? later[Math.floor(Math.random() * Math.min(4, later.length))] : "08:30";
  const pick = (n: number) => Math.floor(Math.random() * n);
  const visible = products.filter((p) => !p.hidden && p.stock > 0);
  const lines: CartLineWithProduct[] = [];
  for (let k = 0; k < 1 + pick(2); k++) {
    const product = visible[pick(visible.length)] ?? products[0];
    if (lines.some((l) => l.productId === product.id)) continue;
    const qty = 1 + pick(2);
    lines.push({ productId: product.id, product, qty, lineTotal: product.price * qty });
  }
  const name = NAMES[pick(NAMES.length)];
  return {
    name,
    email: `${name.split(" ")[0].toLowerCase()}@example.com`,
    phone: `+49 15${1 + pick(9)} ${1000 + pick(9000)} ${100 + pick(900)}`,
    date,
    slot,
    notes: Math.random() < 0.25 ? "Sliced, please" : "",
    payment: Math.random() < 0.3 ? "at-pickup" : "card",
    number: `KK-${1000 + pick(8999)}`,
    lines,
    total: lines.reduce((s, l) => s + l.lineTotal, 0),
    placedAt: now.toISOString(),
  };
}
