import type { SVGProps } from "react";
import { cx } from "@/lib/cx";
import { ICONS, type IconName } from "./icons";

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  /** 16, 18, 20 (default) or 24. */
  size?: number;
  /** Accessible name; without it the icon is decorative. */
  label?: string;
}

/** Outline icon from the design system set, colored via currentColor. */
export function Icon({
  name,
  size = 20,
  label,
  className,
  strokeWidth = 1.75,
  ...rest
}: IconProps) {
  return (
    <svg
      className={cx("inline-block flex-none align-middle", className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      <path d={ICONS[name]} />
    </svg>
  );
}
