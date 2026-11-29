"use client";

import { IconButton } from "@/components/ui/IconButton";
import { useCart } from "./CartProvider";

export function CartButton() {
  const { cart, openDrawer } = useCart();
  return (
    <IconButton
      icon="bag"
      label="Warenkorb"
      count={cart.count}
      onClick={openDrawer}
      aria-haspopup="dialog"
    />
  );
}
