"use client";

import { useEffect, useState } from "react";
import { asset, cx } from "@/lib/format";
import { DotCarousel } from "@/components/ui/SectionHeader";
import styles from "./page.module.css";

export type Slide = { src: string; alt: string };

type Props = {
  slides: Slide[];
  height: number;
  rounded?: boolean;
  interval?: number;
  label: string;
};

/** Wide hero image with auto-advancing slides and dot navigation. */
export function ImageCarousel({ slides, height, rounded = true, interval = 0, label }: Props) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!interval || paused || slides.length < 2) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % slides.length), interval);
    return () => window.clearInterval(id);
  }, [paused, slides.length, interval]);

  return (
    <div
      className={styles.carousel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label={label}
    >
      <div className={cx(styles.carouselFrame, rounded && styles.rounded36)} style={{ height }}>
        {slides.map((s, i) => (
          <img
            key={`${s.src}-${i}`}
            src={asset(s.src)}
            alt={s.alt}
            aria-hidden={i !== active}
            className={cx(styles.carouselSlide, i === active && styles.carouselSlideActive)}
          />
        ))}
      </div>
      <DotCarousel count={slides.length} active={active} onSelect={setActive} label={`${label} slides`} />
    </div>
  );
}
