"use client";

import type { ReactNode } from "react";
import { cx } from "@/lib/format";
import { useNow } from "@/lib/useNow";
import { BreadLoaf, Bowl, FreshBread, HandIcon, Oven, Whisk } from "@/components/ui/icons";
import styles from "@/app/our-story/story.module.css";

/** A day in the bakery. `from`/`to` are hours; the step happening right now is highlighted live. */
const STEPS: { icon: ReactNode; label: string; time: string; from: number; to: number; now: string }[] = [
  { icon: <BreadLoaf size={24} />, label: "Start with our sourdough", time: "2 pm", from: 14, to: 15, now: "Feeding the starter" },
  { icon: <Whisk size={24} />, label: "Mix with care", time: "3 pm", from: 15, to: 17, now: "Mixing tomorrow's dough" },
  { icon: <Bowl size={24} />, label: "Ferment slowly", time: "overnight", from: 17, to: 28, now: "Dough is resting in the cold" },
  { icon: <HandIcon size={24} />, label: "Shape by hand", time: "4 am", from: 4, to: 5, now: "Shaping every loaf by hand" },
  { icon: <Oven size={24} />, label: "Bake on stone", time: "5 am", from: 5, to: 7, now: "In the stone oven" },
  { icon: <FreshBread size={24} />, label: "Fresh every morning", time: "7 am", from: 7, to: 14, now: "On the shelf, still warm" },
];

function currentIndex(now: Date) {
  const h = now.getHours() + now.getMinutes() / 60;
  return STEPS.findIndex((s) => (h >= s.from && h < s.to) || (s.to > 24 && h + 24 >= s.from && h + 24 < s.to));
}

export function BakeryDay() {
  const now = useNow();
  const current = now ? currentIndex(now) : -1;
  const clock = now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "";

  return (
    <>
      <p className={cx(styles.liveNow, "t-label-md")} aria-live="polite">
        {current >= 0 ? (
          <>
            <span className={styles.liveDot} aria-hidden="true" />
            Right now, {clock}: <strong>{STEPS[current].now}</strong>
          </>
        ) : (
          <span>&nbsp;</span>
        )}
      </p>
      <ol className={styles.steps}>
        {STEPS.map((step, i) => (
          <li key={step.label} className={cx(styles.step, i === current && styles.stepNow)} aria-current={i === current ? "step" : undefined}>
            <span className={styles.stepIcon}>
              {step.icon}
              {i === current && <span className={cx(styles.nowPill, "t-label-sm")}>Now</span>}
            </span>
            <span className={cx(styles.stepLabel, "t-body-sm")}>{step.label}</span>
            <span className={cx(styles.stepTime, "t-label-sm")}>{step.time}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
