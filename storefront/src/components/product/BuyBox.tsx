"use client";

import Link from "next/link";
import { useState } from "react";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import type { ProductDetail } from "@tidenbohne/catalog";
import { PriceTag } from "./PriceTag";
import { WeightSelector } from "./WeightSelector";

/** Price, weight, quantity and "In den Warenkorb" of the product page. */
export function BuyBox({ product }: { product: ProductDetail }) {
  const firstAvailable = product.variants.find((v) => v.available) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const [quantity, setQuantity] = useState(1);
  const variant = product.variants.find((v) => v.id === variantId);

  const price = variant?.price ?? product.price;
  const available = variant ? variant.available : product.available;
  const cartItemId = variant?.id ?? product.id;
  const label = variant ? `${product.name}, ${variant.label}` : product.name;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PriceTag price={price} size="lg" />
        {available ? (
          <Badge tone="success">
            <Icon name="check" size={16} />
            Auf Lager
          </Badge>
        ) : (
          <Badge tone="danger">
            <Icon name="alert-circle" size={16} />
            Ausverkauft
          </Badge>
        )}
      </div>

      {product.variants.length > 0 && variantId && (
        <div className="grid gap-2">
          <span className="text-label font-bold">Gewicht</span>
          <WeightSelector variants={product.variants} value={variantId} onChange={setVariantId} />
        </div>
      )}

      <div className="flex gap-3">
        <QuantityStepper
          size="lg"
          value={quantity}
          onChange={setQuantity}
          max={20}
          disabled={!available}
          label={`Menge ${product.name}`}
        />
        <div className="flex-1">
          <AddToCartButton
            productId={cartItemId}
            label={label}
            quantity={quantity}
            available={available}
            size="lg"
          />
        </div>
      </div>

      <p className="text-body-sm text-ink-muted">
        inkl. MwSt., zzgl.{" "}
        <Link
          href="/versand"
          className="underline underline-offset-[3px] hover:text-ink focus-visible:focus-ring"
        >
          Versand
        </Link>{" "}
        · Geröstet jeden Dienstag, verschickt in 48 Stunden
      </p>
    </div>
  );
}
