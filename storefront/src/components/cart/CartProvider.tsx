"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Toast, type ToastTone } from "@/components/ui/Toast";
import { EMPTY_CART, type Cart } from "@/lib/cart/types";

interface ToastMessage {
  id: number;
  tone: ToastTone;
  title: string;
  body?: string;
  action?: { label: string; run: () => void };
}

interface CartContextValue {
  cart: Cart;
  /** False until the server-loaded cart arrived (cart is EMPTY_CART until then). */
  loaded: boolean;
  setCart: (cart: Cart) => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  notify: (toast: Omit<ToastMessage, "id">) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}

/** Success and info toasts disappear after 5s, errors stay (design system: Toast). */
const AUTO_DISMISS_MS = 5000;

/**
 * Client-side cart state: the cart as last returned by Shopware, the drawer
 * and toasts. The cart itself lives in Shopware; this only mirrors it.
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback(
    (id: number) => setToasts((all) => all.filter((t) => t.id !== id)),
    [],
  );

  const notify = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = nextId.current++;
      // One toast at a time keeps the corner calm.
      setToasts([{ ...toast, id }]);
      if (toast.tone !== "danger") setTimeout(() => dismiss(id), AUTO_DISMISS_MS);
    },
    [dismiss],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart: cart ?? EMPTY_CART,
      loaded: cart !== null,
      setCart,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      notify,
    }),
    [cart, drawerOpen, notify],
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className="fixed right-4 bottom-4 left-4 z-40 flex flex-col items-end gap-3 sm:left-auto"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="w-full max-w-[400px] animate-[tb-pop_var(--duration-base)_var(--ease-out)]"
          >
            <Toast
              tone={toast.tone}
              title={toast.title}
              action={toast.action?.label}
              onAction={() => {
                toast.action?.run();
                dismiss(toast.id);
              }}
              onClose={() => dismiss(toast.id)}
            >
              {toast.body}
            </Toast>
          </div>
        ))}
      </div>
    </CartContext.Provider>
  );
}
