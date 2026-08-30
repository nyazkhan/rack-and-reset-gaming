import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { useCart } from "@/hooks/useCart";
import type { CartApi } from "@/hooks/useCart";

const CartContext = createContext<CartApi | null>(null);

export function useCartContext(): CartApi {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCartContext must be used inside <CartProvider>");
  return ctx;
}

/** Cart lives above the router so food added on /food survives to /book. */
export function CartProvider({ children }: { children: ReactNode }) {
  const cart = useCart();
  return <CartContext.Provider value={cart}>{children}</CartContext.Provider>;
}
