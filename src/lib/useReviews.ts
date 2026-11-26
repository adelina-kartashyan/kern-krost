"use client";

import { useMemo } from "react";
import { fromMine, productReviews, type Review } from "@/data/reviews";
import { useStore } from "@/lib/store";

/**
 * Every review on the site: the bakery's collected reviews plus the ones the
 * signed-in visitor wrote. Ratings and counts are always calculated from this,
 * so editing or deleting your review updates the stars everywhere.
 */
export function useReviews() {
  const { myReviews, account, orders } = useStore();
  const bought = useMemo(
    () => [...new Set(orders.filter((o) => !o.cancelledAt).flatMap((o) => o.lines.map((l) => l.productId)))],
    [orders],
  );
  const mine = useMemo(() => (account ? fromMine(myReviews, account.name || account.email, bought) : []), [myReviews, account, bought]);
  const all: Review[] = useMemo(() => [...mine, ...productReviews], [mine]);
  return { all, mine, bought };
}
