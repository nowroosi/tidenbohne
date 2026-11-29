import type { Price, ProductKind } from "@tidenbohne/catalog";

export interface CartItem {
  /** Line item ID (used to change or remove it). */
  id: string;
  productId: string;
  name: string;
  /** Variant option, e.g. "250 g". */
  option?: string;
  kind: ProductKind;
  /** Link to the product page, if known. */
  href?: string;
  quantity: number;
  maxQuantity: number;
  unitPrice: Price;
  totalPrice: number;
}

export interface Cart {
  items: CartItem[];
  /** Number of articles (sum of quantities), shown in the header. */
  count: number;
  /** Sum of all positions. */
  subtotal: number;
  shipping: number;
  total: number;
  /** Customer-facing messages, e.g. "Espressomühle Barkasse ist ausverkauft." */
  messages: CartMessage[];
}

export interface CartMessage {
  key: string;
  tone: "warning" | "danger" | "info";
  text: string;
}

export const EMPTY_CART: Cart = {
  items: [],
  count: 0,
  subtotal: 0,
  shipping: 0,
  total: 0,
  messages: [],
};
