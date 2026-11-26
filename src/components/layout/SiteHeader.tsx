"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { SHOP } from "@/data/site";
import { asset, cx, formatPrice } from "@/lib/format";
import { CART_BUMP_EVENT } from "@/lib/flyToCart";
import { useStore } from "@/lib/store";
import { CartFilled, HeartFilled, Search, User, VolumeOff, VolumeOn } from "@/components/ui/icons";
import styles from "./SiteHeader.module.css";

/** Four task-based sections. Help pages (FAQ, Contact) live in the footer. */
export const NAV_LINKS = [
  { href: "/bread", label: "Shop" },
  { href: "/pickup", label: "How pickup works" },
  { href: "/our-story", label: "Our story" },
  { href: "/visit", label: "Visit" },
];

type Panel = "search" | null;


/** Search results sit on a hover fill, so the shop photos' cream box would show.
 *  The original breads have cut-out thumbnails (transparent background);
 *  photos uploaded in the Bakery view fall back to the full photo. */
function searchThumb(image: string) {
  const m = /^\/images\/(.+)-card\.webp$/.exec(image);
  return m ? `/images/${m[1]}-thumb.webp` : image;
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { count, openCart, favorites, sound, toggleSound, account, shopProducts: products } = useStore();
  const [panel, setPanel] = useState<Panel>(null);
  const [query, setQuery] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [bumping, setBumping] = useState(false);

  // Bump the cart when an item lands in it (see lib/flyToCart.ts).
  useEffect(() => {
    const onBump = () => {
      setBumping(false);
      requestAnimationFrame(() => setBumping(true));
    };
    window.addEventListener(CART_BUMP_EVENT, onBump);
    return () => window.removeEventListener(CART_BUMP_EVENT, onBump);
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close panels on outside click / Escape / route change.
  useEffect(() => {
    if (!panel) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setPanel(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [panel]);

  useEffect(() => setPanel(null), [pathname]);

  // Bump the header heart when something is saved (not when removed, not on load).
  const [heartBump, setHeartBump] = useState(false);
  const prevFavs = useRef<number | null>(null);
  useEffect(() => {
    const prev = prevFavs.current;
    prevFavs.current = favorites.length;
    if (prev === null || favorites.length <= prev) return;
    setHeartBump(true);
    const t = setTimeout(() => setHeartBump(false), 500);
    return () => clearTimeout(t);
  }, [favorites.length]);
  useEffect(() => {
    if (panel === "search") inputRef.current?.focus();
  }, [panel]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.tags.some((t) => t.includes(q)) || p.description.toLowerCase().includes(q),
    );
  }, [query, products]);

  const toggle = (p: Panel) => setPanel((cur) => (cur === p ? null : p));

  // Mobile menu (sheet from the right). Closes on route change and Escape; locks page scroll.
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.logo} aria-label="Kern & Krost — home">
          {/* Phones show the compact "K" mark; larger screens the full wordmark */}
          <picture>
            <source media="(max-width: 767px)" srcSet={asset("/icons/logo-mark.svg")} width={69} height={70} />
            <img src={asset("/icons/logo-header.svg")} alt="Kern & Krost" width={242} height={61} />
          </picture>
        </Link>

        <div className={styles.actions}>
          <nav aria-label="Main" className={styles.mainNav}>
            <ul className={styles.links}>
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={cx(styles.link, active && styles.linkActive)}
                      aria-current={active ? "page" : undefined}
                    >
                      {link.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className={styles.right} ref={wrapRef}>
            <div className={styles.icons}>
              <button
                type="button"
                className={cx(styles.iconBtn, styles.soundBtn)}
                aria-pressed={sound}
                aria-label={sound ? "Sound on. Turn off" : "Sound off. Turn on crackle sound"}
                data-tip={sound ? "Sound on" : "Sound off"}
                onClick={toggleSound}
              >
                <SpeakerIcon on={sound} />
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label="Search breads"
                aria-expanded={panel === "search"}
                onClick={() => toggle("search")}
              >
                <Search size={26} />
              </button>
              <Link
                href="/account"
                className={cx(styles.iconBtn, styles.accountBtn, pathname === "/account" && styles.iconBtnActive)}
                aria-label={account ? `My bakery, signed in as ${account.name}` : "Sign in"}
                data-tip={account ? `Hi, ${account.name.split(" ")[0]}` : "Sign in"}
                aria-current={pathname === "/account" ? "page" : undefined}
              >
                {account ? (
                  <span className={styles.avatar}>{account.name.trim().charAt(0).toUpperCase()}</span>
                ) : (
                  <PersonIcon />
                )}
              </Link>
              <Link
                href="/wishlist"
                className={cx(styles.iconBtn, pathname === "/wishlist" && styles.iconBtnActive)}
                aria-label={`Wishlist (${favorites.length} saved)`}
                data-tip={favorites.length ? `Wishlist (${favorites.length})` : "Wishlist"}
                aria-current={pathname === "/wishlist" ? "page" : undefined}
              >
                <span className={cx(styles.heartIcon, heartBump && styles.heartBump)}>
                  <HeartFilled size={26} />
                </span>
                {favorites.length > 0 && (
                  <span key={favorites.length} className={cx(styles.dotCount, heartBump && styles.dotBump)}>
                    {favorites.length}
                  </span>
                )}
              </Link>
            </div>

            <button
              type="button"
              data-cart-target
              className={cx(styles.cartBtn, bumping && styles.cartBump)}
              onAnimationEnd={() => setBumping(false)}
              onClick={openCart}
              aria-label={`Open cart, ${count} items`}
            >
              <CartFilled size={32} />
              <span className={cx(styles.cartLabel, "t-label-md")}>Cart ({count})</span>
              {count > 0 && <span className={styles.cartCount}>{count}</span>}
            </button>

            <button
              type="button"
              className={styles.menuBtn}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMenuOpen(true)}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>

            {panel === "search" && (
              <div className={styles.panel} role="dialog" aria-label="Search">
                <form
                  className={styles.searchForm}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (results[0]) router.push(`/bread/${results[0].slug}`);
                  }}
                >
                  <Search size={20} />
                  <input
                    ref={inputRef}
                    className={cx(styles.searchInput, "t-body-xsm")}
                    placeholder="Search sourdough, rye, vegan…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search breads"
                  />
                </form>
                <ul className={styles.results}>
                  {results.length === 0 && <li className={cx(styles.empty, "t-body-xsm")}>No bread matches “{query}”.</li>}
                  {results.map((p) => (
                    <li key={p.id}>
                      <Link href={`/bread/${p.slug}`} className={styles.result}>
                        <img src={asset(searchThumb(p.image))} alt="" width={56} height={40} />
                        <span className="t-label-md">{p.name}</span>
                        <span className={cx(styles.resultPrice, "t-label-md")}>{formatPrice(p.price)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className={cx(styles.menuRoot, menuOpen && styles.menuOpen)} aria-hidden={!menuOpen}>
        <div className={styles.menuBackdrop} onClick={() => setMenuOpen(false)} />
        <nav id="mobile-menu" className={styles.menuSheet} aria-label="Menu">
          <div className={styles.menuHead}>
            <img src={asset("/icons/logo-header.svg")} alt="Kern & Krost" width={150} height={38} />
            <button type="button" className={styles.menuClose} onClick={() => setMenuOpen(false)} aria-label="Close menu">
              ×
            </button>
          </div>
          <ul className={styles.menuLinks}>
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className={cx(styles.menuLink, "t-heading-h7", active && styles.menuLinkActive)}
                    aria-current={active ? "page" : undefined}
                    tabIndex={menuOpen ? 0 : -1}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <ul className={styles.menuSub}>
            {[
              { href: "/account", label: account ? `My bakery (${account.name.split(" ")[0]})` : "Sign in" },
              { href: "/order", label: "Your order" },
              { href: "/wishlist", label: `Wishlist${favorites.length ? ` (${favorites.length})` : ""}` },
              { href: "/faq", label: "FAQ" },
              { href: "/contact", label: "Contact" },
            ].map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={cx(styles.menuSubLink, "t-label-xmd")} tabIndex={menuOpen ? 0 : -1}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={cx(styles.menuSound, "t-label-xmd")}
            aria-pressed={sound}
            onClick={toggleSound}
            tabIndex={menuOpen ? 0 : -1}
          >
            <SpeakerIcon on={sound} />
            <span>Crackle sound</span>
            <span className={styles.menuSwitch} aria-hidden="true" />
          </button>
          <div className={cx(styles.menuInfo, "t-body-xsm")}>
            <p>{SHOP.street}, {SHOP.city}</p>
            <ul className={styles.menuHours}>
              {SHOP.hours.map((h) => (
                <li key={h.days}>
                  <span>{h.days}</span>
                  <span>{h.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>
    </header>
  );
}

/* Figma Filled icons: volume-on / volume-off */
function SpeakerIcon({ on }: { on: boolean }) {
  return on ? <VolumeOn size={24} /> : <VolumeOff size={24} />;
}

function PersonIcon() {
  return <User size={26} />;
}
