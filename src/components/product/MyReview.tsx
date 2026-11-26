"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/data/products";
import type { Review } from "@/data/reviews";
import { cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import { ReviewCard } from "@/components/sections/Reviews";
import { Button } from "@/components/ui/Button";
import { Star } from "@/components/ui/icons";
import styles from "./MyReview.module.css";

const MIN = 10;
const MAX = 500;
const WORDS = ["", "Not for me", "It was okay", "Good", "Really good", "Loved it"];

/**
 * The visitor's own review of this bread: sign in to write one, then edit or
 * delete it at any time. One review per bread per account.
 */
export function MyReview({ product, review, bought }: { product: Product; review?: Review; bought: boolean }) {
  const { account, myReviews, saveReview, deleteReview, ready } = useStore();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!ready) return null;

  if (!account) {
    return (
      <div className={styles.prompt}>
        <div>
          <p className="t-label-md-bold">Tried the {product.name}?</p>
          <p className={cx(styles.muted, "t-body-xsm")}>Sign in to leave a review. You can change or delete it any time.</p>
        </div>
        <Button variant="secondary" size="medium" href="/account">
          Sign in to review
        </Button>
      </div>
    );
  }

  const own = myReviews.find((r) => r.productId === product.id);

  if (editing || !own) {
    if (!editing && !own) {
      return (
        <div className={styles.prompt}>
          <div>
            <p className="t-label-md-bold">{bought ? `How was your ${product.name}?` : `Tried the ${product.name}?`}</p>
            <p className={cx(styles.muted, "t-body-xsm")}>
              {bought ? "You've ordered it before. " : ""}Your review shows with your first name. You can edit or delete it later.
            </p>
          </div>
          <Button variant="primary" size="medium" onClick={() => setEditing(true)}>
            Write a review
          </Button>
        </div>
      );
    }
    return (
      <ReviewForm
        product={product}
        initial={own ? { rating: own.rating, text: own.text } : undefined}
        onCancel={() => setEditing(false)}
        onSave={(rating, text) => {
          saveReview(product.id, rating, text);
          setEditing(false);
        }}
      />
    );
  }

  return (
    <div className={styles.mine}>
      <p className={cx(styles.mineLabel, "t-label-sm")}>Your review</p>
      {review && (
        <ReviewCard
          review={review}
          showProduct={false}
          actions={
            confirmDelete ? (
              <div className={styles.confirm} role="group" aria-label="Delete review?">
                <span className="t-label-sm">Delete your review?</span>
                <button type="button" className={cx(styles.linkBtn, "t-label-sm")} onClick={() => setConfirmDelete(false)}>
                  Keep it
                </button>
                <button
                  type="button"
                  className={cx(styles.dangerBtn, "t-label-sm")}
                  onClick={() => {
                    deleteReview(own.id);
                    setConfirmDelete(false);
                  }}
                >
                  Delete
                </button>
              </div>
            ) : (
              <div className={styles.actions}>
                <button type="button" className={cx(styles.actionBtn, "t-label-sm")} onClick={() => setEditing(true)}>
                  Edit
                </button>
                <button type="button" className={cx(styles.linkBtn, "t-label-sm")} onClick={() => setConfirmDelete(true)}>
                  Delete
                </button>
              </div>
            )
          }
        />
      )}
      <p className={cx(styles.muted, "t-label-sm")}>
        All your reviews are in <Link href="/account#my-reviews">My bakery</Link>.
      </p>
    </div>
  );
}

export function ReviewForm({
  product,
  initial,
  onCancel,
  onSave,
}: {
  product: Product;
  initial?: { rating: 1 | 2 | 3 | 4 | 5; text: string };
  onCancel: () => void;
  onSave: (rating: 1 | 2 | 3 | 4 | 5, text: string) => void;
}) {
  const [rating, setRating] = useState<number>(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState(initial?.text ?? "");
  const [tried, setTried] = useState(false);
  const firstStar = useRef<HTMLButtonElement>(null);
  useEffect(() => firstStar.current?.focus(), []);

  const len = text.trim().length;
  const ok = rating > 0 && len >= MIN;
  const shown = hover || rating;

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (ok) onSave(rating as 1 | 2 | 3 | 4 | 5, text.trim());
      }}
      aria-label={initial ? `Edit your review of ${product.name}` : `Review ${product.name}`}
    >
      <p className="t-label-md-bold">{initial ? "Edit your review" : `Your review of ${product.name}`}</p>

      <div className={styles.starsRow}>
        <div className={styles.stars} role="radiogroup" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              ref={n === 1 ? firstStar : undefined}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} ${n === 1 ? "star" : "stars"}: ${WORDS[n]}`}
              className={cx(styles.star, n <= shown && styles.starOn)}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowUp") (e.preventDefault(), setRating(Math.min(5, (rating || 0) + 1)));
                if (e.key === "ArrowLeft" || e.key === "ArrowDown") (e.preventDefault(), setRating(Math.max(1, (rating || 2) - 1)));
              }}
            >
              <Star size={30} />
            </button>
          ))}
        </div>
        <span className={cx(styles.word, "t-label-md")} aria-live="polite">
          {WORDS[shown] || "Tap to rate"}
        </span>
      </div>
      {tried && rating === 0 && <p className={cx(styles.error, "t-label-sm")}>Choose a star rating.</p>}

      <label className={cx(styles.label, "t-label-sm")} htmlFor={`rv-${product.id}`}>
        What did you think?
      </label>
      <textarea
        id={`rv-${product.id}`}
        className={cx(styles.textarea, "t-body-xsm")}
        rows={4}
        maxLength={MAX}
        value={text}
        placeholder="Crust, crumb, how long it stayed fresh, what you ate it with…"
        onChange={(e) => setText(e.target.value)}
        aria-invalid={tried && len < MIN}
        aria-describedby={`rv-${product.id}-count`}
      />
      <div className={styles.formFoot}>
        <span id={`rv-${product.id}-count`} className={cx(tried && len < MIN ? styles.error : styles.muted, "t-label-sm")}>
          {len < MIN ? `At least ${MIN} characters` : `${MAX - text.length} characters left`}
        </span>
        <div className={styles.formButtons}>
          <Button variant="tertiary" size="medium" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="primary" size="medium" type="submit">
            {initial ? "Save changes" : "Post review"}
          </Button>
        </div>
      </div>
    </form>
  );
}
