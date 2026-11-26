/** The people behind each bread (fictional, for the concept). Portraits are hand-drawn illustrations. */
export type Baker = {
  id: string;
  name: string;
  surname: string;
  initials: string;
  role: string;
  years: number;
  /** "who …" — used on product pages: "Shaped by Clara, who …" */
  note: string;
  /** When their shift starts. */
  starts: string;
  /** Their favourite way to eat bread. */
  favourite: string;
  /** A small, human detail. */
  fact: string;
  image: string;
  face: string;
};

export const BAKERS: Record<string, Baker> = {
  clara: {
    id: "clara",
    name: "Clara",
    surname: "Kern",
    initials: "C",
    role: "Co-founder & head baker",
    years: 14,
    note: "feeds 'The Mother', our 10-year-old starter, every evening",
    starts: "3:30 am",
    favourite: "Still-warm Sauerteigbrot with salted butter",
    fact: "Named the starter 'The Mother' and has never missed a feeding.",
    image: "/images/bakers/clara.webp",
    face: "/images/bakers/clara-face.webp",
  },
  thomas: {
    id: "thomas",
    name: "Thomas",
    surname: "Krost",
    initials: "T",
    role: "Co-founder & rye master",
    years: 22,
    note: "has been baking Bavarian rye since he was 16",
    starts: "3:00 am",
    favourite: "Thick-sliced Roggenbrot with Obatzda",
    fact: "Lights the stone oven first. Rye needs the most heat.",
    image: "/images/bakers/thomas.webp",
    face: "/images/bakers/thomas-face.webp",
  },
  lena: {
    id: "lena",
    name: "Lena",
    surname: "Hofmann",
    initials: "L",
    role: "Pastry baker",
    years: 8,
    note: "rolls every Zimtschnecke by hand before sunrise",
    starts: "4:00 am",
    favourite: "A Zimtschnecke straight off the tray. Quality control.",
    fact: "Grows the pumpkins for the Kürbisbrot in her parents' garden.",
    image: "/images/bakers/lena.webp",
    face: "/images/bakers/lena-face.webp",
  },
  jonas: {
    id: "jonas",
    name: "Jonas",
    surname: "Becker",
    initials: "J",
    role: "Baker",
    years: 6,
    note: "shapes 300 Brötchen a morning, and still checks every crust",
    starts: "4:30 am",
    favourite: "Brötchen with butter and honey",
    fact: "Yes, his surname really is an old word for baker.",
    image: "/images/bakers/jonas.webp",
    face: "/images/bakers/jonas-face.webp",
  },
};

/** Display order on Our story: the founders first. */
export const BAKER_ORDER = ["clara", "thomas", "lena", "jonas"] as const;

/** Who shapes which bread. */
export const BAKER_FOR: Record<string, keyof typeof BAKERS> = {
  sauerteigbrot: "clara",
  "seeded-sourdough": "clara",
  dinkelbrot: "clara",
  roggenbrot: "thomas",
  vollkornbrot: "thomas",
  broetchen: "jonas",
  zimtschnecken: "lena",
  kuerbisbrot: "lena",
};
