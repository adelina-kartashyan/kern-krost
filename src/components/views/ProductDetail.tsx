"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ratingStats } from "@/data/reviews";
import { useReviews } from "@/lib/useReviews";
import { flyToCart } from "@/lib/flyToCart";
import { ALLERGEN_LABEL, CATEGORIES, getProduct, stockStatus, tasteWords, type Product } from "@/data/products";
import { asset, cx, formatPrice } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Accordion } from "@/components/page/Accordion";
import { BottomBar } from "@/components/layout/MobileOrderBar";
import bar from "@/components/layout/MobileOrderBar.module.css";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductReviews } from "@/components/product/ProductReviews";
import { PROFILES } from "@/lib/advisor";
import { BAKER_FOR, BAKERS } from "@/data/bakers";
import { freshness } from "@/lib/freshness";
import { useNow } from "@/lib/useNow";
import { Steam } from "@/components/ui/Steam";
import { TrustBadges } from "@/components/page/TrustBadges";
import page from "@/components/page/page.module.css";
import { Button } from "@/components/ui/Button";
import { FavoriteButton } from "@/components/ui/FavoriteButton";
import { Cart, Clock, HandIcon, Leaf, Plant, Scale, Star, Tick } from "@/components/ui/icons";
import { Stepper } from "@/components/ui/Stepper";
import styles from "./ProductDetail.module.css";

/** Renders "**wheat**" as bold — the EU way of highlighting allergens in ingredient lists. */
function Ingredients({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
        part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

function NutritionTable({ product }: { product: Product }) {
  const n = product.nutrition!;
  const kj = Math.round(n.kcal * 4.184);
  const rows: [string, ReactNode, boolean?][] = [
    ["Energy", `${kj} kJ / ${n.kcal} kcal`],
    ["Fat", `${n.fat} g`],
    ["of which saturates", `${n.saturates} g`, true],
    ["Carbohydrate", `${n.carbs} g`],
    ["of which sugars", `${n.sugars} g`, true],
    ["Fibre", `${n.fibre} g`],
    ["Protein", `${n.protein} g`],
    ["Salt", `${n.salt} g`],
  ];
  return (
    <table className={styles.nutrition}>
      <thead>
        <tr>
          <th scope="col">Average values</th>
          <th scope="col">Per 100 g</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([label, value, sub]) => (
          <tr key={label}>
            <th scope="row" className={sub ? styles.sub : undefined}>
              {label}
            </th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ProductDetail({ product: initial }: { product: Product }) {
  const { addToCart, openCart, inCart } = useStore();
  // The live catalogue entry, so the bakery's edits (Bakery view → Content) show here too.
  const product = getProduct(initial.id) ?? initial;
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const status = stockStatus(product, inCart(product.id));
  const profile = PROFILES[product.id];
  const orderedWith = (profile?.orderedWith ?? []).flatMap((id) => getProduct(id) ?? []);
  const soldOut = status.state === "out";
  const mainRef = useRef<HTMLDivElement>(null);
  const purchaseRef = useRef<HTMLDivElement>(null);
  const touchX = useRef<number | null>(null); // swipe between photos on touch screens
  const now = useNow();
  const fresh = now ? freshness(product, now) : null;
  const baker = BAKERS[BAKER_FOR[product.id]];
  // Rating in the header follows the reviews below, including your own
  const { all: allReviews } = useReviews();
  const liveStats = useMemo(() => ratingStats(allReviews.filter((r) => r.productId === product.id)), [allReviews, product.id]);

  // Crumb close-up: hover follows the pointer on desktop; a tap toggles it on touch
  const [zoom, setZoom] = useState<{ on: boolean; x: number; y: number; touch?: boolean }>({ on: false, x: 50, y: 50 });
  const zoomAt = (clientX: number, clientY: number, touch = false) => {
    const r = mainRef.current?.getBoundingClientRect();
    if (!r) return;
    setZoom({ on: true, touch, x: ((clientX - r.left) / r.width) * 100, y: ((clientY - r.top) / r.height) * 100 });
  };

  // Phones: when the inline "Add to order" scrolls out of view, a bottom bar takes over.
  const [purchaseVisible, setPurchaseVisible] = useState(true);
  useEffect(() => {
    const el = purchaseRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setPurchaseVisible(e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const category = CATEGORIES.find((c) => c.id === product.category)?.label ?? "";

  const add = () => {
    addToCart(product.id, Math.min(qty, status.left));
    flyToCart(mainRef.current, asset(product.gallery[active] ?? product.image));
    setAdded(true);
    setQty(1);
    window.setTimeout(() => setAdded(false), 1800);
  };

  const info = [
    { q: "Ingredients", a: <p><Ingredients text={product.ingredients} /></p> },
    {
      q: "Allergens",
      a: (
        <>
          <p>
            <strong>Contains:</strong>{" "}
            {product.allergens.length ? `${product.allergens.map((a) => ALLERGEN_LABEL[a]).join(", ")}.` : "none of the 14 EU allergens."}
          </p>
          {product.mayContain.length > 0 && (
            <p>
              <strong>May contain traces of:</strong> {product.mayContain.map((a) => ALLERGEN_LABEL[a]).join(", ")} — all
              our bread is baked in one kitchen.
            </p>
          )}
        </>
      ),
    },
    ...(product.nutrition ? [{ q: "Nutrition", a: <NutritionTable product={product} /> }] : []),
    { q: "Storage", a: <p>{product.storage}</p> },
  ];

  return (
    <div className={page.page}>
      <nav aria-label="Breadcrumb" className={cx(styles.crumbs, "t-label-md")}>
        <Link href="/bread">Shop</Link>
        <span aria-hidden="true">/</span>
        <span>{category}</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{product.name}</span>
      </nav>

      <section className={styles.split}>
        <div className={styles.gallery}>
          <div
            className={cx(styles.main, zoom.on && styles.zoomed)}
            ref={mainRef}
            style={{ ["--zx" as string]: `${zoom.x}%`, ["--zy" as string]: `${zoom.y}%` }}
            onMouseMove={(e) => {
              if (!zoom.touch) zoomAt(e.clientX, e.clientY);
            }}
            onMouseLeave={() => setZoom((z) => ({ ...z, on: false }))}
            onTouchStart={(e) => {
              touchX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) < 10) {
                // tap: toggle the close-up at that spot
                if (zoom.on) setZoom((z) => ({ ...z, on: false }));
                else zoomAt(t.clientX, t.clientY, true);
                return;
              }
              if (Math.abs(dx) < 40) return;
              setZoom((z) => ({ ...z, on: false }));
              const n = product.gallery.length;
              setActive((i) => (dx < 0 ? (i + 1) % n : (i - 1 + n) % n));
            }}
          >
            {!soldOut && fresh?.kind === "warm" && active === 0 && <Steam className={styles.steam} />}
            <span className={cx(styles.zoomHint, "t-label-sm")} aria-hidden="true">
              {zoom.on ? (zoom.touch ? "Tap to zoom out" : "Move to explore the crumb") : "Hover or tap to see the crumb"}
            </span>
            {product.gallery.map((src, i) => (
              <img
                key={src + i}
                src={asset(src)}
                alt={i === active ? product.name : ""}
                aria-hidden={i !== active}
                className={cx(styles.mainImage, i === active && styles.mainImageActive)}
              />
            ))}
            <div className={styles.fav}>
              <FavoriteButton productId={product.id} name={product.name} />
            </div>
          </div>
          <div className={styles.thumbs} role="tablist" aria-label="Product photos">
            {product.gallery.map((src, i) => (
              <button
                key={src + i}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Photo ${i + 1}`}
                className={styles.thumb}
                onClick={() => setActive(i)}
              >
                <img src={asset(src)} alt="" />
              </button>
            ))}
          </div>
        </div>

        <div className={styles.info}>
          <div className={styles.titleBlock}>
            <h1 className={cx(styles.title, "t-heading-h3")}>{product.name}</h1>
            <p className={cx(styles.descriptor, "t-body-xmd")}>{product.descriptor}</p>
            <a
              href="#reviews"
              className={cx(styles.rating, "t-label-md")}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            >
              <Star size={16} /> <strong>{liveStats.average.toFixed(1)}</strong> · {liveStats.total} reviews
            </a>
          </div>
          <p className={cx(styles.description, "t-body-md")}>{product.longDescription}</p>
          <TasteProfile taste={product.taste} />
          {baker && (
            <div className={styles.baker}>
              <img className={styles.bakerAvatar} src={asset(baker.face)} alt="" width={56} height={56} />
              <p className="t-body-sm">
                <strong>Shaped by {baker.name}</strong>, who {baker.note}.
                <span className={styles.bakerMeta}>
                  {baker.name} {baker.surname} · {baker.role} · {baker.years} years at the oven ·{" "}
                  <Link href="/our-story#bakers" className={styles.bakerLink}>
                    Meet the bakers
                  </Link>
                </span>
              </p>
            </div>
          )}
          {profile && (
            <div className={styles.pairs}>
              <span className={cx(styles.pairsTitle, "t-label-md-bold")}>Goes well with</span>
              <ul className={styles.pairList}>
                {profile.pairsWith.map((x) => (
                  <li key={x} className={cx(styles.pair, "t-label-sm")}>
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className={styles.priceBlock}>
            <p className={styles.price}>
              {formatPrice(product.price)} <span className={cx(styles.unit, "t-body-md")}>{product.unit}</span>
            </p>
            <ul className={styles.attributes}>
              <li className="t-label-md">
                <Scale size={16} /> {product.weight}
              </li>
              {product.allergens.length > 0 && (
                <li className="t-label-md">
                  <Plant size={16} /> Contains {product.allergens.map((a) => ALLERGEN_LABEL[a].toLowerCase()).join(", ")}
                </li>
              )}
              {product.tags.includes("vegan") && (
                <li className="t-label-md">
                  <Leaf size={16} /> Vegan
                </li>
              )}
            </ul>
          </div>

          {!soldOut && (
            <p className={cx(styles.stock, styles[status.state], fresh?.kind === "warm" && status.state === "in" && styles.warm, "t-label-md-bold")}>
              <span className={styles.dot} aria-hidden="true" />
              {status.state === "in" && fresh ? fresh.label : status.label}
            </p>
          )}

          <div className={styles.purchase} ref={purchaseRef}>
            {!soldOut && (
              <Stepper value={Math.min(qty, Math.max(1, status.left))} max={Math.max(1, status.left)} onChange={setQty} label={`${product.name} quantity`} />
            )}
            <Button
              variant="primary"
              fullWidth
              disabled={soldOut}
              className={cx(styles.addBtn, added && styles.added)}
              iconRight={soldOut ? undefined : added ? <span className="tick-pop"><Tick size={24} /></span> : <Cart size={24} />}
              onClick={add}
            >
              {soldOut ? "Sold out today · back tomorrow" : added ? "Added to your order" : `Add to order · ${formatPrice(product.price * Math.min(qty, status.left))}`}
            </Button>
          </div>
          {added && (
            <button type="button" className={cx(styles.viewCart, "t-label-md")} onClick={openCart}>
              Review order and choose pickup time
            </button>
          )}

          {/* Ingredients and allergens open by default (interviews: people read ingredients first) */}
          <Accordion items={info} defaultOpen={[0, 1]} />
        </div>
      </section>

      {orderedWith.length > 0 && (
        <section className={page.stack} aria-labelledby="ordered-with-title">
          <h2 id="ordered-with-title" className={cx(page.sectionTitleLeft, "t-heading-h5")}>
            Often ordered with {product.name}
          </h2>
          <div className={styles.related}>
            {orderedWith.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      <ProductReviews product={product} />

      {!soldOut && (
        <BottomBar visible={!purchaseVisible} label={`Add ${product.name} to your order`}>
          <div className={bar.price}>
            <span className="t-label-md-bold">{product.name}</span>
            <span className={cx(bar.priceUnit, "t-label-sm")}>
              {formatPrice(product.price)} {product.unit}
            </span>
          </div>
          <button
            type="button"
            className={cx("pressable", bar.primary, bar.add, added && bar.added)}
            onClick={add}
            tabIndex={purchaseVisible ? -1 : 0}
          >
            {added ? (
              <>
                <span className="tick-pop">
                  <Tick size={20} />
                </span>
                <span className="t-label-md-bold">Added</span>
              </>
            ) : (
              <>
                <Cart size={20} />
                <span className="t-label-md-bold">Add · {formatPrice(product.price * Math.max(1, Math.min(qty, status.left)))}</span>
              </>
            )}
          </button>
        </BottomBar>
      )}

      <TrustBadges
        items={[
          { icon: <Leaf size={24} />, title: "100% Natural", text: "Wild yeast starter, water, organic flour and sea salt. Nothing else." },
          { icon: <HandIcon size={24} />, title: "Handmade", text: "Shaped by hand using traditional European folding methods." },
          { icon: <Clock size={24} />, title: `Baked at ${product.bakedAt}`, text: "In stone-deck ovens, every morning before the shop opens." },
        ]}
      />
    </div>
  );
}

/** Two 5-step scales: mild ↔ sour and soft ↔ firm, so people know before they buy. */
function TasteProfile({ taste }: { taste: Product["taste"] }) {
  const rows: [string, string, string, number][] = [
    ["Taste", "Mild", "Sour", taste.sour],
    ["Crumb", "Soft", "Firm", taste.crumb],
  ];
  return (
    <dl className={styles.taste} aria-label={`Taste profile: ${tasteWords(taste)}`}>
      {rows.map(([label, lo, hi, v]) => (
        <div key={label} className={styles.tasteRow}>
          <dt className="t-label-md-bold">{label}</dt>
          <dd className={cx(styles.tasteScale, "t-label-sm")}>
            <span>{lo}</span>
            <span className={styles.tasteDots} aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={cx(styles.tasteDot, n === v && styles.tasteDotOn)} />
              ))}
            </span>
            <span>{hi}</span>
            <span className="sr-only">{v} of 5</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
