import { useCallback, useMemo, useState } from "react";
import type { CartLine } from "@/types";

export interface CartApi {
  lines: CartLine[];
  count: number;
  total: number;
  qtyOf: (key: string) => number;
  add: (line: Omit<CartLine, "qty">, delta?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
}

/** Cart state keyed by "item name|variant" so variants stack separately. */
export function useCart(): CartApi {
  const [map, setMap] = useState<Record<string, CartLine>>({});

  const add = useCallback((line: Omit<CartLine, "qty">, delta = 1) => {
    setMap((prev) => {
      const existing = prev[line.key];
      const qty = (existing?.qty ?? 0) + delta;
      if (qty <= 0) {
        const { [line.key]: _drop, ...rest } = prev;
        return rest;
      }
      return { ...prev, [line.key]: { ...line, qty } };
    });
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setMap((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      if (qty <= 0) {
        const { [key]: _drop, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { ...existing, qty } };
    });
  }, []);

  const remove = useCallback((key: string) => setQty(key, 0), [setQty]);
  const clear = useCallback(() => setMap({}), []);

  const lines = useMemo(() => Object.values(map), [map]);
  const count = useMemo(() => lines.reduce((a, l) => a + l.qty, 0), [lines]);
  const total = useMemo(() => lines.reduce((a, l) => a + l.qty * l.price, 0), [lines]);
  const qtyOf = useCallback((key: string) => map[key]?.qty ?? 0, [map]);

  return { lines, count, total, qtyOf, add, setQty, remove, clear };
}

export const cartKey = (name: string, variant?: string | null) =>
  variant ? `${name}|${variant}` : name;
