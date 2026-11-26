"use client";

import { cx } from "@/lib/format";
import { Minus, Plus } from "./icons";
import styles from "./ui.module.css";

type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
  size?: "md" | "sm";
};

export function Stepper({ value, onChange, min = 1, max = 20, label, size = "md" }: StepperProps) {
  const iconSize = size === "sm" ? 20 : 24;
  return (
    <div className={cx(styles.stepper, size === "sm" && styles.stepperSm)} role="group" aria-label={label}>
      <button
        type="button"
        className={styles.stepperBtn}
        onClick={() => onChange(value - 1)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Minus size={iconSize} />
      </button>
      <output className={cx(styles.stepperValue, "t-numeric-sm")} aria-live="polite">
        {value}
      </output>
      <button
        type="button"
        className={styles.stepperBtn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        <Plus size={iconSize} />
      </button>
    </div>
  );
}
