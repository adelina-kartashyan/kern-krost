"use client";

import { useId, useState } from "react";
import type { Faq } from "@/data/site";
import { cx } from "@/lib/format";
import { ChevronDown } from "@/components/ui/icons";
import styles from "./page.module.css";

type Props = {
  items: Faq[];
  /** Wrap in the mild panel used on Pickup and FAQ pages. */
  panel?: boolean;
  /** One index, or several (e.g. Ingredients and Allergens on a bread page). */
  defaultOpen?: number | number[] | null;
};

/** FAQ list (Figma "Specification Accordion"). Each item opens and closes on its own. */
export function Accordion({ items, panel = false, defaultOpen = null }: Props) {
  const [open, setOpen] = useState<number[]>(defaultOpen == null ? [] : Array.isArray(defaultOpen) ? defaultOpen : [defaultOpen]);
  const baseId = useId();

  return (
    <div className={cx(styles.accordion, panel && styles.accordionPanel)}>
      {items.map((item, i) => {
        const isOpen = open.includes(i);
        const id = `${baseId}-${i}`;
        return (
          <div key={id} className={styles.accItem}>
            <h3>
              <button
                type="button"
                className={cx(styles.accButton, "t-heading-h8")}
                aria-expanded={isOpen}
                aria-controls={`${id}-panel`}
                id={`${id}-button`}
                onClick={() => setOpen((cur) => (isOpen ? cur.filter((n) => n !== i) : [...cur, i]))}
              >
                <span>{item.q}</span>
                <span className={styles.accChevron}>
                  <ChevronDown size={24} />
                </span>
              </button>
            </h3>
            <div
              id={`${id}-panel`}
              role="region"
              aria-labelledby={`${id}-button`}
              className={styles.accPanel}
              data-open={isOpen}
            >
              <div className={styles.accInner}>
                <div className={cx(styles.accAnswer, "t-body-md")}>{typeof item.a === "string" ? <p>{item.a}</p> : item.a}</div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
