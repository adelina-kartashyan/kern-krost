"use client";

import { useMemo, useState } from "react";
import { CATEGORIES, type ProductCategory } from "@/data/products";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";
import { AdvisorBanner } from "@/components/advisor/AdvisorPanel";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";
import { ArrowRight } from "@/components/ui/icons";
import styles from "./BreadCollection.module.css";

const INITIAL = 6;

export function BreadCollection() {
  const { shopProducts: products } = useStore();
  const [category, setCategory] = useState<ProductCategory | "all">("all");
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(
    () => (category === "all" ? products : products.filter((p) => p.category === category)),
    [category, products],
  );
  const visible = showAll ? filtered : filtered.slice(0, INITIAL);

  return (
    <div className={page.page}>
      <section className={styles.top}>
        <PageTitle title="Our bread" subtitle="Everything from this morning's bake. Reserve now, collect warm." />
        <AdvisorBanner />
        <div className={styles.filterRow}>
          <div className={styles.filters} role="group" aria-label="Filter by category">
            {CATEGORIES.map((c) => {
              const count = c.id === "all" ? products.length : products.filter((p) => p.category === c.id).length;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={styles.pill}
                  aria-pressed={category === c.id}
                  onClick={() => {
                    setCategory(c.id);
                    setShowAll(false);
                  }}
                >
                  {c.label}
                  <span className={styles.count}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className={styles.results} aria-live="polite">
        {visible.length === 0 ? (
          <p className={cx(styles.empty, "t-body-xmd")}>Nothing in this category today. Check back tomorrow morning.</p>
        ) : (
          <div className={styles.grid}>
            {visible.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        {filtered.length > INITIAL && (
          <div className={page.center}>
            <Button
              variant="secondary"
              width={349}
              iconRight={<ArrowRight size={24} />}
              onClick={() => setShowAll((v) => !v)}
            >
              {showAll ? "Show fewer" : "View all bread"}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
