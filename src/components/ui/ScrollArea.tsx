"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "@/lib/format";
import styles from "./ScrollArea.module.css";

type Props = Omit<HTMLAttributes<HTMLElement>, "className"> & {
  children: ReactNode;
  /** Scroll direction. */
  axis?: "y" | "x";
  /** Element for the scrolling box (e.g. "ul" for a list). */
  as?: "div" | "ul";
  /** Classes for the scrolling box (max-height, padding, gap…). */
  className?: string;
  /** Classes for the outer wrapper (position, border, background…). */
  rootClassName?: string;
  rootStyle?: CSSProperties;
  viewportRef?: Ref<HTMLElement>;
  /** Don't add right/bottom padding for the handle (it floats over the edge). */
  noGutter?: boolean;
};

/**
 * Scroll box with a brand scroll handle: a tan pill with round ends that you
 * can drag. Browsers style native scrollbars inconsistently (Chrome often
 * ignores custom shapes), so the native bar is hidden and this one is drawn
 * on top. Scrolling itself stays native: wheel, touch, keyboard, focus.
 */
export function ScrollArea({ children, axis = "y", as = "div", className, rootClassName, rootStyle, viewportRef, noGutter, ...rest }: Props) {
  const vp = useRef<HTMLElement | null>(null);
  const [thumb, setThumb] = useState({ size: 0, offset: 0, show: false });
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ start: 0, scroll: 0 });

  const measure = useCallback(() => {
    const el = vp.current;
    if (!el) return;
    const view = axis === "y" ? el.clientHeight : el.clientWidth;
    const full = axis === "y" ? el.scrollHeight : el.scrollWidth;
    const pos = axis === "y" ? el.scrollTop : el.scrollLeft;
    const inset = 6; // keep the pill off the ends of the box
    const track = view - inset * 2;
    if (full <= view + 1 || track <= 0) return setThumb((t) => (t.show ? { size: 0, offset: 0, show: false } : t));
    const size = Math.max(32, (view / full) * track);
    const offset = inset + (pos / (full - view)) * (track - size);
    setThumb({ size, offset, show: true });
  }, [axis]);

  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const mo = new MutationObserver(measure);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  const setRef = (node: HTMLElement | null) => {
    vp.current = node;
    if (typeof viewportRef === "function") viewportRef(node);
    else if (viewportRef) (viewportRef as { current: HTMLElement | null }).current = node;
  };

  const onThumbDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const el = vp.current;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { start: axis === "y" ? e.clientY : e.clientX, scroll: axis === "y" ? el.scrollTop : el.scrollLeft };
    setDragging(true);
  };
  const onThumbMove = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const el = vp.current;
    if (!dragging || !el) return;
    const view = axis === "y" ? el.clientHeight : el.clientWidth;
    const full = axis === "y" ? el.scrollHeight : el.scrollWidth;
    const track = view - 12 - thumb.size;
    const delta = (axis === "y" ? e.clientY : e.clientX) - drag.current.start;
    const next = drag.current.scroll + (delta / Math.max(1, track)) * (full - view);
    if (axis === "y") el.scrollTop = next;
    else el.scrollLeft = next;
  };
  const onTrackDown = (e: ReactPointerEvent<HTMLSpanElement>) => {
    // Click on the track jumps a page, like a native scrollbar.
    const el = vp.current;
    if (!el || e.target !== e.currentTarget) return;
    const r = e.currentTarget.getBoundingClientRect();
    const at = axis === "y" ? e.clientY - r.top : e.clientX - r.left;
    const page = (axis === "y" ? el.clientHeight : el.clientWidth) * 0.9;
    const dir = at < thumb.offset ? -1 : 1;
    el.scrollBy(axis === "y" ? { top: dir * page, behavior: "smooth" } : { left: dir * page, behavior: "smooth" });
  };

  const Tag = as as "div";
  const thumbStyle: CSSProperties =
    axis === "y" ? { height: thumb.size, transform: `translateY(${thumb.offset}px)` } : { width: thumb.size, transform: `translateX(${thumb.offset}px)` };

  return (
    <div className={cx(styles.root, styles[axis], thumb.show && !noGutter && styles.scrollable, thumb.show && styles.hasThumb, dragging && styles.dragging, rootClassName)} style={rootStyle}>
      <Tag ref={setRef as Ref<HTMLDivElement>} className={cx(styles.viewport, className)} onScroll={measure} {...rest}>
        {children}
      </Tag>
      {thumb.show && (
        <span className={styles.track} aria-hidden="true" onPointerDown={onTrackDown}>
          <span
            className={styles.thumb}
            style={thumbStyle}
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
          />
        </span>
      )}
    </div>
  );
}
