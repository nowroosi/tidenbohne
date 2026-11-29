"use client";

import { useRef, type KeyboardEvent } from "react";
import { formatPrice } from "@/lib/catalog/format";
import type { ProductVariant } from "@/lib/catalog/types";

interface WeightSelectorProps {
  variants: ProductVariant[];
  value: string;
  onChange: (variantId: string) => void;
}

/**
 * Segmented weight control (design system: WeightSelector): role="radiogroup",
 * arrow keys move, sold-out sizes are struck through and skipped.
 */
export function WeightSelector({ variants, value, onChange }: WeightSelectorProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = ["ArrowRight", "ArrowDown"].includes(event.key)
      ? 1
      : ["ArrowLeft", "ArrowUp"].includes(event.key)
        ? -1
        : 0;
    if (!step) return;
    event.preventDefault();
    let next = index;
    for (let i = 0; i < variants.length; i++) {
      next = (next + step + variants.length) % variants.length;
      if (variants[next]?.available) break;
    }
    const variant = variants[next];
    if (variant) {
      onChange(variant.id);
      refs.current[next]?.focus();
    }
  }

  return (
    <div role="radiogroup" aria-label="Gewicht" className="flex gap-1 rounded-full bg-surface p-1">
      {variants.map((variant, index) => {
        const checked = variant.id === value;
        return (
          <button
            key={variant.id}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            disabled={!variant.available}
            onClick={() => onChange(variant.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={
              "inline-flex h-11 min-w-[100px] flex-1 cursor-pointer flex-col items-center justify-center rounded-full px-5 text-label leading-[18px] focus-visible:focus-ring " +
              "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-ink-muted disabled:line-through " +
              (checked ? "bg-primary text-on-primary" : "text-ink hover:bg-surface-raised")
            }
          >
            {variant.label}
            <span className="tabular text-caption leading-[14px] opacity-85">
              {formatPrice(variant.price.amount)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
