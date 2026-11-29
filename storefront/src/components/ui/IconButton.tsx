import type { ButtonHTMLAttributes } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName;
  /** Accessible name (icon buttons are always labelled). */
  label: string;
  /** Counter bubble, e.g. cart items. */
  count?: number;
  size?: number;
}

export function iconButtonClasses(className?: string) {
  return cx(
    "relative inline-flex size-(--touch-min) cursor-pointer items-center justify-center rounded-full text-ink",
    "hover:bg-surface focus-visible:focus-ring disabled:cursor-not-allowed disabled:bg-transparent disabled:text-ink-muted",
    className,
  );
}

export function CountBubble({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden="true"
      className="tabular absolute top-[3px] right-px h-[19px] min-w-[19px] rounded-full bg-primary px-[5px] text-center text-[11px] leading-[19px] font-bold text-on-primary shadow-[0_0_0_2px_var(--background)]"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

export function IconButton({
  icon,
  label,
  count = 0,
  size = 20,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={iconButtonClasses(className)}
      aria-label={count > 0 ? `${label}, ${count} Artikel` : label}
      {...rest}
    >
      <Icon name={icon} size={size} />
      <CountBubble count={count} />
    </button>
  );
}
