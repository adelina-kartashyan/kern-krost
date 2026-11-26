"use client";

import { useId, useMemo, useState } from "react";
import { ratingStats } from "@/data/reviews";
import { useReviews } from "@/lib/useReviews";
import { MyReview } from "./MyReview";
import type { Product } from "@/data/products";
import { cx } from "@/lib/format";
import { ReviewCard } from "@/components/sections/Reviews";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";
import { Stars } from "@/components/ui/Rating";
import { Star } from "@/components/ui/icons";
import styles from "./ProductReviews.module.css";

type Sort = "newest" | "highest" | "lowest" | "helpful";

const SORTS: { value: Sort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "highest", label: "Highest rated" },
  { value: "lowest", label: "Lowest rated" },
  { value: "helpful", label: "Most helpful" },
];

const PAGE = 4;

export function ProductReviews({ product }: { product: Product }) {
  const { all: everything, bought } = useReviews();
  const all = useMemo(() => everything.filter((r) => r.productId === product.id), [everything, product.id]);
  const mine = all.find((r) => r.mine);
  const stats = useMemo(() => ratingStats(all), [all]);
  const [stars, setStars] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>("newest");
  const [shown, setShown] = useState(PAGE);
  const sortId = useId();

  const list = useMemo(() => {
    // The visitor's own review sits in its own box above the list
    const others = all.filter((r) => !r.mine);
    const filtered = stars ? others.filter((r) => r.rating === stars) : others;
    const byDate = (a: { date: string }, b: { date: string }) => b.date.localeCompare(a.date);
    return [...filtered].sort((a, b) => {
      if (sort === "highest") return b.rating - a.rating || byDate(a, b);
      if (sort === "lowest") return a.rating - b.rating || byDate(a, b);
      if (sort === "helpful") return b.helpful - a.helpful || byDate(a, b);
      return byDate(a, b);
    });
  }, [all, stars, sort]);

  const visible = list.slice(0, shown);

  const pickStars = (n: number) => {
    setStars((cur) => (cur === n ? null : n));
    setShown(PAGE);
  };

  if (all.length === 0) return null;

  return (
    <section id="reviews" className={styles.section} aria-labelledby="product-reviews-title">
      <aside className={styles.summary}>
        <h2 id="product-reviews-title" className={cx(styles.title, "t-heading-h6")}>
          Customer reviews
        </h2>
        <div className={styles.score}>
          <span className={cx(styles.average, "t-numeric-xxlg")}>{stats.average.toFixed(1)}</span>
          <div className={styles.scoreMeta}>
            <Stars value={stats.average} size={20} />
            <span className={cx(styles.based, "t-label-md")}>
              Based on {stats.total} {stats.total === 1 ? "review" : "reviews"}
            </span>
          </div>
        </div>

        <p className={cx(styles.hint, "t-label-sm")}>Tap a row to filter</p>
        <ul className={styles.bars}>
          {stats.distribution.map((d) => (
            <li key={d.stars}>
              <button
                type="button"
                className={cx(styles.barRow, stars === d.stars && styles.barRowActive)}
                aria-pressed={stars === d.stars}
                disabled={d.count === 0}
                aria-label={`${d.stars} stars: ${d.count} ${d.count === 1 ? "review" : "reviews"}${stars === d.stars ? " (filter on)" : ""}`}
                onClick={() => pickStars(d.stars)}
              >
                <span className={cx(styles.barLabel, "t-label-sm")}>
                  {d.stars}
                  <Star size={14} />
                </span>
                <span className={styles.track} aria-hidden="true">
                  <span className={styles.fill} style={{ width: `${d.percent}%` }} />
                </span>
                <span className={cx(styles.count, "t-label-sm")}>{d.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <div className={styles.main}>
        <MyReview product={product} review={mine} bought={bought.includes(product.id)} />
        <div className={styles.toolbar}>
          <p className={cx(styles.showing, "t-label-md")} aria-live="polite">
            {stars ? (
              <>
                {list.length} {stars}-star {list.length === 1 ? "review" : "reviews"}
                <button type="button" className={cx(styles.clear, "t-label-sm")} onClick={() => pickStars(stars)}>
                  Clear filter <span aria-hidden="true">✕</span>
                </button>
              </>
            ) : (
              <>
                {list.length} {list.length === 1 ? "review" : "reviews"}
              </>
            )}
          </p>

          <div className={styles.sort}>
            <span className="t-label-md" aria-hidden="true">
              Sort by
            </span>
            <Select
              id={sortId}
              size="sm"
              ariaLabel="Sort reviews by"
              value={sort}
              onChange={(v) => {
                setSort(v as Sort);
                setShown(PAGE);
              }}
              options={SORTS}
              className={styles.sortSelect}
            />
          </div>
        </div>

        <ul className={styles.list} aria-label={`Reviews of ${product.name}`}>
          {visible.map((r, i) => (
            <li key={r.id} className={styles.item}>
              <ReviewCard review={r} showProduct={false} position={i} />
            </li>
          ))}
        </ul>

        {list.length > PAGE && (
          <div className={styles.more}>
            {shown < list.length ? (
              <Button variant="secondary" width={300} onClick={() => setShown((n) => n + PAGE)}>
                Show more reviews ({list.length - shown})
              </Button>
            ) : (
              <Button variant="secondary" width={300} onClick={() => setShown(PAGE)}>
                Show fewer reviews
              </Button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
