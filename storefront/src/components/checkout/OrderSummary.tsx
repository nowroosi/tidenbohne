"use client";

import { CartSync } from "@/components/cart/CartSync";
import { useCart } from "@/components/cart/CartProvider";
import { formatPrice } from "@tidenbohne/catalog";
import type { Cart } from "@/lib/cart/types";

/**
 * Order summary next to the checkout form. Starts with the server-loaded cart
 * and follows the client cart afterwards, so changes in the cart drawer show
 * up here immediately.
 */
export function OrderSummary({ initialCart }: { initialCart: Cart }) {
  const { cart: liveCart, loaded, openDrawer } = useCart();
  const cart = loaded ? liveCart : initialCart;

  return (
    <aside
      aria-labelledby="summary-title"
      className="grid content-start gap-5 rounded-lg bg-surface p-6 lg:sticky lg:top-6"
    >
      <CartSync cart={initialCart} />
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="summary-title" className="font-serif text-h3">
          Deine Bestellung
        </h2>
        <button
          type="button"
          onClick={openDrawer}
          className="text-body-sm text-ink-muted underline underline-offset-[3px] hover:text-ink focus-visible:focus-ring"
        >
          Bearbeiten
        </button>
      </div>
      <ul className="grid gap-3">
        {cart.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-4 text-body">
            <span>
              {item.name}
              <span className="block text-body-sm text-ink-muted">
                {[item.option, `${item.quantity} ×`].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className="tabular whitespace-nowrap">{formatPrice(item.totalPrice)}</span>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 border-t border-border pt-4">
        <Row label="Zwischensumme" value={formatPrice(cart.subtotal)} />
        <Row label="Versand" value={cart.shipping > 0 ? formatPrice(cart.shipping) : "kostenlos"} />
        <div className="tabular flex justify-between pt-2 text-price">
          <span>Gesamt</span>
          <span>{formatPrice(cart.total)}</span>
        </div>
        <p className="text-caption text-ink-muted">inkl. MwSt.</p>
      </div>
    </aside>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="tabular flex justify-between text-label leading-[22px] font-normal">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
