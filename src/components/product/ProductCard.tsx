"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ratingStats } from "@/data/reviews";
import { useReviews } from "@/lib/useReviews";
import { flyToCart } from "@/lib/flyToCart";
import { stockStatus, tasteWords, type Product } from "@/data/products";
import { freshness } from "@/lib/freshness";
import { useNow } from "@/lib/useNow";
import { Steam } from "@/components/ui/Steam";
import { asset, cx, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { AttributeChip, ProductBadge, ProductChip } from "@/components/ui/Chips";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import { Star, Tick, Cart } from "@/components/ui/icons";
import { Stepper } from "@/components/ui/Stepper";
import styles from "./ProductCard.module.css";

/** The one product card used on Home and Shop: quick add, stock state, link to details. */
export function ProductCard({ product }: { product: Product }) {
  const { addToCart, inCart } = useStore();
  const { all: allReviews } = useReviews();
  const live = useMemo(() => ratingStats(allReviews.filter((r) => r.productId === product.id)), [allReviews, product.id]);
  const status = stockStatus(product, inCart(product.id));
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const soldOut = status.state === "out";
  const max = Math.max(1, status.left);
  const href = `/bread/${product.slug}`;
  const imgRef = useRef<HTMLImageElement>(null);
  // Fade the photo in once it has decoded, so no empty box flashes while it loads
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth) setLoaded(true);
  }, []);
  // Live "Out of the oven 42 min ago" while it's genuinely warm; the stock label otherwise
  const now = useNow();
  const fresh = now ? freshness(product, now) : null;
  const stockLabel = status.state === "in" && fresh ? fresh.label : status.label;

  const add = () => {
    addToCart(product.id, Math.min(qty, status.left));
    flyToCart(imgRef.current, asset(product.image));
    setJustAdded(true);
    setQty(1);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <article className={cx(styles.card, soldOut && styles.soldOut)} aria-labelledby={`p-${product.id}`}>
      {product.badge && !soldOut && <ProductBadge badge={product.badge} className={styles.badge} />}
      {soldOut && <span className={cx(styles.soldBadge, "t-label-xmd")}>Sold out</span>}
      <div className={styles.fav}>
        <FavoriteButton productId={product.id} name={product.name} />
      </div>

      <Link href={href} className={styles.media} tabIndex={-1} aria-hidden="true">
        {!soldOut && fresh?.kind === "warm" && <Steam className={styles.steam} />}
        <img
          ref={imgRef}
          src={asset(product.image)}
          alt=""
          width={366}
          height={251}
          loading="lazy"
          decoding="async"
          className={cx(styles.photo, loaded && styles.photoIn)}
          onLoad={() => setLoaded(true)}
        />
      </Link>

      <div className={styles.body}>
        <div className={styles.head}>
          <h3 id={`p-${product.id}`} className={cx(styles.title, "t-heading-h6")}>
            <Link href={href}>{product.name}</Link>
          </h3>
          <p className={cx(styles.descriptor, "t-body-md")}>{product.descriptor}</p>
          <p className={cx(styles.taste, "t-label-md")}>{tasteWords(product.taste)}</p>
        </div>

        <div className={styles.meta}>
          <span className={cx(styles.rating, "t-label-md")}>
            <span className={styles.star}>
              <Star size={14} />
            </span>
            <strong>{live.average.toFixed(1)}</strong> ({live.total})
          </span>
          <AttributeChip>{product.weight}</AttributeChip>
          {product.tags.map((t) => (
            <ProductChip key={t} tag={t} />
          ))}
        </div>

        <p className={cx(styles.stock, styles[status.state], fresh?.kind === "warm" && status.state === "in" && styles.warm, "t-label-md")}>
          <span className={styles.dot} aria-hidden="true" />
          {stockLabel}
        </p>

        <div className={styles.priceRow}>
          <p className={styles.price}>
            {formatPrice(product.price)}
            <span className={cx(styles.unit, "t-label-md")}>{product.unit}</span>
          </p>
          {!soldOut && <Stepper size="sm" value={Math.min(qty, max)} max={max} onChange={setQty} label={`${product.name} quantity`} />}
        </div>

        <button
          type="button"
          className={cx("pressable", styles.cta, justAdded && styles.ctaAdded, "t-label-xmd")}
          onClick={add}
          disabled={soldOut}
        >
          {soldOut ? (
            product.stock === 0 ? "Sold out today" : "All in your order"
          ) : justAdded ? (
            <>
              <span className="tick-pop"><Tick size={24} /></span> Added
            </>
          ) : (
            <>
              <Cart size={24} /> Add to order
            </>
          )}
        </button>
      </div>
    </article>
  );
}
