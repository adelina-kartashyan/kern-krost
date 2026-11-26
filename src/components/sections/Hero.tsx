"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getProduct, stockStatus } from "@/data/products";
import { asset, cx, formatPrice } from "@/lib/format";
import { greeting, isWarm } from "@/lib/freshness";
import { useStore } from "@/lib/store";
import { HERO_TEXT } from "@/lib/bakery";
import { useNow } from "@/lib/useNow";
import { Steam } from "@/components/ui/Steam";
import { Button, IconBadge } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight, Cart, ChevronRight, Tick } from "@/components/ui/icons";
import styles from "./Hero.module.css";

/** Featured breads. Each slide links to its product, so the motion leads somewhere useful. */
const SLIDES = [
  { id: "sauerteigbrot", src: "/images/hero-sauerteig.webp", alt: "Rustic sourdough loaf with two slices cut" },
  { id: "seeded-sourdough", src: "/images/hero-seeded.webp", alt: "Seeded sourdough loaf, sliced" },
  { id: "broetchen", src: "/images/hero-broetchen.webp", alt: "Crusty round Brötchen, halved" },
] as const;

const INTERVAL = 6500; // slow enough to read the caption

export function Hero() {
  const [active, setActive] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const go = useCallback((next: number, direction: 1 | -1) => {
    setDir(direction);
    setActive((cur) => {
      const target = (next + SLIDES.length) % SLIDES.length;
      if (target !== cur) setPrev(cur);
      return target;
    });
  }, []);

  // Autoplay: off for reduced motion, paused on hover/focus/touch and when the tab is hidden.
  useEffect(() => {
    if (reduced || paused) return;
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") go(active + 1, 1);
    }, INTERVAL);
    return () => clearTimeout(t);
  }, [active, paused, reduced, go]);

  const product = getProduct(SLIDES[active].id)!;
  const now = useNow();
  const hello = now ? greeting(now) : null;
  const { lastOrder, addToCart, inCart, ready, account, admin } = useStore();

  // "Your usual": pinned in My bakery, otherwise what they ordered most of last time
  const lastLine = lastOrder ? [...lastOrder.lines].sort((a, b) => b.qty - a.qty)[0] : null;
  const usualLine = account?.usualId ? { productId: account.usualId, qty: 1 } : lastLine;
  const usual = usualLine ? getProduct(usualLine.productId) : null;
  const firstName = (account?.name ?? lastOrder?.name ?? "").split(" ")[0];
  const usualStock = usual ? stockStatus(usual, inCart(usual.id)) : null;
  const [usualAdded, setUsualAdded] = useState(false);

  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.copy}>
        <div className={styles.text}>
          {/* Changes with the time of day and today's bake — always true */}
          <p className={cx(styles.greeting, "t-label-md")} aria-live="polite">
            {hello ? (
              <>
                <span className={styles.greetDot} aria-hidden="true" />
                <strong>{hello.hello}.</strong>{" "}
                <span className={hello.short ? styles.lineLong : undefined}>{hello.line}</span>
                {hello.short && <span className={styles.lineShort}>{hello.short}</span>}
              </>
            ) : (
              <span>&nbsp;</span>
            )}
          </p>
          <h1 id="hero-title" className={cx(styles.title, "t-heading-h1")}>
            Fresh bread, <span className={styles.accent}>baked</span> for real days.
          </h1>
          <p className={cx(styles.subtitle, "t-body-xlg")}>
            {admin.pages.heroText.trim() || HERO_TEXT}
          </p>
        </div>
        <div className={styles.actions}>
          <Button
            variant="primary"
            href="/bread"
            width={257}
            className={styles.primaryCta}
            iconRight={
              <IconBadge>
                <Cart size={24} />
              </IconBadge>
            }
          >
            Order for pickup
          </Button>
          <Button variant="secondary" href="/our-story" width={239} iconRight={<ChevronRight size={24} />}>
            Our story
          </Button>
        </div>

        {ready && usual && firstName && (
          <div className={styles.usual}>
            <img src={asset(usual.image)} alt="" width={72} height={50} className={styles.usualImg} />
            <p className={cx(styles.usualText, "t-body-xsm")}>
              <strong>Welcome back, {firstName}.</strong>{" "}
              {usualStock?.state === "out" ? (
                <>Your usual {usual.name} is sold out today, back tomorrow.</>
              ) : (
                <>
                  Your usual {usualLine!.qty > 1 ? `${usualLine!.qty} × ` : ""}
                  {usual.name}?
                </>
              )}
            </p>
            {usualStock?.state !== "out" && (
              <button
                type="button"
                className={cx("pressable", styles.usualBtn, usualAdded && styles.usualAdded, "t-label-md")}
                onClick={() => {
                  addToCart(usual.id, usualLine!.qty);
                  setUsualAdded(true);
                  window.setTimeout(() => setUsualAdded(false), 1800);
                }}
              >
                {usualAdded ? (
                  <>
                    Added <Tick size={18} aria-hidden="true" />
                  </>
                ) : (
                  `Add · ${formatPrice(usual.price * usualLine!.qty)}`
                )}
              </button>
            )}
          </div>
        )}
      </div>

      <div
        className={cx(styles.media, dir === -1 && styles.back)}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured breads"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={(e) => {
          setPaused(true);
          touchX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
        }}
      >
        <div className={styles.stage}>
          {now && isWarm(product, now) && <Steam key={product.id} className={styles.steam} />}
          {SLIDES.map((s, i) => (
            <img
              key={s.src}
              src={asset(s.src)}
              alt={i === active ? s.alt : ""}
              aria-hidden={i !== active}
              className={cx(styles.slide, i === active && styles.slideActive, i === prev && i !== active && styles.slideOut)}
              width={1188}
              height={716}
              fetchPriority={i === 0 ? "high" : undefined}
              draggable={false}
            />
          ))}
        </div>

        {/* Caption changes with the bread — the carousel doubles as a shortcut to the product */}
        <div className={styles.caption} aria-live="polite">
          <Link key={product.id} href={`/bread/${product.slug}`} className={styles.captionLink}>
            <span className={styles.captionText}>
              <span className={cx(styles.captionName, "t-label-xmd")}>{product.name}</span>
              <span className={cx(styles.captionMeta, "t-label-md")}>
                {product.descriptor} · {formatPrice(product.price)}
              </span>
            </span>
            <span className={styles.captionGo} aria-hidden="true">
              <ArrowRight size={24} />
            </span>
          </Link>
        </div>

        <div className={styles.controls}>
          <button type="button" className={styles.arrow} onClick={() => go(active - 1, -1)} aria-label="Previous bread">
            <ArrowLeft size={18} />
          </button>
          <div className={styles.dots} role="tablist" aria-label="Choose a bread">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={getProduct(s.id)?.name}
                className={cx(styles.dot, i === active && styles.dotActive)}
                onClick={() => go(i, i >= active ? 1 : -1)}
              >
                {/* Fills over INTERVAL; restarts per slide; frozen while paused */}
                {i === active && !reduced && (
                  <span
                    key={`${active}-${paused}`}
                    className={cx(styles.dotFill, paused && styles.dotFillPaused)}
                    style={{ animationDuration: `${INTERVAL}ms` }}
                  />
                )}
              </button>
            ))}
          </div>
          <button type="button" className={styles.arrow} onClick={() => go(active + 1, 1)} aria-label="Next bread">
            <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
