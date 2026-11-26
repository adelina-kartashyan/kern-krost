"use client";

import { useMemo } from "react";
import { stockStatus } from "@/data/products";
import { useStore } from "@/lib/store";
import { cx, formatPrice } from "@/lib/format";
import { PageTitle } from "@/components/page/PageTitle";
import page from "@/components/page/page.module.css";
import { ProductCard } from "@/components/product/ProductCard";
import { Button } from "@/components/ui/Button";
import { Cart, Heart } from "@/components/ui/icons";
import styles from "./WishlistView.module.css";

export function WishlistView() {
  const { favorites, ready, inCart, addAllToCart, clearFavorites, shopProducts: products } = useStore();

  // Keep the order the breads were saved in, newest first.
  const saved = useMemo(
    () => [...favorites].reverse().flatMap((id) => products.find((p) => p.id === id) ?? []),
    [favorites, products],
  );
  const available = saved.filter((p) => stockStatus(p).state !== "out" && inCart(p.id) < p.stock);
  const soldOut = saved.filter((p) => stockStatus(p).state === "out").length;
  const oneOfEach = available.reduce((sum, p) => sum + p.price, 0);
  const popular = useMemo(() => [...products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 3), [products]);

  return (
    <div className={cx(page.page, styles.page)}>
      <section className={styles.top}>
        <div className={styles.head}>
          <PageTitle
            eyebrow="Saved for later"
            title="Your"
            accent="wishlist"
            subtitle="The breads you love, in one place. Add them to your order whenever you're ready."
          />
        </div>

        {ready && saved.length > 0 && (
          <div className={styles.bar}>
            <p className={cx(styles.summary, "t-body-md")}>
              <strong className="t-label-md-bold">
                {saved.length} {saved.length === 1 ? "bread" : "breads"} saved
              </strong>
              <span aria-hidden="true"> · </span>
              {available.length === 0
                ? "nothing left to add today"
                : `${available.length} available today · ${formatPrice(oneOfEach)} for one of each`}
              {soldOut > 0 && <span className={styles.muted}> · {soldOut} sold out, back tomorrow</span>}
            </p>
            <div className={styles.actions}>
              <Button variant="wishlist" size="medium" className={styles.barBtn} onClick={clearFavorites}>
                Clear wishlist
              </Button>
              <Button
                variant="primary"
                size="medium"
                className={cx(styles.barBtn, styles.addAll)}
                iconLeft={<Cart size={24} />}
                disabled={available.length === 0}
                onClick={() => addAllToCart(available.map((p) => p.id))}
              >
                Add all to order
              </Button>
            </div>
          </div>
        )}
      </section>

      {!ready ? (
        <div className={styles.placeholder} aria-busy="true" />
      ) : saved.length > 0 ? (
        <section className={styles.list} aria-label="Saved breads" aria-live="polite">
          <div className={styles.grid}>
            {saved.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <p className={cx(styles.note, "t-body-xsm")}>
            Your wishlist is kept on this device. Tap the heart on a card to remove it.
          </p>
        </section>
      ) : (
        <>
          <section className={styles.empty}>
            <span className={styles.emptyIcon} aria-hidden="true">
              <Heart size={40} />
            </span>
            <h2 className={cx(styles.emptyTitle, "t-heading-h6")}>Nothing saved yet</h2>
            <p className={cx(styles.emptyText, "t-body-md")}>
              Tap the heart on any bread to keep it here for next time.
            </p>
            <Button variant="primary" href="/bread" className={styles.browse}>
              Browse bread
            </Button>
          </section>

          <section className={page.stack}>
            <h2 className={cx(page.sectionTitleLeft, "t-heading-h5")}>Customer favourites</h2>
            <div className={styles.grid}>
              {popular.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
