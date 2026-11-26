"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/lib/format";
import { Check, ChevronDown } from "./icons";
import { ScrollArea } from "./ScrollArea";
import styles from "./Select.module.css";

export type SelectOption = { value: string; label: string; hint?: string; disabled?: boolean };

type Props = {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  /** Visible label (rendered above) — or pass ariaLabel for an inline select. */
  label?: string;
  ariaLabel?: string;
  placeholder?: string;
  icon?: ReactNode;
  size?: "md" | "sm";
  className?: string;
  id?: string;
};

/**
 * Brand dropdown (replaces native <select>): cream panel, tan border, gold check.
 * Keyboard: ↑/↓ move, Enter/Space choose, Esc close, Home/End, type to jump.
 * Uses the listbox pattern so screen readers announce options and the selection.
 */
export function Select({ value, onChange, options, label, ariaLabel, placeholder = "Choose…", icon, size = "md", className, id }: Props) {
  const auto = useId();
  const baseId = id ?? `sel-${auto}`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)));
  const [dropUp, setDropUp] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLElement | null>(null);
  const typed = useRef({ text: "", t: 0 });

  const selected = options.find((o) => o.value === value);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, [open]);

  // Keep the active option in view
  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const openList = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (r) setDropUp(window.innerHeight - r.bottom < 280 && r.top > window.innerHeight - r.bottom);
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };

  const choose = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    onChange(o.value);
    setOpen(false);
    btnRef.current?.focus();
  };

  const move = (delta: number) => {
    let i = active;
    for (let n = 0; n < options.length; n++) {
      i = (i + delta + options.length) % options.length;
      if (!options[i].disabled) break;
    }
    setActive(i);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "ArrowDown") (e.preventDefault(), move(1));
    else if (e.key === "ArrowUp") (e.preventDefault(), move(-1));
    else if (e.key === "Home") (e.preventDefault(), setActive(0));
    else if (e.key === "End") (e.preventDefault(), setActive(options.length - 1));
    else if (e.key === "Enter" || e.key === " ") (e.preventDefault(), choose(active));
    else if (e.key === "Escape" || e.key === "Tab") setOpen(false);
    else if (e.key.length === 1) {
      // type-ahead
      const now = Date.now();
      typed.current.text = now - typed.current.t > 600 ? e.key.toLowerCase() : typed.current.text + e.key.toLowerCase();
      typed.current.t = now;
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (i >= 0) setActive(i);
    }
  };

  return (
    <div ref={rootRef} className={cx(styles.root, styles[size], open && styles.open, className)}>
      {label && (
        <label id={`${baseId}-label`} htmlFor={baseId} className={cx(styles.label, "t-label-sm")}>
          {label}
        </label>
      )}
      <button
        ref={btnRef}
        id={baseId}
        type="button"
        className={cx(styles.trigger, size === "sm" ? "t-label-md-bold" : "t-label-md")}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${baseId}-list`}
        aria-label={label ? undefined : ariaLabel}
        aria-labelledby={label ? `${baseId}-label ${baseId}` : undefined}
        aria-activedescendant={open ? `${baseId}-opt-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
      >
        {icon && <span className={styles.icon}>{icon}</span>}
        <span className={cx(styles.value, !selected && styles.placeholder)}>{selected?.label ?? placeholder}</span>
        <span className={styles.chevron} aria-hidden="true">
          <ChevronDown size={20} />
        </span>
      </button>

      {open && (
        <ScrollArea
          as="ul"
          viewportRef={listRef}
          id={`${baseId}-list`}
          role="listbox"
          aria-labelledby={label ? `${baseId}-label` : undefined}
          aria-label={label ? undefined : ariaLabel}
          rootClassName={cx(styles.list, dropUp && styles.up)}
          className={styles.listInner}
          tabIndex={-1}
        >
          {options.map((o, i) => {
            const isSel = o.value === value;
            return (
              <li
                key={o.value + i}
                id={`${baseId}-opt-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSel}
                aria-disabled={o.disabled || undefined}
                className={cx(styles.option, i === active && styles.optionActive, isSel && styles.optionSelected, o.disabled && styles.optionDisabled)}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
              >
                <span className={styles.optText}>
                  <span className="t-label-md">{o.label}</span>
                  {o.hint && <span className={cx(styles.optHint, "t-label-sm")}>{o.hint}</span>}
                </span>
                <span className={styles.check} aria-hidden="true">
                  {isSel && <Check size={16} />}
                </span>
              </li>
            );
          })}
        </ScrollArea>
      )}
    </div>
  );
}
