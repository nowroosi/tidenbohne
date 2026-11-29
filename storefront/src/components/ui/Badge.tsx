import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

export type BadgeTone = "neu" | "bestseller" | "neutral" | "success" | "warning" | "danger";

const TONES: Record<BadgeTone, string> = {
  neu: "bg-primary-soft text-primary",
  bestseller: "bg-coffee text-on-coffee",
  neutral: "bg-surface text-ink",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  danger: "bg-danger-soft text-danger",
};

/** Pill badge (design system: Badge). Max. two per card; status badges always with a word. */
export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex h-[26px] items-center gap-1 rounded-full px-3 text-caption font-bold",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}
