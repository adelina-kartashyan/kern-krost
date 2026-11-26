/**
 * Customer reviews, per bread. Each product's rating and review count
 * are calculated from this list (see products.ts), so filters, counts
 * and averages always agree.
 */
export type Review = {
  id: string;
  productId: string;
  /** Bread name shown on the review chip. */
  product: string;
  name: string;
  initials: string;
  avatarAccent: 1 | 2 | 3;
  /** "Regular customer", "New customer", … */
  badge: string;
  /** ISO date the review was written. */
  date: string;
  rating: 1 | 2 | 3 | 4 | 5;
  text: string;
  helpful: number;
  verified: boolean;
  /** Written by the signed-in visitor (editable). */
  mine?: boolean;
  editedAt?: string;
};

/** Turn the visitor's own reviews into regular reviews, shown under their account name ("Clara S."). */
export function fromMine(
  mine: { id: string; productId: string; rating: Review["rating"]; text: string; date: string; editedAt?: string }[],
  name: string,
  boughtIds: string[],
): Review[] {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const display = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] || "You";
  const initials = (parts[0]?.[0] ?? "Y") + (parts.length > 1 ? parts[parts.length - 1][0] : "");
  return mine.map((r) => ({
    id: r.id,
    productId: r.productId,
    product: NAMES[r.productId] ?? r.productId,
    name: display,
    initials: initials.toUpperCase(),
    avatarAccent: 2,
    badge: boughtIds.includes(r.productId) ? "Regular customer" : "Customer",
    date: r.date,
    rating: r.rating,
    text: r.text,
    helpful: 0,
    verified: boughtIds.includes(r.productId),
    mine: true,
    editedAt: r.editedAt,
  }));
}

type Row = [id: string, name: string, badge: string, date: string, rating: Review["rating"], text: string, helpful: number, verified?: boolean];

const NAMES: Record<string, string> = {
  sauerteigbrot: "Sauerteigbrot",
  broetchen: "Brötchen",
  vollkornbrot: "Vollkornbrot",
  "seeded-sourdough": "Seeded Sourdough",
  roggenbrot: "Roggenbrot",
  dinkelbrot: "Dinkelbrot",
  zimtschnecken: "Zimtschnecken",
  kuerbisbrot: "Kürbisbrot",
};

const R = "Regular customer";
const N = "New customer";

const rows: Record<string, Row[]> = {
  sauerteigbrot: [
    ["r4", "Lena M.", N, "2026-10-14", 5, "Ordered at 7, picked up at 12, still warm. The crust actually crackles. I'm ruined for supermarket bread.", 6],
    ["s2", "Markus T.", R, "2026-10-24", 5, "Proper sour, open crumb, and it still slices well on day three. We buy two every Friday.", 12],
    ["s3", "Julia H.", R, "2026-10-02", 5, "The one loaf my whole family agrees on. Great toasted with butter and salt.", 8],
    ["s4", "Emre Y.", N, "2026-09-21", 4, "Lovely flavour and crust. A bit too sour for my kids, so I'll try the Dinkelbrot next.", 3],
    ["s5", "Clara B.", R, "2026-09-09", 5, "Bought it for a dinner party and three guests asked where it was from.", 5],
    ["s6", "Paul W.", R, "2026-08-27", 5, "Consistently excellent. Pickup takes thirty seconds — the bag is ready with my name on it.", 9],
    ["s7", "Nina R.", N, "2026-08-11", 5, "Dark, blistered crust and a chewy, glossy crumb. Exactly like the sourdough I had in Berlin.", 4],
  ],
  broetchen: [
    ["r1", "Sophie L.", R, "2026-09-29", 5, "My kids refuse to eat rolls from the supermarket anymore. These Brötchen are crisp outside, pillowy inside, and still warm at 8am pickup. That's the whole morning sorted.", 9],
    ["b2", "Thomas G.", R, "2026-10-26", 5, "Real German Brötchen — thin crackly shell, light inside. Book the 8:00 slot, they go fast.", 14],
    ["b3", "Mia S.", N, "2026-10-17", 5, "Six rolls for €6 and they're better than any café around here.", 6],
    ["b4", "Jonas F.", R, "2026-10-05", 4, "Excellent fresh. By the afternoon they soften, so eat them in the morning or crisp them in the oven.", 7],
    ["b5", "Hannah K.", R, "2026-09-14", 5, "Sunday breakfast tradition now. The pickup slots make it easy.", 3],
    ["b6", "Leon P.", N, "2026-08-30", 3, "Tasty, but my 9:30 slot was sold out of Brötchen when I tried to add them. Order the night before.", 5],
    ["b7", "Sara D.", R, "2026-08-19", 5, "Crisp, airy, and not dry. Perfect with jam and cheese.", 2],
  ],
  vollkornbrot: [
    ["r2", "Winston Jones", R, "2026-09-26", 4, "Very filling and fresh. I love the rich flavor and dense texture. A little too dense for sandwiches for my taste, but perfect with cream cheese.", 2],
    ["v2", "Petra L.", R, "2026-10-21", 5, "Hearty and moist, keeps a week in a bread bag. Exactly what I wanted.", 7],
    ["v3", "Ali M.", N, "2026-10-08", 4, "Good whole grain loaf with a nice oat crust. Slices are a bit crumbly when fresh — wait a day.", 4],
    ["v4", "Greta N.", R, "2026-09-18", 5, "Tastes like my grandmother's bread. Dense in the best way.", 6],
    ["v5", "Felix O.", N, "2026-09-03", 4, "Healthy and tasty, but heavier than I expected. Great toasted, less so plain.", 3],
    ["v6", "Ivana C.", R, "2026-08-22", 5, "Keeps me full until lunch. I freeze half and toast slices straight from frozen.", 5],
    ["v7", "Ben A.", N, "2026-08-08", 3, "Too dense and sour for me personally. Well made, just not my style of bread.", 1],
    ["v9", "Lotte K.", R, "2026-10-27", 5, "Picked up this morning — dense, moist, full of oats. Perfect with butter and honey.", 0],
    ["v8", "Ruth E.", R, "2026-07-30", 5, "Best rye-oat loaf in Munich. Fair price for the weight.", 4],
  ],
  "seeded-sourdough": [
    ["e1", "Kai L.", R, "2026-10-23", 5, "So many seeds the crust is basically granola. Toasted with avocado it's perfect.", 10],
    ["e2", "Anna V.", N, "2026-10-11", 5, "Nutty and crunchy without being dry. My new favourite.", 5],
    ["e3", "Marco D.", R, "2026-09-25", 4, "Great flavour. Seeds go everywhere when you slice it — use a board with an edge.", 6],
    ["e4", "Lisa Z.", R, "2026-09-07", 5, "Pumpkin, sunflower, flax, sesame — you can taste each one. Worth the extra dollar.", 3],
    ["e5", "Omar H.", N, "2026-08-24", 5, "Picked up at 7:30 on my way to work, still warm in the car.", 2],
    ["e6", "Eva J.", R, "2026-08-06", 5, "Holds up to soup and sandwiches. Never dry.", 4],
  ],
  roggenbrot: [
    ["r3", "Daniel Smith", R, "2026-10-07", 5, "Authentic rye flavor and excellent quality. The bread is moist, fresh, and pairs perfectly with cheese and cold cuts.", 15],
    ["g2", "Katrin S.", R, "2026-10-19", 5, "Dark, sour, with caraway — tastes like Bavaria. Lasts all week.", 8],
    ["g3", "Michael R.", N, "2026-09-28", 4, "Very good rye. I'd love a version without caraway.", 5],
    ["g4", "Laura P.", R, "2026-09-12", 5, "Thin slices, butter, radishes and salt. That's dinner.", 6],
    ["g5", "Noah B.", N, "2026-08-29", 4, "Authentic and dense. Takes some getting used to if you're used to wheat bread.", 2],
    ["g6", "Ursula F.", R, "2026-08-14", 5, "The real thing. Reminds me of home.", 7],
  ],
  dinkelbrot: [
    ["r5", "Tom Becker", R, "2026-10-07", 4, "Soft, slightly sweet, keeps well for three days. My 9:00 slot was full on Saturday, so book early at weekends.", 4],
    ["d2", "Sophia M.", N, "2026-10-25", 5, "Milder than the sourdough, so my kids love it. Makes great sandwiches.", 6],
    ["d3", "Lukas H.", R, "2026-10-09", 5, "Spelt with a proper sourdough tang. Soft crumb, crisp crust.", 5],
    ["d4", "Elif K.", R, "2026-09-16", 4, "Very nice loaf. I wish it came in a smaller size for two people.", 9],
    ["d5", "Max G.", N, "2026-09-01", 5, "Easier on my stomach than wheat bread, and it tastes great.", 3],
    ["d6", "Johanna W.", R, "2026-08-18", 5, "Our everyday bread. Never disappointing.", 2],
  ],
  zimtschnecken: [
    ["r6", "Aylin K.", R, "2026-08-28", 5, "They sell out by 10 most days, so I reserve them the night before. Worth it — brown butter and cardamom, not too sweet.", 11],
    ["z2", "Moritz L.", R, "2026-10-22", 5, "Sticky, buttery, with cardamom. The best cinnamon buns I've had outside Sweden.", 9],
    ["z3", "Chloé A.", N, "2026-10-12", 5, "Not too sweet, which is exactly how I like them. Gone in a minute.", 4],
    ["z4", "Finn R.", R, "2026-09-20", 4, "Delicious, but sold out twice when I came without ordering. Use the pickup slots!", 8],
    ["z5", "Amira S.", N, "2026-09-05", 5, "Warm from the oven at 8. Bought six, brought home four.", 5],
  ],
  kuerbisbrot: [
    ["k1", "Theresa B.", R, "2026-10-20", 5, "Bright orange crumb, slightly sweet, lovely with soup. I hope it stays past December.", 6],
    ["k2", "Jan V.", N, "2026-10-13", 4, "Moist and flavourful. A little more pumpkin seed on top would be perfect.", 3],
    ["k3", "Paula D.", R, "2026-10-04", 5, "Autumn in a loaf. Toast it and add goat cheese.", 4],
    ["k4", "Simon K.", N, "2026-09-27", 4, "Good seasonal bread. Softer than the other sourdoughs.", 2],
  ],
};

/** Avatar colours by position in a list. 11 steps (not a multiple of 3), so the 3-column grid
 *  never lines the same colour up in a row or a column, and blue sits between the two greens in row 1. */
const AVATAR_PATTERN = [1, 2, 3, 2, 3, 1, 3, 1, 2, 1, 2] as const;
export const avatarAccentAt = (i: number): 1 | 2 | 3 => AVATAR_PATTERN[i % AVATAR_PATTERN.length];

export const productReviews: Review[] = Object.entries(rows).flatMap(([productId, list]) =>
  list.map(([id, name, badge, date, rating, text, helpful, verified = true], i) => ({
    id,
    productId,
    product: NAMES[productId],
    name,
    initials: name
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .replace(/[^A-ZÄÖÜa-zäöü]/g, "")
      .slice(0, 2)
      .toUpperCase(),
    avatarAccent: AVATAR_PATTERN[i % AVATAR_PATTERN.length],
    badge,
    date,
    rating,
    text,
    helpful,
    verified,
  })),
);

export const reviewsFor = (productId: string) => productReviews.filter((r) => r.productId === productId);

export type RatingStats = {
  average: number;
  total: number;
  /** 5 → 1, with count and whole-number percent. */
  distribution: { stars: 1 | 2 | 3 | 4 | 5; count: number; percent: number }[];
};

export function ratingStats(list: Review[]): RatingStats {
  const total = list.length;
  const avg = total ? list.reduce((s, r) => s + r.rating, 0) / total : 0;
  return {
    average: Math.round(avg * 10) / 10,
    total,
    distribution: ([5, 4, 3, 2, 1] as const).map((stars) => {
      const count = list.filter((r) => r.rating === stars).length;
      return { stars, count, percent: total ? Math.round((count / total) * 100) : 0 };
    }),
  };
}

/** Home page: three hand-picked reviews first (a mix of breads), then everything else, newest first. */
const HOME_PICKS = ["r1", "r2", "r3", "r4", "r5", "r6"];
const picks = HOME_PICKS.flatMap((id) => productReviews.find((r) => r.id === id) ?? []);
export const reviews: Review[] = [
  ...picks,
  ...productReviews.filter((r) => !HOME_PICKS.includes(r.id)).sort((a, b) => b.date.localeCompare(a.date)),
];

/** Home summary, calculated from every review on the site, so it always matches the product pages. */
export const ratingSummary: RatingStats = ratingStats(productReviews);

/** "3 weeks ago", "2 months ago" — relative to today. */
export function timeAgo(iso: string, now = new Date()): string {
  const days = Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000));
  if (days < 1) return "today";
  if (days < 2) return "yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const w = Math.floor(days / 7);
    return w === 1 ? "1 week ago" : `${w} weeks ago`;
  }
  if (days < 365) {
    const m = Math.floor(days / 30);
    return m === 1 ? "1 month ago" : `${m} months ago`;
  }
  const y = Math.floor(days / 365);
  return y === 1 ? "1 year ago" : `${y} years ago`;
}
