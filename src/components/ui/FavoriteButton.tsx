"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { cx } from "@/lib/format";
import { Heart } from "./icons";
import styles from "./ui.module.css";

export function FavoriteButton({ productId, name }: { productId: string; name: string }) {
  const { isFavorite, toggleFavorite } = useStore();
  const active = isFavorite(productId);
  const [popping, setPopping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onClick = () => {
    // Pop only when saving, and only on click (not when the page loads with it saved).
    if (!active) {
      setPopping(false);
      requestAnimationFrame(() => setPopping(true));
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPopping(false), 600);
    }
    toggleFavorite(productId);
  };

  return (
    <button
      type="button"
      className={cx(styles.favorite, popping && styles.favoritePop)}
      aria-pressed={active}
      aria-label={active ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
      data-tip={active ? "Remove from wishlist" : "Save to wishlist"}
      data-tip-pos="left"
      onClick={onClick}
    >
      <Heart size={28} />
    </button>
  );
}
