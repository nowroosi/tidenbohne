"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { ProductVisual } from "@/components/product/ProductVisual";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { removeCartItem, updateCartItem, type CartResult } from "@/lib/cart/actions";
import type { CartItem } from "@/lib/cart/types";
import { formatBasePriceLine, formatPrice } from "@/lib/catalog/format";
import { cx } from "@/lib/cx";
import { SHOP } from "@/lib/shop";
import { useCart } from "./CartProvider";

/**
 * Cart as a panel from the right (design system: CartDrawer), on the native
 * <dialog>: modal, focus moves in, Escape and the overlay close it.
 */
export function CartDrawer() {
  const { cart, drawerOpen, closeDrawer } = useCart();
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (drawerOpen && !element.open) element.showModal();
    if (!drawerOpen && element.open) element.close();
  }, [drawerOpen]);

  // Navigating (e.g. clicking a product in the cart) closes the panel.
  useEffect(() => {
    closeDrawer();
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const missing = Math.max(0, SHOP.freeShippingFrom - cart.subtotal);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="cart-title"
      onClose={closeDrawer}
      onClick={(event) => {
        if (event.target === dialog.current) closeDrawer();
      }}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-(--panel-width) rounded-l-xl bg-surface-raised p-0 text-ink shadow-md backdrop:bg-overlay open:flex open:animate-[tb-slide-in_var(--duration-base)_var(--ease-out)] open:flex-col"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border py-4 pr-3 pl-6">
        <h2 id="cart-title" className="font-serif text-h3">
          Warenkorb{" "}
          {cart.count > 0 && (
            <span className="font-sans text-body-sm text-ink-muted">({cart.count})</span>
          )}
        </h2>
        <IconButton icon="close" label="Warenkorb schließen" onClick={closeDrawer} />
      </div>

      {cart.items.length === 0 ? (
        <div className="flex-1 overflow-auto px-6">
          <div className="grid justify-items-center gap-3 px-4 py-16 text-center text-ink-muted">
            <span className="inline-flex size-[72px] items-center justify-center rounded-full bg-coffee-soft text-coffee">
              <Icon name="bag" size={32} />
            </span>
            <h3 className="font-serif text-h3 text-ink">Dein Warenkorb ist leer</h3>
            <p className="max-w-[260px]">
              Stöber in unseren Kaffees und finde deine Lieblingssorte.
            </p>
            <ButtonLink href="/kaffee" variant="secondary" iconRight="arrow-right">
              Kaffees entdecken
            </ButtonLink>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-auto px-6">
            {cart.messages.map((message) => (
              <p
                key={message.key}
                role="status"
                className={cx(
                  "mt-5 flex gap-2 rounded-md px-4 py-3 text-body-sm",
                  message.tone === "danger"
                    ? "bg-danger-soft text-danger"
                    : "bg-warning-soft text-warning",
                )}
              >
                <Icon name="alert-circle" size={18} className="mt-px" />
                {message.text}
              </p>
            ))}
            {missing > 0 ? (
              <div className="mt-5 mb-2 rounded-md bg-primary-soft px-4 py-3 text-body-sm">
                Noch <strong>{formatPrice(missing)}</strong> bis zum kostenlosen Versand
                <div
                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-raised"
                  role="progressbar"
                  aria-label="Fortschritt bis zum kostenlosen Versand"
                  aria-valuemin={0}
                  aria-valuemax={SHOP.freeShippingFrom}
                  aria-valuenow={Math.min(cart.subtotal, SHOP.freeShippingFrom)}
                >
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.min(100, (cart.subtotal / SHOP.freeShippingFrom) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-5 mb-2 flex items-center gap-2 rounded-md bg-success-soft px-4 py-3 text-body-sm font-semibold text-success">
                <Icon name="check-circle" size={18} />
                Du versendest kostenlos
              </div>
            )}
            <ul>
              {cart.items.map((item) => (
                <CartLine key={item.id} item={item} />
              ))}
            </ul>
          </div>
          <div className="grid gap-2 border-t border-border px-6 pt-5 pb-6">
            <SumRow label="Zwischensumme" value={formatPrice(cart.subtotal)} />
            <SumRow
              label="Versand"
              value={cart.shipping > 0 ? formatPrice(cart.shipping) : "kostenlos"}
            />
            <div className="tabular flex justify-between pt-2 pb-3 text-price">
              <span>Gesamt</span>
              <span>{formatPrice(cart.total)}</span>
            </div>
            <ButtonLink href="/kasse" size="lg" fullWidth>
              Zur Kasse
            </ButtonLink>
            <p className="mt-1 text-center text-caption text-ink-muted">
              inkl. MwSt. · Lieferung in 1–3 Werktagen
            </p>
          </div>
        </>
      )}
    </dialog>
  );
}

function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="tabular flex justify-between text-label leading-[22px] font-normal">
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

function CartLine({ item }: { item: CartItem }) {
  const { setCart, notify } = useCart();
  const [pending, startTransition] = useTransition();
  // While a change is on its way, show the requested quantity; afterwards the
  // server's value (which may be corrected, e.g. when the stock is reached).
  const [requested, setRequested] = useState<number | null>(null);
  const quantity = requested ?? item.quantity;

  function apply(action: () => Promise<CartResult>) {
    startTransition(async () => {
      const result = await action();
      if (result.ok) setCart(result.cart);
      else notify({ tone: "danger", title: "Das hat nicht geklappt", body: result.error });
      setRequested(null);
    });
  }

  const basePrice = formatBasePriceLine(item.unitPrice);
  const meta = [item.option, basePrice && item.option ? basePrice.split(" · ")[1] : basePrice]
    .filter(Boolean)
    .join(" · ");

  return (
    <li
      className="grid grid-cols-[76px_1fr] gap-4 border-b border-border py-5"
      aria-busy={pending || undefined}
    >
      <ProductVisual name={item.name} kind={item.kind} content={item.option} compact />
      <div>
        <div className="flex justify-between gap-3">
          <p className="font-serif text-[17px] leading-6 font-semibold">
            {item.href ? (
              <Link href={item.href} className="hover:underline focus-visible:focus-ring">
                {item.name}
              </Link>
            ) : (
              item.name
            )}
          </p>
          <span className="tabular font-bold">{formatPrice(item.totalPrice)}</span>
        </div>
        <p className="mt-0.5 mb-3 text-body-sm text-ink-muted">
          {meta || formatPrice(item.unitPrice.amount)}
        </p>
        <div className="flex items-center justify-between gap-2">
          <QuantityStepper
            size="sm"
            value={quantity}
            max={Math.min(item.maxQuantity, 99)}
            disabled={pending}
            label={`Menge ${item.name}`}
            onChange={(next) => {
              setRequested(next);
              apply(() => updateCartItem(item.id, next));
            }}
          />
          <IconButton
            icon="trash"
            label={`${item.name} entfernen`}
            size={18}
            className="text-ink-muted"
            disabled={pending}
            onClick={() => apply(() => removeCartItem(item.id))}
          />
        </div>
      </div>
    </li>
  );
}
