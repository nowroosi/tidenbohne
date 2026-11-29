"use client";

import { useEffect } from "react";
import type { Cart } from "@/lib/cart/types";
import { useCart } from "./CartProvider";

/** Hands the server-loaded cart to the client state once it streams in. */
export function CartSync({ cart }: { cart: Cart }) {
  const { setCart } = useCart();
  useEffect(() => {
    setCart(cart);
  }, [cart, setCart]);
  return null;
}
