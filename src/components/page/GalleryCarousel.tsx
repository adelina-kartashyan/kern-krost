"use client";

import { useEffect, useRef, useState } from "react";
import { asset, cx } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, ArrowRight } from "@/components/ui/icons";
import styles from "./page.module.css";

export type GalleryItem = { src: string; alt: string; caption: string };

/** Row of 3:4 photos with captions, scrolled with arrow buttons (Figma "gallery-section"). */
export function GalleryCarousel({
  title,
  items,
  bleed = false,
  fill = false,
}: {
  title: string;
  items: GalleryItem[];
  /** Let the row run past the content edges so tiles peek in (Our Craft). */
  bleed?: boolean;
  /** Three tiles fill the content width (The Bakery). */
  fill?: boolean;
}) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = () => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 4 });
  };

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    // Start the "bleed" gallery slightly scrolled so a tile peeks in from the left, like the design.
    if (bleed) el.scrollLeft = 300;
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [bleed]);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    const tile = el?.querySelector("li");
    el?.scrollBy({ left: dir * ((tile?.clientWidth ?? 380) + 24), behavior: "smooth" });
  };

  return (
    <section className={styles.gallery} aria-label={title}>
      <h2 className={cx(styles.sectionTitle, "t-heading-h5")}>{title}</h2>
      <ul ref={trackRef} className={cx(styles.galleryTrack, bleed && styles.galleryBleed, fill && styles.galleryFill)} tabIndex={0}>
        {items.map((item) => (
          <li key={item.caption} className={styles.galleryItem}>
            <div className={styles.galleryImage}>
              <img src={asset(item.src)} alt={item.alt} loading="lazy" />
            </div>
            <p className={cx(styles.galleryCaption, "t-heading-h7")}>{item.caption}</p>
          </li>
        ))}
      </ul>
      <div className={styles.arrows}>
        <Button variant="secondary" iconOnly aria-label="Previous photos" disabled={edges.start} onClick={() => scroll(-1)} iconLeft={<ArrowLeft size={24} />} />
        <Button variant="secondary" iconOnly aria-label="Next photos" disabled={edges.end} className={styles.arrowNext} onClick={() => scroll(1)} iconLeft={<ArrowRight size={24} />} />
      </div>
    </section>
  );
}
