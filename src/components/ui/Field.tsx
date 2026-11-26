import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { cx } from "@/lib/format";
import styles from "./Field.module.css";

type Common = { label: string; error?: string; id: string; hint?: string };

function Wrapper({ label, error, id, hint, children }: Common & { children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={cx(styles.label, "t-label-md-bold")}>
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className={cx(styles.error, "t-label-sm")} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className={cx(styles.hint, "t-label-sm")}>{hint}</p>
      ) : null}
    </div>
  );
}

/** Text input (Figma "Input / input field"). */
export function TextField({ label, error, id, hint, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Wrapper label={label} error={error} id={id} hint={hint}>
      <input
        id={id}
        className={cx(styles.control, "t-body-xsm", error && styles.invalid)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      />
    </Wrapper>
  );
}

/** Multiline input (Figma "Input / text area"). */
export function TextArea({ label, error, id, hint, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrapper label={label} error={error} id={id} hint={hint}>
      <textarea
        id={id}
        className={cx(styles.control, styles.textarea, "t-body-xsm", error && styles.invalid)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...rest}
      />
    </Wrapper>
  );
}

/* Dropdowns: use the brand <Select> in ./Select.tsx (no native <select> anywhere). */
