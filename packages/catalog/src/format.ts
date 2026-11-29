import type { Price } from "./types.js";

const euro = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });

/** "12,90 €" */
export function formatPrice(amount: number): string {
  return euro.format(amount);
}

/** "51,60 €/kg" */
export function formatUnitPrice(price: Price): string | undefined {
  if (!price.unitPrice) return undefined;
  return `${euro.format(price.unitPrice.amount)}/${price.unitPrice.unit}`;
}

/** "250 g · 51,60 €/kg" – the base price line required next to every price. */
export function formatBasePriceLine(price: Price): string | undefined {
  const unit = formatUnitPrice(price);
  if (!unit) return undefined;
  return price.content ? `${price.content} · ${unit}` : unit;
}

/** Converts an amount in kg to a label: 0.25 → "250 g", 1 → "1 kg". */
export function formatWeight(kg: number): string {
  if (kg >= 1) return `${String(kg).replace(".", ",")} kg`;
  return `${Math.round(kg * 1000)} g`;
}
