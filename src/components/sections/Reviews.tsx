"use client";

import type React from "react";
import { useMemo, useState } from "react";
import { avatarAccentAt, ratingStats, reviews as basePicks, timeAgo, type Review } from "@/data/reviews";
import { useReviews } from "@/lib/useReviews";
import { cx } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { ItemChip } from "@/components/ui/Chips";
import { Stars } from "@/components/ui/Rating";
import { ChevronDown, Star, StarLarge, ThumbsUp, Tick } from "@/components/ui/icons";
import styles from "./Reviews.module.css";

/** Reviews shown at first, and how many more each "Show more" adds. */
const INITIAL = 3;
const STEP = 6;

export function Reviews() {
  const { all, mine } = useReviews();
  const ratingSummary = useMemo(() => ratingStats(all), [all]);
  // Hand-picked first, then the visitor's own, then everything else (newest first)
  const reviews = useMemo(() => [...basePicks.slice(0, INITIAL), ...mine, ...basePicks.slice(INITIAL)], [mine]);
  const [count, setCount] = useState(INITIAL);
  const visible = reviews.slice(0, count);
  const allShown = count >= reviews.length;
  const breads = new Set(reviews.map((r) => r.productId)).size;

  return (
    <section className={styles.section} aria-labelledby="reviews-title">
      <header className={styles.header}>
        <p className={cx(styles.eyebrow, "t-label-md-bold")}>What our customers say</p>
        <h2 id="reviews-title" className={cx(styles.title, "t-heading-h5")}>
          Honest bread, honest reviews.
        </h2>
        <p className={cx(styles.sub, "t-body-md")}>
          {ratingSummary.total} reviews across all {breads} breads, from verified pickups.
        </p>
      </header>

      <div className={styles.rating}>
        <RatingSummary ratingSummary={ratingSummary} />

        <ul className={styles.grid} aria-label="Customer reviews" id="review-list">
          {visible.map((r, i) => (
            <li key={r.id} className={styles.cell}>
              <ReviewCard review={r} position={i} />
            </li>
          ))}
        </ul>

        {reviews.length > INITIAL && (
          <div className={styles.more}>
            <p className={cx(styles.moreCount, "t-label-sm")} aria-live="polite">
              Showing {visible.length} of {reviews.length} reviews
            </p>
            <Button
              variant="secondary"
              width={349}
              aria-controls="review-list"
              iconRight={
                <span className={cx(styles.chevron, allShown && styles.chevronUp)}>
                  <ChevronDown size={24} />
                </span>
              }
              onClick={() => setCount((c) => (allShown ? INITIAL : Math.min(reviews.length, c + STEP)))}
            >
              {allShown ? "Show fewer reviews" : `Show ${Math.min(STEP, reviews.length - count)} more reviews`}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

function RatingSummary({ ratingSummary }: { ratingSummary: ReturnType<typeof ratingStats> }) {
  return (
    <div className={styles.summary}>
      <div className={styles.value}>
        <span className={styles.bigStar}>
          <StarLarge size={64} />
        </span>
        <div className={styles.valueText}>
          <span className={cx(styles.average, "t-numeric-xxlg")}>{ratingSummary.average.toFixed(1)}</span>
          <span className={cx(styles.total, "t-label-xmd")}>{ratingSummary.total} reviews</span>
        </div>
      </div>
      <span className={styles.vDivider} aria-hidden="true" />
      <ul className={styles.bars} aria-label="Rating breakdown">
        {ratingSummary.distribution.map((d) => (
          <li key={d.stars} className={styles.barRow}>
            <span className={cx(styles.barLabel, "t-label-sm")}>
              {d.stars}
              <span className={styles.barStar}>
                <Star size={14} />
              </span>
            </span>
            <span className={styles.track} role="img" aria-label={`${d.stars} stars: ${d.count} reviews (${d.percent}%)`}>
              <span className={styles.fill} style={{ width: `${d.percent}%` }} />
            </span>
            <span className={cx(styles.percent, "t-label-sm")}>{d.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const avatarClass = { 1: styles.avatar1, 2: styles.avatar2, 3: styles.avatar3 } as const;

export function ReviewCard({
  review,
  showProduct = true,
  actions,
  position,
}: {
  review: Review;
  showProduct?: boolean;
  /** Place in the list: picks the avatar colour so neighbours never match. */
  position?: number;
  /** Edit / Delete buttons for the visitor's own review. */
  actions?: React.ReactNode;
}) {
  const [voted, setVoted] = useState(false);
  return (
    <article className={cx(styles.card, review.mine && styles.cardMine)}>
      <div className={styles.cardHead}>
        <div className={styles.reviewer}>
          <div className={styles.user}>
            <span className={cx(styles.avatar, avatarClass[position === undefined ? review.avatarAccent : avatarAccentAt(position)], "t-label-md")} aria-hidden="true">
              {review.initials}
            </span>
            <div className={styles.userInfo}>
              <span className={cx(styles.name, "t-label-md")}>
                {review.name}
                {review.mine && <span className={styles.youTag}>You</span>}
              </span>
              <span className={cx(styles.meta, "t-label-sm")} suppressHydrationWarning>
                {review.badge} · {timeAgo(review.date)}
                {review.editedAt ? " · edited" : ""}
              </span>
            </div>
          </div>
          <Stars value={review.rating} />
        </div>
        {showProduct && <ItemChip>{review.product}</ItemChip>}
      </div>
      <blockquote className={cx(styles.text, "t-body-xsm-italic")}>“{review.text}”</blockquote>
      <div className={styles.cardFoot}>
        {actions ?? (
        <button
          type="button"
          className={cx(styles.helpful, "t-label-sm")}
          aria-pressed={voted}
          onClick={() => setVoted((v) => !v)}
        >
          <ThumbsUp size={16} />
          Helpful({review.helpful + (voted ? 1 : 0)})
        </button>
        )}
        {review.verified && (
          <span className={cx(styles.verified, "t-label-sm")}>
            <Tick size={14} />
            Verified purchase
          </span>
        )}
      </div>
    </article>
  );
}
