"use client";

import { useTransition } from "react";
import { Button, type ButtonSize } from "@/components/ui/Button";
import { addToCart } from "@/lib/cart/actions";
import { useCart } from "./CartProvider";

interface AddToCartButtonProps {
  productId: string;
  /** Product name and option for the confirmation, e.g. "Speicherstadt Espresso, 250 g". */
  label: string;
  quantity?: number;
  available?: boolean;
  size?: ButtonSize;
  fullWidth?: boolean;
  /** Narrow cards: "In den Korb" and tighter padding below sm (wording from the design system's AdvisorProductCard). */
  compact?: boolean;
  /** Always "In den Korb" (recommendation cards in the advisor chat). */
  short?: boolean;
}

/**
 * Adds a product (or variant) to the Shopware cart. The drawer does not open
 * by itself; a toast offers "Warenkorb ansehen" (design system: CartDrawer).
 */
export function AddToCartButton({
  productId,
  label,
  quantity = 1,
  available = true,
  size = "md",
  fullWidth = true,
  compact,
  short,
}: AddToCartButtonProps) {
  const { setCart, openDrawer, notify } = useCart();
  const [pending, startTransition] = useTransition();

  if (!available) {
    return (
      <Button
        variant="secondary"
        size={size}
        fullWidth={fullWidth}
        compactOnMobile={compact}
        disabled
      >
        Ausverkauft
      </Button>
    );
  }

  return (
    <Button
      size={size}
      fullWidth={fullWidth}
      compactOnMobile={compact}
      iconLeft="bag"
      loading={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await addToCart(productId, quantity);
          if (!result.ok) {
            notify({ tone: "danger", title: "Das hat nicht geklappt", body: result.error });
            return;
          }
          setCart(result.cart);
          const problem = result.cart.messages.find((m) => m.tone === "danger");
          if (problem) {
            notify({ tone: "danger", title: "Nicht in den Warenkorb gelegt", body: problem.text });
            return;
          }
          notify({
            tone: "success",
            title: "Im Warenkorb",
            body: quantity > 1 ? `${quantity} × ${label}` : label,
            action: { label: "Warenkorb ansehen", run: openDrawer },
          });
        })
      }
    >
      {short ? (
        "In den Korb"
      ) : compact ? (
        <>
          <span className="sm:hidden">In den Korb</span>
          <span className="hidden sm:inline">In den Warenkorb</span>
        </>
      ) : (
        "In den Warenkorb"
      )}
      {/* The visible text starts the accessible name (WCAG 2.5.3), the product follows for screen readers. */}
      <span className="sr-only"> – {label}</span>
    </Button>
  );
}
