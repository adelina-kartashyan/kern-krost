/**
 * "Help me choose" — a rule-based bread advisor.
 *
 * It only recommends from real site data (allergens, tags, today's stock),
 * so it can never invent an ingredient or promise a loaf that's sold out.
 * The same `advise()` contract could later be backed by an LLM (e.g. the
 * Claude API) that is given this data as context.
 */
import { products, stockStatus, type Product } from "@/data/products";

export type Need =
  // What it's for
  | "breakfast"
  | "sandwiches"
  | "soup"
  | "cheese"
  | "sweet"
  | "kids"
  | "party"
  // Taste
  | "mild"
  | "tangy"
  | "hearty"
  // Diet
  | "vegan"
  | "no-sesame"
  | "no-dairy-egg"
  | "nut-allergy"
  | "organic"
  | "keeps";

export const NEED_GROUPS: { title: string; needs: { id: Need; label: string }[] }[] = [
  {
    title: "What's it for?",
    needs: [
      { id: "breakfast", label: "Breakfast" },
      { id: "sandwiches", label: "Sandwiches" },
      { id: "soup", label: "With soup" },
      { id: "cheese", label: "Cheese & cold cuts" },
      { id: "party", label: "Dinner party" },
      { id: "kids", label: "For kids" },
      { id: "sweet", label: "Something sweet" },
    ],
  },
  {
    title: "Taste",
    needs: [
      { id: "mild", label: "Mild" },
      { id: "tangy", label: "Tangy" },
      { id: "hearty", label: "Hearty" },
    ],
  },
  {
    title: "Good to know",
    needs: [
      { id: "vegan", label: "Vegan" },
      { id: "no-sesame", label: "No sesame" },
      { id: "no-dairy-egg", label: "No milk or eggs" },
      { id: "nut-allergy", label: "Nut allergy" },
      { id: "organic", label: "Organic" },
      { id: "keeps", label: "Keeps for days" },
    ],
  },
];

export const NEED_LABEL = Object.fromEntries(NEED_GROUPS.flatMap((g) => g.needs.map((n) => [n.id, n.label]))) as Record<Need, string>;

type Profile = {
  uses: Partial<Record<Need, string>>; // need → why it fits
  taste: "mild" | "tangy" | "hearty" | "sweet";
  keepsDays: number;
  pairsWith: string[];
  orderedWith: string[];
};

/** Baker's notes per bread — the knowledge a shop assistant would have. */
export const PROFILES: Record<string, Profile> = {
  sauerteigbrot: {
    uses: {
      party: "a showpiece crust that looks great on the table",
      cheese: "its tang cuts through rich cheese",
      soup: "the sturdy crust holds up when dunked",
      breakfast: "toasts beautifully with butter and salt",
    },
    taste: "tangy",
    keepsDays: 4,
    pairsWith: ["Salted butter", "Aged cheese", "Olive oil", "Tomato soup"],
    orderedWith: ["broetchen", "zimtschnecken", "roggenbrot"],
  },
  broetchen: {
    uses: {
      breakfast: "crisp rolls that are still warm at an 8:00 pickup",
      kids: "small, soft inside and a favourite with children",
      sandwiches: "the classic German roll for quick sandwiches",
      party: "easy to share for a brunch table",
    },
    taste: "mild",
    keepsDays: 1,
    pairsWith: ["Jam", "Butter", "Ham & cheese", "Soft-boiled eggs"],
    orderedWith: ["zimtschnecken", "sauerteigbrot", "dinkelbrot"],
  },
  vollkornbrot: {
    uses: {
      breakfast: "dense and filling — keeps you going until lunch",
      cheese: "rich whole grain with cream cheese or hard cheese",
      keeps: "stays moist for about a week",
    },
    taste: "hearty",
    keepsDays: 7,
    pairsWith: ["Cream cheese", "Honey", "Smoked salmon", "Avocado"],
    orderedWith: ["roggenbrot", "seeded-sourdough", "broetchen"],
  },
  "seeded-sourdough": {
    uses: {
      sandwiches: "sturdy slices that don't go soggy",
      breakfast: "crunchy seeds, great toasted with avocado",
      soup: "nutty crust that stands up to soup",
    },
    taste: "hearty",
    keepsDays: 4,
    pairsWith: ["Avocado", "Hummus", "Goat cheese", "Lentil soup"],
    orderedWith: ["sauerteigbrot", "vollkornbrot", "kuerbisbrot"],
  },
  roggenbrot: {
    uses: {
      cheese: "the Bavarian classic for cheese and cold cuts",
      soup: "dark and robust next to a stew",
      keeps: "rye stays fresh for 5–6 days",
      sandwiches: "slices thin for open sandwiches",
    },
    taste: "tangy",
    keepsDays: 6,
    pairsWith: ["Cold cuts", "Radishes & butter", "Obatzda", "Goulash"],
    orderedWith: ["vollkornbrot", "sauerteigbrot", "broetchen"],
  },
  dinkelbrot: {
    uses: {
      sandwiches: "soft crumb that's easy to slice for lunchboxes",
      kids: "milder than our other sourdoughs — children like it",
      breakfast: "gently sweet, lovely with jam",
    },
    taste: "mild",
    keepsDays: 3,
    pairsWith: ["Jam", "Turkey & salad", "Peanut butter", "Butter"],
    orderedWith: ["broetchen", "zimtschnecken", "sauerteigbrot"],
  },
  zimtschnecken: {
    uses: {
      sweet: "brown butter and cardamom, not too sugary",
      kids: "a weekend treat kids ask for",
      party: "easy to share for brunch or coffee",
      breakfast: "best warm with coffee",
    },
    taste: "sweet",
    keepsDays: 1,
    pairsWith: ["Coffee", "Hot chocolate", "Whipped cream"],
    orderedWith: ["broetchen", "dinkelbrot", "sauerteigbrot"],
  },
  kuerbisbrot: {
    uses: {
      soup: "made for autumn soups",
      party: "a bright orange crumb guests ask about",
      sweet: "naturally a little sweet from roasted pumpkin",
    },
    taste: "mild",
    keepsDays: 3,
    pairsWith: ["Pumpkin soup", "Goat cheese", "Butter & honey"],
    orderedWith: ["seeded-sourdough", "sauerteigbrot", "dinkelbrot"],
  },
};

const OCCASIONS: Need[] = ["breakfast", "sandwiches", "soup", "cheese", "sweet", "kids", "party"];
const TASTES: Need[] = ["mild", "tangy", "hearty"];

/** Free text → needs. Simple keyword matching, forgiving of typos in common words. */
const KEYWORDS: [RegExp, Need][] = [
  [/breakfast|morning|brunch|fr[uü]hst[uü]ck/i, "breakfast"],
  [/sandwich|lunch ?box|lunch|toast(ie)?s?\b/i, "sandwiches"],
  [/soup|stew|goulash|chili/i, "soup"],
  [/chees|cold cut|charcuterie|salami|ham\b|board/i, "cheese"],
  [/sweet|treat|dessert|cinnamon|cake|coffee/i, "sweet"],
  [/kid|child|toddler|son\b|daughter|picky/i, "kids"],
  [/party|guests|dinner|friends|host|impress|gift/i, "party"],
  [/mild|soft|not (too )?sour|gentle|light/i, "mild"],
  [/tang|sour(?!.*not)|sharp/i, "tangy"],
  [/heart|filling|dense|whole ?grain|rye|healthy|fib(re|er)/i, "hearty"],
  [/vegan|plant/i, "vegan"],
  [/sesame/i, "no-sesame"],
  [/dairy|lactose|milk|egg/i, "no-dairy-egg"],
  [/nut/i, "nut-allergy"],
  [/organic|bio\b/i, "organic"],
  [/keep|last|week|freez|stay fresh/i, "keeps"],
];

export function parseNeeds(text: string): Need[] {
  const found = new Set<Need>();
  for (const [re, need] of KEYWORDS) if (re.test(text)) found.add(need);
  return [...found];
}

export type Pick = {
  product: Product;
  reasons: string[];
  warning?: string;
  score: number;
};

export type Advice = {
  picks: Pick[];
  notes: string[];
};

export function advise(needs: Need[], inCart: (id: string) => number = () => 0): Advice {
  const notes: string[] = [];
  const has = (n: Need) => needs.includes(n);

  if (has("nut-allergy")) {
    notes.push(
      "Everything is baked in one kitchen that also handles nuts, so we can't promise any bread is nut-free. If the allergy is severe, please call us before ordering.",
    );
  }

  const candidates = products.filter((p) => {
    if (p.hidden || !PROFILES[p.id]) return false; // new breads have no advisor profile yet
    if (has("vegan") && !p.tags.includes("vegan")) return false;
    if (has("organic") && !p.tags.includes("organic")) return false;
    if (has("no-sesame") && p.allergens.includes("sesame")) return false;
    if (has("no-dairy-egg") && (p.allergens.includes("milk") || p.allergens.includes("eggs"))) return false;
    return true;
  });

  const scored: Pick[] = candidates.map((product) => {
    const profile = PROFILES[product.id];
    const reasons: string[] = [];
    let score = product.rating * 0.3;

    for (const need of OCCASIONS) {
      if (!has(need)) continue;
      const why = profile.uses[need];
      if (why) {
        score += 3;
        reasons.push(why.charAt(0).toUpperCase() + why.slice(1));
      }
    }
    for (const need of TASTES) {
      if (!has(need)) continue;
      if (profile.taste === need) {
        score += 2;
        reasons.push(`${NEED_LABEL[need]} in flavour`);
      } else if (profile.taste === "sweet" || (need === "mild" && profile.taste !== "mild")) {
        score -= 1.5;
      }
    }
    if (has("keeps")) {
      if (profile.keepsDays >= 5) {
        score += 2;
        reasons.push(`Keeps for about ${profile.keepsDays} days`);
      } else if (profile.keepsDays <= 1) score -= 2;
    }
    if (has("sweet") && profile.taste !== "sweet" && !profile.uses.sweet) score -= 2;
    if (!has("sweet") && profile.taste === "sweet" && needs.some((n) => n !== "kids" && n !== "party" && n !== "breakfast")) score -= 1;
    if (has("vegan")) reasons.push("Vegan");
    if (has("organic")) reasons.push("Organic flour");
    if (has("no-sesame")) reasons.push("No sesame in the recipe");
    if (has("no-dairy-egg")) reasons.push("No milk or eggs in the recipe");

    const stock = stockStatus(product, inCart(product.id));
    let warning: string | undefined;
    if (stock.state === "out") {
      score -= 100;
      warning = "Sold out today — back tomorrow morning";
    } else if (stock.state === "low") {
      warning = `Only ${stock.left} left today — pick an early slot`;
    }
    if (product.badge === "most-loved") score += 0.4;

    return { product, reasons, warning, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const available = scored.filter((p) => p.score > -50);
  const picks = available.filter((p) => p.reasons.length > 0 || needs.length === 0).slice(0, 3);
  const fallback = picks.length ? picks : available.slice(0, 3);

  const soldOutFit = scored.find((p) => p.score <= -50 && p.reasons.length > 1);
  if (soldOutFit) notes.push(`${soldOutFit.product.name} would also be a good fit, but sold out today. Back tomorrow morning.`);

  if (candidates.length === 0) notes.push("Nothing matches all of that today. Try removing one option.");
  else if (!picks.length && needs.length) notes.push("No exact match, so here are the closest breads we have today.");

  if (has("no-sesame") || has("no-dairy-egg")) {
    notes.push("Recipes are free of what you chose, but our shared kitchen means traces are possible. Check “May contain” on each bread.");
  }

  return { picks: fallback, notes };
}
