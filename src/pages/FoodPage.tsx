import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MarketingLayout } from "@/components/layout/MarketingLayout";
import { PageMeta } from "@/components/seo/PageMeta";
import { CartBar } from "@/components/marketing/CartBar";
import { CategoryIcon } from "@/components/marketing/CategoryIcon";
import { AuthModal } from "@/components/marketing/AuthModal";
import { Chip, Skeleton } from "@/components/ui";
import { useMenu } from "@/hooks/useMenu";
import { useCartContext } from "@/app/CartProvider";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { cartKey } from "@/hooks/useCart";
import { MENU_CATEGORIES, VENUE } from "@/lib/constants";
import { inr } from "@/lib/formatters";
import type { CartApi } from "@/hooks/useCart";
import type { MenuItem } from "@/types";

const BLURB: Record<string, string> = {
  appetizers: "Worth ordering before the first frame.",
  indian: "Bowls, with rice or roti.",
  mexican: "Fajita and chipotle bowls, built to order.",
  asian: "Hot garlic, manchurian and chilli.",
  desserts: "Two things, both worth the calories.",
  beverages: "Cold, fresh, and made when you order.",
};

type Variant = "v" | "c";
const priceOf = (it: MenuItem, v: Variant) => (v === "c" ? it.pc : it.pv) ?? 0;
const variantLabel = (it: MenuItem, v: Variant) =>
  it.pc && it.pv ? (v === "c" ? "Chicken" : it.egg ? "Egg" : "Veg") : null;

function VariantButton({ item, v, cart }: { item: MenuItem; v: Variant; cart: CartApi }) {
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
      onClick={() => cart.add({ key, name: item.n, variant: label, price, cat: String(item.c) })}
    >
      <span className={`veg${isVeg ? "" : " nonveg"}`} aria-hidden="true" />
      {label ? `${label} · ${inr(price)}` : `Add · ${inr(price)}`}
    </Chip>
  );
}

const STEPS = [
  { n: 1, t: "Add to your cart", b: "From this page, or from your phone while you're at the table." },
  { n: 2, t: "It goes to the kitchen", b: "With your booking, or straight away if you're already playing." },
  { n: 3, t: "Pay it all at the counter", b: "Table time and food on one bill when you leave." },
];

/**
 * The whole menu on one page, grouped by section. Categories scroll rather
 * than filter, so nothing is hidden from a reader or a crawler.
 */
export function FoodPage() {
  const { items, loading } = useMenu();
  const cart = useCartContext();
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  useScrollReveal([loading, items.length]);

  const groups = useMemo(
    () =>
      MENU_CATEGORIES.map((c) => ({
        ...c,
        items: items.filter((i) => i.c === c.id),
      })).filter((g) => g.items.length > 0),
    [items],
  );

  const schema = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "Menu",
      name: "Bowlman kitchen",
      inLanguage: "en-IN",
      hasMenuSection: groups.map((g) => ({
        "@type": "MenuSection",
        name: g.label,
        hasMenuItem: g.items.map((i) => ({
          "@type": "MenuItem",
          name: i.n,
          offers: {
            "@type": "Offer",
            price: Math.min(...([i.pv, i.pc].filter(Boolean) as number[])),
            priceCurrency: "INR",
          },
          suitableForDiet: i.pv && !i.egg ? "https://schema.org/VegetarianDiet" : undefined,
        })),
      })),
    }),
    [groups],
  );

  const jump = (id: string) => {
    document.getElementById(`cat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <MarketingLayout onSignIn={() => setAuthOpen(true)}>
      <PageMeta
        title="Bowlman kitchen menu — Sector 86, Faridabad"
        description="The full Bowlman kitchen menu at Rack & Reset Gaming, Sector 86, Faridabad. Momos, bowls, appetizers and fresh drinks, cooked to order and brought to your table. Open 10 am – 2 am."
        path="/food"
        schema={schema}
      />

      <nav className="crumb wrap" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span aria-hidden="true">/</span>
        <span>Food</span>
      </nav>

      <section className="sec" style={{ paddingBottom: 32 }}>
        <div className="wrap">
          <p className="eyebrow">Bowlman kitchen</p>
          <h1 className="food-title">
            Real food, cooked to order,
            <br />
            brought to your table.
          </h1>
          <p className="sub" style={{ marginTop: 18, fontSize: 17 }}>
            Bowls, momos and sizzling appetizers. Order with your booking, or mid-game from
            wherever you're sitting. The kitchen runs until close.
          </p>
          <div className="row gap-24 wrapf" style={{ marginTop: 24 }}>
            <span className="row gap-8">
              <span className="veg" aria-hidden="true" />
              <span style={{ fontSize: 14 }}>Vegetarian</span>
            </span>
            <span className="row gap-8">
              <span className="veg nonveg" aria-hidden="true" />
              <span style={{ fontSize: 14 }}>Contains chicken or egg</span>
            </span>
            <span className="status status--neutral">GST 5% on food</span>
          </div>
        </div>
      </section>

      <div className="catbar">
        <div className="wrap row gap-8" style={{ overflowX: "auto" }}>
          {groups.map((g) => (
            <Chip key={g.id} onClick={() => jump(g.id)}>
              {g.label}
            </Chip>
          ))}
        </div>
      </div>

      <section className="sec" style={{ paddingTop: 40 }}>
        <div className="wrap">
          {loading ? (
            <div className="menu">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} h={112} r={16} />
              ))}
            </div>
          ) : (
            groups.map((g) => (
              <div className="menugroup" id={`cat-${g.id}`} key={g.id}>
                <h2>{g.label}</h2>
                <p>{BLURB[g.id]}</p>
                <div className="menu">
                  {g.items.map((it) => {
                    const prices = [it.pv, it.pc].filter(Boolean) as number[];
                    return (
                      <div className={`mitem${it.off ? " is-off" : ""}`} key={`${it.n}-${it.c}`}>
                        <div className="mitem__thumb">
                          <CategoryIcon category={String(it.c)} />
                        </div>
                        <div className="grow">
                          <div className="mitem__name">{it.n}</div>
                          <div className="mitem__price">
                            {it.off ? "Off today" : `from ${inr(Math.min(...prices))}`}
                          </div>
                          {!it.off && (
                            <div className="mitem__vars">
                              <VariantButton item={it} v="v" cart={cart} />
                              <VariantButton item={it} v="c" cart={cart} />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="sec how">
        <div className="wrap">
          <div className="sec__head">
            <span className="eyebrow">Ordering</span>
            <h2 className="h-sec">How it works</h2>
          </div>
          <div className="fac-grid">
            {STEPS.map((s) => (
              <article className="fac" key={s.n}>
                <div className="fac__ico" aria-hidden="true">
                  {s.n}
                </div>
                <h3>{s.t}</h3>
                <p>{s.b}</p>
              </article>
            ))}
          </div>
          <p className="sub" style={{ marginTop: 28 }}>
            Not booked a table yet? <Link to="/book">Book one</Link> and your order rides along
            with it. Or call {VENUE.phone}.
          </p>
        </div>
      </section>

      <CartBar
        cart={cart}
        open={cartOpen}
        onOpen={() => setCartOpen(true)}
        onClose={() => setCartOpen(false)}
        onAddToBooking={() => {
          setCartOpen(false);
          window.location.href = "/book";
        }}
        onOrderNow={() => setCartOpen(false)}
      />
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </MarketingLayout>
  );
}

export default FoodPage;
