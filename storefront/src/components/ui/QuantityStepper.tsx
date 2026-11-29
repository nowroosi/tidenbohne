"use client";

import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  /** Accessible group name, e.g. "Menge Speicherstadt Espresso". */
  label?: string;
}

/** −/+ pill (design system: QuantityStepper). The number is announced via aria-live. */
export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 20,
  size = "md",
  disabled,
  label = "Menge",
}: QuantityStepperProps) {
  const set = (next: number) => onChange(Math.max(min, Math.min(max, next)));
  const button = cx(
    "relative inline-flex h-full cursor-pointer items-center justify-center rounded-full text-ink hover:bg-surface",
    "focus-visible:shadow-[inset_0_0_0_2px_var(--focus)] focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-transparent disabled:text-border-strong",
    size === "sm"
      ? "w-[34px] after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']"
      : "w-[42px]",
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={cx(
        "inline-flex items-center rounded-full border-[1.5px]",
        size === "sm"
          ? "h-(--control-sm)"
          : size === "lg"
            ? "h-(--control-lg)"
            : "h-(--control-md)",
        disabled
          ? "border-border bg-surface text-ink-muted"
          : "border-border-strong bg-surface-raised",
      )}
    >
      <button
        type="button"
        className={button}
        onClick={() => set(value - 1)}
        disabled={disabled || value <= min}
        aria-label="Menge verringern"
      >
        <Icon name="minus" size={18} />
      </button>
      <output aria-live="polite" className="tabular min-w-7 text-center font-bold">
        {value}
      </output>
      <button
        type="button"
        className={button}
        onClick={() => set(value + 1)}
        disabled={disabled || value >= max}
        aria-label="Menge erhöhen"
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}
