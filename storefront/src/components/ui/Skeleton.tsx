import type { CSSProperties } from "react";
import { cx } from "@/lib/cx";

interface SkeletonProps {
  variant?: "text" | "image";
  className?: string;
  style?: CSSProperties;
}

/** Loading placeholder (design system: Skeleton). The container sets aria-busy. */
export function Skeleton({ variant = "text", className, style }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cx(
        "relative block overflow-hidden rounded-sm bg-surface",
        "after:absolute after:inset-0 after:animate-[tb-pulse_1.6s_ease-in-out_infinite] after:bg-border after:opacity-0 after:content-['']",
        variant === "image" ? "aspect-square rounded-md" : "h-[14px]",
        className,
      )}
    />
  );
}
