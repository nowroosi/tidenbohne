import { getCart } from "@/lib/cart/cart";
import { EMPTY_CART, type Cart } from "@/lib/cart/types";
import { CartSync } from "./CartSync";

/**
 * Loads the visitor's cart on the server (reads the session cookie, so it is
 * dynamic) and streams it into the client state. Rendered inside <Suspense>,
 * so the rest of the page stays static.
 */
export async function CartLoader() {
  let cart: Cart = EMPTY_CART;
  try {
    cart = await getCart();
  } catch {
    // Shopware unreachable: the shop stays usable, the cart shows as empty.
  }
  return <CartSync cart={cart} />;
}
