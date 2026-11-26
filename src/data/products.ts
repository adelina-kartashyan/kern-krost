import { ratingStats, reviewsFor } from "./reviews";
// Placeholder catalogue. Swap for a CMS / Shopify Storefront API later —
// components only depend on the Product type.

export type ProductTag = "vegan" | "gluten-free" | "organic";
export type ProductBadge = "hot" | "most-loved" | "new-arrival";
export type ProductCategory = "sourdough" | "whole-grain" | "seeded" | "sweet" | "seasonal";

/** The 14 EU allergens (Regulation (EU) No 1169/2011, Annex II) that appear in our range. */
export type Allergen =
  | "gluten"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "peanuts"
  | "soy"
  | "milk"
  | "nuts"
  | "celery"
  | "mustard"
  | "sesame"
  | "sulphites"
  | "lupin"
  | "molluscs";

/** In the order of the EU list. */
export const ALLERGEN_LABEL: Record<Allergen, string> = {
  gluten: "Gluten",
  crustaceans: "Crustaceans",
  eggs: "Eggs",
  fish: "Fish",
  peanuts: "Peanuts",
  soy: "Soy",
  milk: "Milk",
  nuts: "Nuts",
  celery: "Celery",
  mustard: "Mustard",
  sesame: "Sesame",
  sulphites: "Sulphites",
  lupin: "Lupin",
  molluscs: "Molluscs",
};

export const CATEGORIES: { id: ProductCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sourdough", label: "Sourdough" },
  { id: "whole-grain", label: "Whole grain" },
  { id: "seeded", label: "Seeded" },
  { id: "sweet", label: "Sweet" },
  { id: "seasonal", label: "Seasonal" },
];

/** Per 100 g. */
export type Nutrition = { kcal: number; fat: number; saturates: number; carbs: number; sugars: number; fibre: number; protein: number; salt: number };

export type Product = {
  /** Hidden from the shop by the bakery (admin). */
  hidden?: boolean;
  id: string;
  slug: string;
  name: string;
  /** Short English descriptor shown under the German name. */
  descriptor: string;
  category: ProductCategory;
  description: string;
  longDescription: string;
  /** How it tastes, 1–5: sour = 1 mild … 5 sour; crumb = 1 soft … 5 firm (interviews: "Is it really sour? Is it soft inside?"). */
  taste: { sour: 1 | 2 | 3 | 4 | 5; crumb: 1 | 2 | 3 | 4 | 5 };
  price: number;
  unit: string;
  weight: string;
  image: string;
  gallery: string[];
  rating: number;
  reviewCount: number;
  tags: ProductTag[];
  badge?: ProductBadge;
  bakedAt: string;
  /** Loaves left from today's bake. 0 = sold out. */
  stock: number;
  ingredients: string;
  /** Allergens the product contains (shown in bold in the ingredients). */
  allergens: Allergen[];
  /** "May contain" cross-contact warning. */
  mayContain: Allergen[];
  /** Missing for breads added in Bakery view until the values are measured. */
  nutrition?: Nutrition;
  storage: string;
};

const SAME_KITCHEN: Allergen[] = ["sesame", "nuts", "milk"];
const STORE_LOAF = "Keep cut-side down on a board or in a linen bag for 3–5 days. Freeze sliced and toast from frozen.";

export const products: Product[] = [
  {
    id: "sauerteigbrot",
    slug: "sauerteigbrot",
    name: "Sauerteigbrot",
    descriptor: "Classic sourdough loaf",
    category: "sourdough",
    description: "Wild-fermented sourdough with an open crumb and a deeply caramelized, crackly crust.",
    longDescription:
      "Our house sourdough. Fermented for 36 hours with our wild starter, shaped by hand and baked on stone until the crust sings when it cools.",
    taste: { sour: 4, crumb: 4 },
    price: 14,
    unit: "per loaf",
    weight: "750 g",
    image: "/images/sauerteigbrot-card.webp",
    gallery: [
      "/images/sauerteigbrot-1.webp",
      "/images/sauerteigbrot-2.webp",
      "/images/sauerteigbrot-3.webp",
    ],
    rating: 4.9,
    reviewCount: 128,
    tags: ["vegan"],
    badge: "hot",
    bakedAt: "6 am",
    stock: 14,
    ingredients: "Organic **wheat** flour (type 1050), water, organic **rye** flour, sea salt, sourdough starter (**rye** flour, water).",
    allergens: ["gluten"],
    mayContain: SAME_KITCHEN,
    nutrition: { kcal: 238, fat: 1.2, saturates: 0.2, carbs: 47, sugars: 1.4, fibre: 4.1, protein: 8.6, salt: 1.3 },
    storage: STORE_LOAF,
  },
  {
    id: "broetchen",
    slug: "broetchen",
    name: "Brötchen",
    descriptor: "Crusty breakfast rolls",
    category: "sourdough",
    description: "Crisp morning rolls, pillowy inside. Best eaten warm, straight from pickup.",
    longDescription:
      "The German breakfast roll done properly: a thin, shattering crust and a soft, airy crumb. Baked fresh every morning in small batches.",
    taste: { sour: 1, crumb: 1 },
    price: 6,
    unit: "bag of 6",
    weight: "360 g",
    image: "/images/broetchen-card.webp",
    gallery: [
      "/images/broetchen-1.webp",
      "/images/broetchen-2.webp",
      "/images/broetchen-3.webp",
    ],
    rating: 4.8,
    reviewCount: 214,
    tags: ["vegan"],
    badge: "most-loved",
    bakedAt: "6 am",
    stock: 3,
    ingredients: "Organic **wheat** flour (type 550), water, sea salt, sourdough starter (**wheat** flour, water), malted **barley** flour.",
    allergens: ["gluten"],
    mayContain: SAME_KITCHEN,
    nutrition: { kcal: 252, fat: 1.1, saturates: 0.2, carbs: 51, sugars: 2.0, fibre: 2.6, protein: 8.9, salt: 1.4 },
    storage: "Best on the day. Revive day-old rolls with 5 minutes in a 200 °C oven.",
  },
  {
    id: "vollkornbrot",
    slug: "vollkornbrot",
    name: "Vollkornbrot",
    descriptor: "Whole grain rye with oats",
    category: "whole-grain",
    description: "Whole grain rye with oats and seeds. Dense, moist and properly filling.",
    longDescription:
      "Stoneground whole rye and wheat with rolled oats on top. Dense and moist, it keeps for days and tastes best thinly sliced with butter.",
    taste: { sour: 3, crumb: 5 },
    price: 13,
    unit: "per loaf",
    weight: "800 g",
    image: "/images/vollkornbrot-card.webp",
    gallery: [
      "/images/vollkornbrot-1.webp",
      "/images/vollkornbrot-2.webp",
      "/images/vollkornbrot-3.webp",
    ],
    rating: 4.6,
    reviewCount: 96,
    tags: ["vegan", "organic"],
    badge: "new-arrival",
    bakedAt: "6 am",
    stock: 9,
    ingredients:
      "Organic wholemeal **rye** flour, water, organic wholemeal **wheat** flour, organic **oat** flakes, sunflower seeds, sea salt, sourdough starter (**rye** flour, water).",
    allergens: ["gluten"],
    mayContain: SAME_KITCHEN,
    nutrition: { kcal: 221, fat: 3.4, saturates: 0.4, carbs: 37, sugars: 1.8, fibre: 8.2, protein: 7.4, salt: 1.2 },
    storage: STORE_LOAF,
  },
  {
    id: "seeded-sourdough",
    slug: "seeded-sourdough",
    name: "Seeded Sourdough",
    descriptor: "Four-seed sourdough",
    category: "seeded",
    description: "Toasted pumpkin, flax, sesame and sunflower seeds folded into our sourdough.",
    longDescription:
      "Packed with toasted pumpkin, organic flax, hulled sesame, and sunflower seeds for an extra nutty crunch, robust aroma and rich rustic texture.",
    taste: { sour: 3, crumb: 3 },
    price: 10,
    unit: "per loaf",
    weight: "800 g",
    image: "/images/seeded-sourdough-card.webp",
    gallery: [
      "/images/seeded-sourdough-1.webp",
      "/images/seeded-sourdough-2.webp",
      "/images/seeded-sourdough-3.webp",
    ],
    rating: 4.8,
    reviewCount: 64,
    tags: ["vegan", "organic"],
    badge: "hot",
    bakedAt: "7 am",
    stock: 11,
    ingredients:
      "Organic **wheat** flour, water, pumpkin seeds, linseed, **sesame** seeds, sunflower seeds, organic **rye** flour, sea salt, sourdough starter.",
    allergens: ["gluten", "sesame"],
    mayContain: ["nuts", "milk"],
    nutrition: { kcal: 276, fat: 8.9, saturates: 1.2, carbs: 38, sugars: 1.5, fibre: 6.4, protein: 10.8, salt: 1.2 },
    storage: STORE_LOAF,
  },
  {
    id: "roggenbrot",
    slug: "roggenbrot",
    name: "Roggenbrot",
    descriptor: "Dark Bavarian rye",
    category: "whole-grain",
    description: "Classic dark rye with caraway. Made for cheese and cold cuts.",
    longDescription:
      "A Bavarian-style rye with a whisper of caraway and coriander. Tangy, dark and sturdy — the bread for a proper Brotzeit.",
    taste: { sour: 4, crumb: 4 },
    price: 11,
    unit: "per loaf",
    weight: "1 kg",
    image: "/images/roggenbrot-card.webp",
    gallery: [
      "/images/roggenbrot-1.webp",
      "/images/roggenbrot-2.webp",
      "/images/roggenbrot-3.webp",
    ],
    rating: 4.7,
    reviewCount: 73,
    tags: ["vegan"],
    bakedAt: "7 am",
    stock: 6,
    ingredients: "Organic **rye** flour, water, organic **wheat** flour, sea salt, caraway, coriander, sourdough starter (**rye** flour, water).",
    allergens: ["gluten"],
    mayContain: SAME_KITCHEN,
    nutrition: { kcal: 214, fat: 1.0, saturates: 0.2, carbs: 42, sugars: 1.9, fibre: 7.1, protein: 6.2, salt: 1.3 },
    storage: STORE_LOAF,
  },
  {
    id: "dinkelbrot",
    slug: "dinkelbrot",
    name: "Dinkelbrot",
    descriptor: "Spelt sourdough",
    category: "sourdough",
    description: "Spelt sourdough with a gentle nutty sweetness and a soft, open crumb.",
    longDescription:
      "Made with 100% stoneground spelt and a long, cool ferment. Lighter than rye, deeper than wheat, and easy on the stomach.",
    taste: { sour: 2, crumb: 2 },
    price: 15,
    unit: "per loaf",
    weight: "750 g",
    image: "/images/dinkelbrot-card.webp",
    gallery: [
      "/images/dinkelbrot-1.webp",
      "/images/dinkelbrot-2.webp",
      "/images/dinkelbrot-3.webp",
    ],
    rating: 4.7,
    reviewCount: 58,
    tags: ["vegan", "organic"],
    bakedAt: "7 am",
    stock: 8,
    ingredients: "Organic **spelt** flour, water, sea salt, sourdough starter (**spelt** flour, water).",
    allergens: ["gluten"],
    mayContain: SAME_KITCHEN,
    nutrition: { kcal: 244, fat: 1.6, saturates: 0.3, carbs: 46, sugars: 1.2, fibre: 4.8, protein: 9.4, salt: 1.2 },
    storage: STORE_LOAF,
  },
  {
    id: "zimtschnecken",
    slug: "zimtschnecken",
    name: "Zimtschnecken",
    descriptor: "Cinnamon buns",
    category: "sweet",
    description: "Soft cinnamon buns with brown butter and a light sourdough tang.",
    longDescription:
      "Laminated sourdough brioche rolled with brown butter, cinnamon and a pinch of cardamom. Baked twice a day — they go fast.",
    taste: { sour: 2, crumb: 1 },
    price: 9,
    unit: "box of 4",
    weight: "400 g",
    image: "/images/zimtschnecken-card.webp",
    gallery: [
      "/images/zimtschnecken-1.webp",
      "/images/zimtschnecken-2.webp",
      "/images/zimtschnecken-3.webp",
    ],
    rating: 4.9,
    reviewCount: 41,
    tags: [],
    badge: "new-arrival",
    bakedAt: "8 am",
    stock: 0,
    ingredients:
      "**Wheat** flour, **butter** (**milk**), whole **milk**, cane sugar, free-range **eggs**, cinnamon, cardamom, sea salt, sourdough starter (**wheat** flour, water), yeast.",
    allergens: ["gluten", "milk", "eggs"],
    mayContain: ["nuts", "sesame"],
    nutrition: { kcal: 362, fat: 14.5, saturates: 8.6, carbs: 49, sugars: 16.0, fibre: 2.0, protein: 7.8, salt: 0.6 },
    storage: "Best on the day. Warm for 5 minutes at 160 °C the next morning.",
  },
  {
    id: "kuerbisbrot",
    slug: "kuerbisbrot",
    name: "Kürbisbrot",
    descriptor: "Autumn pumpkin loaf",
    category: "seasonal",
    description: "Autumn loaf with roasted pumpkin purée and pumpkin seeds. October to December.",
    longDescription:
      "Only from October to December. Roasted Hokkaido pumpkin gives a golden crumb and gentle sweetness; the crust is covered in toasted seeds.",
    taste: { sour: 1, crumb: 2 },
    price: 12,
    unit: "per loaf",
    weight: "700 g",
    image: "/images/kuerbisbrot-card.webp",
    gallery: [
      "/images/kuerbisbrot-1.webp",
      "/images/kuerbisbrot-2.webp",
      "/images/kuerbisbrot-3.webp",
    ],
    rating: 4.6,
    reviewCount: 27,
    tags: ["vegan"],
    bakedAt: "7 am",
    stock: 5,
    ingredients: "Organic **wheat** flour, roasted pumpkin (22%), water, pumpkin seeds, organic **spelt** flour, sea salt, sourdough starter.",
    allergens: ["gluten"],
    mayContain: SAME_KITCHEN,
    nutrition: { kcal: 231, fat: 3.8, saturates: 0.6, carbs: 40, sugars: 3.1, fibre: 4.4, protein: 8.1, salt: 1.1 },
    storage: STORE_LOAF,
  },
];

// Rating and review count come from the written reviews, so every number on the site agrees.
for (const p of products) {
  const stats = ratingStats(reviewsFor(p.id));
  p.rating = stats.average;
  p.reviewCount = stats.total;
}

export const getProduct = (idOrSlug: string) => products.find((p) => p.id === idOrSlug || p.slug === idOrSlug);

/** Breads shown on the home page. */
export const bakedToday = products.slice(0, 6);

export type StockStatus = { state: "in" | "low" | "out"; left: number; label: string };

/** Stock left after what's already in the visitor's basket. */
export function stockStatus(product: Product, inCart = 0): StockStatus {
  const left = Math.max(0, product.stock - inCart);
  if (product.stock === 0) return { state: "out", left: 0, label: "Sold out today · back tomorrow" };
  if (left === 0) return { state: "out", left: 0, label: "All remaining loaves are in your basket" };
  if (left <= 5) return { state: "low", left, label: `Only ${left} left today` };
  return { state: "in", left, label: `Fresh today · baked at ${product.bakedAt}` };
}

/** Plain words for the taste scales, e.g. "Mild · soft crumb". */
export function tasteWords(t: Product["taste"]) {
  const sour = t.sour <= 2 ? "Mild" : t.sour === 3 ? "Gentle tang" : "Sour";
  const crumb = t.crumb <= 2 ? "soft crumb" : t.crumb === 3 ? "medium crumb" : "firm crumb";
  return `${sour} · ${crumb}`;
}
