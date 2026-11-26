"use client";

import { SHOP } from "@/data/site";
import { asset, cx } from "@/lib/format";
import { useStore } from "@/lib/store";
import styles from "./page.module.css";

type Props = {
  /** Static map render from Figma. Replace with a live map (Mapbox / Google) later. */
  src: string;
  width: number;
  height: number;
  /** Position of the two map controls baked into the image, in px from the top-right corner. */
  controls?: { top: number; right: number; gap: number };
  className?: string;
};

/** Map card with working controls: "locate" opens Google Maps, "store" copies the address. */
export function MapCard({ src, width, height, controls = { top: 40, right: 32, gap: 92 }, className }: Props) {
  const { showToast } = useStore();

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(SHOP.address);
      showToast("Address copied to clipboard");
    } catch {
      showToast(SHOP.address);
    }
  };

  return (
    <div className={cx(styles.map, className)} style={{ aspectRatio: `${width} / ${height}` }}>
      <a href={SHOP.mapsUrl} target="_blank" rel="noreferrer" className={styles.mapLink} aria-label="Open the bakery in Google Maps">
        <img src={asset(src)} alt={`Map showing ${SHOP.name} at ${SHOP.address}`} width={width} height={height} loading="lazy" />
      </a>
      <a
        href={SHOP.mapsUrl}
        target="_blank"
        rel="noreferrer"
        className={styles.mapControl}
        style={{ top: controls.top, right: controls.right + controls.gap }}
        aria-label="Show directions"
        title="Show directions"
      />
      <button
        type="button"
        className={styles.mapControl}
        style={{ top: controls.top - 4, right: controls.right }}
        onClick={copyAddress}
        aria-label="Copy bakery address"
        title="Copy bakery address"
      />
    </div>
  );
}
