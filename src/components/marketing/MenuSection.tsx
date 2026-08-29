import { useMemo, useState } from "react";
import { useTheme } from "@/hooks/useTheme";
import { Chip, EmptyState, Skeleton } from "@/components/ui";
import { MENU_CATEGORIES } from "@/lib/constants";
import { inr } from "@/lib/formatters";
import { cartKey } from "@/hooks/useCart";
import type { CartApi } from "@/hooks/useCart";
import { CategoryIcon } from "./CategoryIcon";
import type { MenuItem } from "@/types";

type Variant = "v" | "c";

const priceOf = (it: MenuItem, v: Variant) => (v === "c" ? it.pc : it.pv) ?? 0;
const variantLabel = (it: MenuItem, v: Variant) =>
  it.pc && it.pv ? (v === "c" ? "Chicken" : it.egg ? "Egg" : "Veg") : null;

function VariantButton({
  item,
  v,
  cart,
}: {
  item: MenuItem;
  v: Variant;
  cart: CartApi;
}) {
  const price = priceOf(item, v);
  if (!price) return null;
  const label = variantLabel(item, v);
  const key = cartKey(item.n, label);
  const qty = cart.qtyOf(key);
  const isVeg = v === "v" && !item.egg;

  if (qty > 0) {
    return (
      <span className="qty">
        <button onClick={() => cart.setQty(key, qty - 1)} aria-label={`Remove one ${item.n}`}>
          −
        </button>
        <span>{qty}</span>
        <button onClick={() => cart.setQty(key, qty + 1)} aria-label={`Add one ${item.n}`}>
          +
        </button>
      </span>
    );
  }

  return (
    <Chip
      size="sm"
      disabled={item.off}
      onClick={() =>
        cart.add({ key, name: item.n, variant: label, price, cat: String(item.c) })
      }
    >
      <span className={`veg${isVeg ? "" : " nonveg"}`} aria-hidden="true" />
      {label ? `${label} · ${inr(price)}` : `Add · ${inr(price)}`}
    </Chip>
  );
}

function MenuCard({ item, cart }: { item: MenuItem; cart: CartApi }) {
  const prices = [item.pv, item.pc].filter(Boolean) as number[];
  const from = prices.length ? Math.min(...prices) : 0;

  return (
    <div className={`mitem${item.off ? " is-off" : ""}`}>
      <div className="mitem__thumb">
        <CategoryIcon category={String(item.c)} />
      </div>
      <div className="grow">
        <div className="mitem__name">{item.n}</div>
        <div className="mitem__price">
          {item.off ? "Sold out today" : `from ${inr(from)}`}
        </div>
        {!item.off && (
          <div className="mitem__vars">
            <VariantButton item={item} v="v" cart={cart} />
            <VariantButton item={item} v="c" cart={cart} />
          </div>
        )}
      </div>
    </div>
  );
}

/** grid-cards · compact-list · magazine. Category pills filter in all three. */
export function MenuSection({
  items,
  loading,
  cart,
}: {
  items: MenuItem[];
  loading: boolean;
  cart: CartApi;
}) {
  const { theme } = useTheme();
  const [cat, setCat] = useState<string>("all");

  const shown = useMemo(
    () => (cat === "all" ? items : items.filter((i) => i.c === cat)),
    [items, cat],
  );

  const cats = useMemo(() => {
    const present = new Set(items.map((i) => String(i.c)));
    return MENU_CATEGORIES.filter((c) => present.has(c.id));
  }, [items]);

  return (
    <section className="sec" id="menu">
      <div className="wrap">
        <p className="eyebrow">Bowlman kitchen</p>
        <h2 className="h-sec">Order to your table while you play</h2>
        <p className="sub" style={{ marginBottom: 18 }}>
          Everything is cooked to order. Add to your cart now and it goes to the kitchen with
          your booking, or order mid-game from your table.
        </p>

        <div className="cats" role="tablist" aria-label="Menu categories">
          <Chip active={cat === "all"} onClick={() => setCat("all")}>
            All
          </Chip>
          {cats.map((c) => (
            <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
              {c.label}
            </Chip>
          ))}
        </div>

        {loading ? (
          <div className="menu--grid-cards">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} h={112} r={16} />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <EmptyState message="Nothing in this category right now." />
        ) : (
          <div className={`menu--${theme.layout.menu}`}>
            {shown.map((it) => (
              <MenuCard key={`${it.n}-${it.c}`} item={it} cart={cart} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
