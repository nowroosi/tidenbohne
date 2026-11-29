import type { Schemas } from "@shopware/api-client/store-api-types";
import { mapPrice } from "../catalog/mappers";
import type { ProductKind } from "../catalog/types";
import type { Cart, CartItem, CartMessage } from "./types";

type ShopwareCart = Schemas["Cart"];
type ShopwareLineItem = Schemas["LineItem"];

/** Accessories carry 19 % VAT, coffee and tasting sets 7 % (see docs/catalog.md). */
function kindOf(lineItem: ShopwareLineItem): ProductKind {
  const payload = lineItem.payload as { options?: unknown[] } | undefined;
  if ((payload?.options?.length ?? 0) > 0) return "coffee";
  const taxRate = lineItem.price?.calculatedTaxes?.[0]?.taxRate;
  return taxRate === 19 ? "accessory" : "bundle";
}

function messageFor(error: {
  messageKey?: string;
  parameters?: Record<string, unknown>;
  translatedMessage?: string;
  message?: string;
}): CartMessage | null {
  const name = String(error.parameters?.name ?? "Ein Artikel");
  switch (error.messageKey) {
    case "product-out-of-stock":
    case "product-not-found":
      return { key: error.messageKey, tone: "danger", text: `${name} ist leider ausverkauft.` };
    case "product-stock-reached":
    case "product-max-quantity":
      return {
        key: error.messageKey,
        tone: "warning",
        text: `Von ${name} haben wir nur noch ${String(error.parameters?.quantity ?? "wenige")} Stück. Wir haben die Menge angepasst.`,
      };
    case "shipping-method-blocked":
    case "payment-method-blocked":
      return null; // Checkout topics, not relevant while the checkout is inactive.
    default:
      return error.translatedMessage
        ? { key: error.messageKey ?? "cart", tone: "info", text: error.translatedMessage }
        : null;
  }
}

export function mapCart(cart: ShopwareCart, slugByProductId: Record<string, string> = {}): Cart {
  const items: CartItem[] = (cart.lineItems ?? [])
    .filter((lineItem) => lineItem.type === "product")
    .map((lineItem) => {
      const payload = lineItem.payload as
        { options?: { group: string; option: string }[]; parentId?: string | null } | undefined;
      const productId = lineItem.referencedId ?? lineItem.id;
      const slug = slugByProductId[payload?.parentId ?? ""] ?? slugByProductId[productId];
      return {
        id: lineItem.id,
        productId,
        name: lineItem.label ?? "",
        option: payload?.options?.[0]?.option,
        kind: kindOf(lineItem),
        href: slug ? `/produkt/${slug}` : undefined,
        quantity: lineItem.quantity ?? 1,
        maxQuantity: lineItem.quantityInformation?.maxPurchase ?? 99,
        unitPrice: mapPrice({
          totalPrice: lineItem.price?.unitPrice,
          referencePrice: lineItem.price?.referencePrice,
        }),
        totalPrice: lineItem.price?.totalPrice ?? 0,
      };
    });

  const errors = Array.isArray(cart.errors) ? cart.errors : Object.values(cart.errors ?? {});
  const messages = errors
    .map((error) => messageFor(error as Parameters<typeof messageFor>[0]))
    .filter((message): message is CartMessage => message !== null);

  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: cart.price?.positionPrice ?? 0,
    shipping: (cart.deliveries ?? []).reduce(
      (sum, d) => sum + (d.shippingCosts?.totalPrice ?? 0),
      0,
    ),
    total: cart.price?.totalPrice ?? 0,
    messages,
  };
}

/** Parent product IDs of the line items, to look up their URL slugs. */
export function productIdsForSlugs(cart: ShopwareCart): string[] {
  return [
    ...new Set(
      (cart.lineItems ?? []).map((lineItem) => {
        const payload = lineItem.payload as { parentId?: string | null } | undefined;
        return payload?.parentId ?? lineItem.referencedId ?? lineItem.id;
      }),
    ),
  ];
}
