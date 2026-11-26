"use client";

import { useEffect, useState } from "react";
import { nextAvailable } from "@/lib/pickup";
import { useStore } from "@/lib/store";
import { AdvisorButton } from "@/components/advisor/AdvisorPanel";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ArrowRight } from "@/components/ui/icons";
import styles from "./BakedToday.module.css";

/** Static grid of today's breads (was a 3-at-a-time carousel). */
export function BakedToday() {
  const { shopProducts } = useStore();
  const bakedToday = shopProducts.slice(0, 6);
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    const n = nextAvailable();
    setNext(n ? `${n.day.short} ${n.slot.time}` : null);
  }, []);

  return (
    <section id="baked-today" className={styles.section} aria-labelledby="baked-today-title">
      <SectionHeader
        id="baked-today-title"
        title="Baked Today"
        subtitle={`Out of the oven at 6 am${next ? ` · Next free pickup: ${next}` : ""}`}
      >
        <AdvisorButton label="Not sure? Help me choose" />
      </SectionHeader>
      <div className={styles.grid}>
        {bakedToday.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      <div className={styles.actions}>
        <Button variant="secondary" href="/bread" width={349} iconRight={<ArrowRight size={24} />}>
          See all bread
        </Button>
      </div>
    </section>
  );
}
