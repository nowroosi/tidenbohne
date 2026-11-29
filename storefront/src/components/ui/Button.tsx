import Link, { type LinkProps } from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "light";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonStyleOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Tighter padding and body-sm text below the sm breakpoint (narrow product cards). */
  compactOnMobile?: boolean;
}

// Each property is set exactly once per variant/size: Tailwind resolves
// conflicting utilities by stylesheet order, not by order in the class list.
const VARIANTS: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-primary text-on-primary hover:bg-primary-hover",
  secondary: "border-primary bg-transparent text-primary hover:bg-primary-soft",
  ghost: "border-transparent bg-transparent text-ink hover:bg-surface disabled:bg-transparent",
  light: "border-transparent bg-surface-raised text-primary hover:bg-primary-soft",
};

const SIZES: Record<ButtonSize, string> = {
  // sm keeps a 44px hit area via the pseudo element (design system: touch-min).
  sm: "h-(--control-sm) text-body-sm font-semibold after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
  md: "h-(--control-md) text-label",
  lg: "h-(--control-lg) text-body font-semibold",
};

const PADDING: Record<ButtonSize, string> = { sm: "px-4", md: "px-6", lg: "px-8" };

/** Class names of the design system button, shared by <Button> and <ButtonLink>. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth,
  compactOnMobile,
}: ButtonStyleOptions = {}) {
  return cx(
    "group relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px]",
    "cursor-pointer transition-colors duration-(--duration-fast) focus-visible:focus-ring",
    "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface disabled:text-ink-muted",
    "aria-busy:cursor-progress",
    compactOnMobile && size === "md"
      ? "h-(--control-md) text-body-sm font-semibold sm:text-label"
      : SIZES[size],
    // Ghost buttons are tighter (design system: padding space-3).
    variant === "ghost" ? "px-3" : compactOnMobile ? "px-4 sm:px-6" : PADDING[size],
    VARIANTS[variant],
    fullWidth && "w-full",
  );
}

function ButtonContent({
  size,
  iconLeft,
  iconRight,
  loading,
  children,
}: {
  size: ButtonSize;
  iconLeft?: IconName;
  iconRight?: IconName;
  loading?: boolean;
  children: ReactNode;
}) {
  const iconSize = size === "sm" ? 18 : 20;
  return (
    <>
      {iconLeft && <Icon name={iconLeft} size={iconSize} className={cx(loading && "invisible")} />}
      <span className={cx(loading && "invisible")}>{children}</span>
      {iconRight && (
        <Icon
          name={iconRight}
          size={iconSize}
          className={cx(
            "transition-transform duration-(--duration-fast) group-hover:translate-x-[3px]",
            loading && "invisible",
          )}
        />
      )}
      {loading && (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-0 m-auto size-[18px] animate-[tb-spin_700ms_linear_infinite] rounded-full border-2 border-current border-r-transparent"
          />
          <span className="sr-only">Wird geladen</span>
        </>
      )}
    </>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {
  loading?: boolean;
  iconLeft?: IconName;
  iconRight?: IconName;
}

/** Pill button (design system: Button). Verb first, no exclamation marks. */
export function Button({
  variant,
  size = "md",
  fullWidth,
  compactOnMobile,
  loading,
  iconLeft,
  iconRight,
  className,
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(buttonClasses({ variant, size, fullWidth, compactOnMobile }), className)}
      aria-busy={loading || undefined}
      {...rest}
    >
      <ButtonContent size={size} iconLeft={iconLeft} iconRight={iconRight} loading={loading}>
        {children}
      </ButtonContent>
    </button>
  );
}

interface ButtonLinkProps extends LinkProps, ButtonStyleOptions {
  iconLeft?: IconName;
  iconRight?: IconName;
  className?: string;
  children: ReactNode;
}

/** A link that looks like a button (navigation, not an action). */
export function ButtonLink({
  variant,
  size = "md",
  fullWidth,
  iconLeft,
  iconRight,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={cx(buttonClasses({ variant, size, fullWidth }), className)} {...rest}>
      <ButtonContent size={size} iconLeft={iconLeft} iconRight={iconRight}>
        {children}
      </ButtonContent>
    </Link>
  );
}
