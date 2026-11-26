import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { cx } from "@/lib/format";
import styles from "./Button.module.css";

export type ButtonVariant =
  | "primary" // BUTTON SYSTEM / primary / strong
  | "accent" // BUTTON SYSTEM / primary / subtle
  | "secondary" // BUTTON SYSTEM / secondary
  | "subscribe" // BUTTON SYSTEM / subscribe
  | "tertiary" // BUTTON SYSTEM / tertiary / subtle
  | "wishlist"; // BUTTON SYSTEM / wishlist

type CommonProps = {
  variant?: ButtonVariant;
  /** Icon-only round button (Figma "icon: Only"). Requires aria-label. */
  iconOnly?: boolean;
  size?: "large" | "medium" | "small";
  /** Leading / trailing icons. */
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
  /** Width from the design (px) or any CSS width. Used as a minimum so text never gets squeezed. */
  width?: number | string;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
};

type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className" | "type"> & {
    href?: undefined;
    type?: "button" | "submit" | "reset";
  };

type LinkProps = CommonProps & {
  href: string;
  external?: boolean;
  "aria-label"?: string;
  onClick?: () => void;
};

export function Button(props: ButtonProps | LinkProps) {
  const {
    variant = "secondary",
    iconOnly = false,
    size = "large",
    iconLeft,
    iconRight,
    width,
    fullWidth,
    className,
    children,
  } = props;

  const classes = cx(
    "pressable",
    styles.button,
    styles[variant],
    styles[size],
    iconOnly && styles.iconOnly,
    fullWidth && styles.fullWidth,
    className,
  );
  const style: CSSProperties | undefined =
    width !== undefined ? { minWidth: typeof width === "number" ? `${width}px` : width } : undefined;

  const content = (
    <>
      {iconLeft}
      {children !== undefined && <span className={styles.label}>{children}</span>}
      {iconRight}
    </>
  );

  if ("href" in props && props.href !== undefined) {
    const { href, external, onClick } = props;
    if (external) {
      return (
        <a
          href={href}
          className={classes}
          style={style}
          target="_blank"
          rel="noreferrer"
          aria-label={props["aria-label"]}
          onClick={onClick}
        >
          {content}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} style={style} aria-label={props["aria-label"]} onClick={onClick}>
        {content}
      </Link>
    );
  }

  const {
    variant: _v,
    iconOnly: _i,
    size: _s,
    iconLeft: _l,
    iconRight: _r,
    width: _w,
    fullWidth: _f,
    className: _c,
    children: _ch,
    type = "button",
    ...rest
  } = props as ButtonProps;

  return (
    <button type={type} className={classes} style={style} {...rest}>
      {content}
    </button>
  );
}

/** Round icon badge used inside the primary CTA (Figma "IconBadge"). */
export function IconBadge({ children }: { children: ReactNode }) {
  return <span className={styles.iconBadge}>{children}</span>;
}
