import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db, isDemo } from "@/services/firebase";
import { MENU_SEED } from "@/lib/menuSeed";
import { MENU_CATEGORIES } from "@/lib/constants";
import type { MenuDoc, MenuItem } from "@/types";

const ORDER: Record<string, number> = Object.fromEntries(
  MENU_CATEGORIES.map((c, i) => [c.id, i]),
);

export const sortMenu = (items: MenuItem[]): MenuItem[] =>
  [...items].sort(
    (a, b) =>
      (ORDER[String(a.c)] ?? 99) - (ORDER[String(b.c)] ?? 99) ||
      String(a.n).localeCompare(String(b.n)),
  );

/**
 * Firestore stores menu items as {name, cat, pv, pc, egg, available}; the UI
 * speaks the compact seed shape. Items with no price or an unknown category
 * are dropped, matching the original site.
 */
export function menuDocToItem(d: MenuDoc): MenuItem | null {
  if (!d?.name || !d.cat) return null;
  const pv = d.pv ?? undefined;
  const pc = d.pc ?? undefined;
  if (!pv && !pc) return null;
  if (ORDER[d.cat] === undefined) return null;
  return { id: d.id, n: d.name, c: d.cat, pv, pc, egg: !!d.egg, off: d.available === false };
}

/** Live menu. Unavailable items are hidden, as on the original public site. */
export function useMenu(): { items: MenuItem[]; loading: boolean } {
  const [items, setItems] = useState<MenuItem[]>(() => sortMenu(MENU_SEED));
  const [loading, setLoading] = useState(!isDemo());

  useEffect(() => {
    if (isDemo()) {
      setLoading(false);
      return;
    }
    const unsub = onSnapshot(
      collection(db(), "menu"),
      (snap) => {
        if (!snap.empty) {
          const live = snap.docs
            .map((d) => menuDocToItem({ id: d.id, ...d.data() } as MenuDoc))
            .filter((m): m is MenuItem => m !== null && !m.off);
          // Only replace the seed once Firestore actually yields usable items.
          if (live.length) setItems(sortMenu(live));
        }
        setLoading(false);
      },
      (e) => {
        console.warn("Menu subscription failed — using seed menu", e);
        setLoading(false);
      },
    );
    return unsub;
  }, []);

  return { items, loading };
}
