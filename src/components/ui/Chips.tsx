import type { ProductBadge as Badge, ProductTag } from "@/data/products";
import { cx } from "@/lib/format";
import { Flame, Sparkles } from "./icons";
import styles from "./ui.module.css";

/** Neutral chip, e.g. weight "750g" (Figma "Attribute chips"). */
export function AttributeChip({ children }: { children: string }) {
  return <span className={cx(styles.chip, styles.chipAttribute, "t-label-md")}>{children}</span>;
}

const tagStyle: Record<ProductTag, string> = {
  vegan: styles.chipVegan,
  "gluten-free": styles.chipGlutenFree,
  organic: styles.chipOrganic,
};
const tagLabel: Record<ProductTag, string> = {
  vegan: "Vegan",
  "gluten-free": "Gluten-free",
  organic: "Organic",
};

/** Dietary chip (Figma "Product chips"). */
export function ProductChip({ tag }: { tag: ProductTag }) {
  return <span className={cx(styles.chip, tagStyle[tag], "t-label-md")}>{tagLabel[tag]}</span>;
}

/** Small item chip used on reviews (Figma "ItemBadge"). */
export function ItemChip({ children }: { children: string }) {
  return <span className={cx(styles.chip, styles.chipItem, "t-label-sm")}>{children}</span>;
}

const badgeConfig: Record<Badge, { label: string; className: string; icon: "flame" | "sparkles" }> = {
  hot: { label: "Hot", className: styles.badgeHot, icon: "flame" },
  "most-loved": { label: "Most loved", className: styles.badgeLoved, icon: "flame" },
  "new-arrival": { label: "New arrival", className: styles.badgeNew, icon: "sparkles" },
};

/** Corner ribbon on product cards (Figma "Product Badges"). */
export function ProductBadge({ badge, className }: { badge: Badge; className?: string }) {
  const cfg = badgeConfig[badge];
  return (
    <span className={cx(styles.badge, cfg.className, className)}>
      {cfg.icon === "flame" ? <Flame size={24} /> : <Sparkles size={24} />}
      <span className="t-label-xmd">{cfg.label}</span>
    </span>
  );
}

/** "Fresh today · Baked at 6 am" (Figma "Status Strip"). */
export function StatusStrip({ bakedAt }: { bakedAt: string }) {
  return (
    <span className={cx(styles.status, "t-label-md")}>
      <span className={styles.statusDot} aria-hidden="true" />
      <span>
        Fresh today · <span className={styles.statusSubtle}>Baked at {bakedAt}</span>
      </span>
    </span>
  );
}
