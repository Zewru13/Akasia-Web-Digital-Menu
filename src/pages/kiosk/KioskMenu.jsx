import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ChevronRight,
  Clock,
  Flame,
  Leaf,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Utensils,
} from "lucide-react";
import PageHeader from "../../components/PageHeader";
import { getKioskMenu } from "../../lib/drfApi";
import { useCartStore } from "../../stores/useCartStore";

const requestedTabs = [
  { label: "Meals", slug: "combo" },
  { label: "Combo Meals", slug: "meals" },
  { label: "Akasia Espesyal", slug: "espesyal" },
  { label: "Drinks", slug: "drinks" },
  { label: "Desserts", slug: "desserts" },
  { label: "Breakfast", slug: "breakfast" },
];

// Add-ons with prices
const addonOptions = [
  { name: "Extra rice", price: 25 },
  { name: "Miso soup", price: 35 },
  { name: "House pickles", price: 20 },
  { name: "Matcha iced tea", price: 40 },
];

// Drink size options
const drinkSizeOptions = [
  { name: "Regular", price: 0 },
  { name: "Medium", price: 15 },
  { name: "Large", price: 25 },
  { name: "Extra Large", price: 35 },
];

// spice level removed (spice is unnecessary for drinks per requirements)
// const spiceOptions = ["Mild", "Medium", "Hot"];

const peso = (value) => `PHP ${Number(value || 0).toFixed(0)}`;

function itemTone(index) {
  const tones = [
    "from-matcha-100 via-cream-200 to-cream-50",
    "from-cream-200 via-matcha-50 to-cream-50",
    "from-clay-100 via-cream-50 to-matcha-100",
  ];
  return tones[index % tones.length];
}

export default function KioskMenu() {
  const navigate = useNavigate();
  const [apiCategories, setApiCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categorySlug, setCategorySlug] = useState("mains");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("recommended");
  const [modal, setModal] = useState(null);
  const [notes, setNotes] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [selectedAddons, setSelectedAddons] = useState([]); // Array of addon objects {name, price}
  const [selectedSize, setSelectedSize] = useState(null); // For drinks: {name, price}
  // spice level removed for drinks (kept state removed entirely)
  const addLine = useCartStore((s) => s.addLine);
  const lines = useCartStore((s) => s.lines);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getKioskMenu({
        search: search.trim() || undefined,
      });
      if (res.success) {
        setApiCategories(res.categories || []);
        setItems(res.items || []);
      }
    } catch (e) {
      toast.error(e.message || "Menu failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload menu when search changes
  }, [search]);

  const categories = useMemo(() => {
    const seen = new Set();
    const merged = [...requestedTabs];
    apiCategories.forEach((cat) => {
      if (
        !seen.has(cat.slug) &&
        !merged.some((item) => item.slug === cat.slug)
      ) {
        merged.push({ label: cat.name, slug: cat.slug });
      }
      seen.add(cat.slug);
    });
    return merged;
  }, [apiCategories]);

  const cartCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + line.price * line.quantity,
    0,
  );

  const bestItems = useMemo(
    () => items.filter((_, index) => index % 3 === 0 || index < 4).slice(0, 8),
    [items],
  );

  const filteredItems = useMemo(() => {
    let next = [...items];
    if (!search.trim()) {
      if (categorySlug === "best") next = bestItems;
      else next = items.filter((it) => it.category_slug === categorySlug);
    }
    if (sort === "price-low")
      next.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-high")
      next.sort((a, b) => Number(b.price) - Number(a.price));
    return next;
  }, [bestItems, categorySlug, items, search, sort]);

  const recommended = useMemo(() => bestItems.slice(0, 5), [bestItems]);

  const openModal = (item) => {
    setModal(item);
    setNotes("");
    setQuantity(1);
    setSelectedAddons([]);
    setSelectedSize(drinkSizeOptions[0]); // Default to Regular
  };

  const confirmAdd = () => {
    if (!modal) return;

    const isDrink = modal.category_slug === "drinks";
    const addonsToAdd = [];
    let addonPrice = 0;

    if (isDrink && selectedSize) {
      addonsToAdd.push(`Size: ${selectedSize.name}`);
      addonPrice = selectedSize.price;
    } else {
      selectedAddons.forEach((addon) => {
        addonsToAdd.push(`${addon.name} +${peso(addon.price)}`);
        addonPrice += addon.price;
      });
    }

    addLine({
      id: modal.id,
      name: modal.name,
      price: Number(modal.price) + addonPrice,
      quantity,
      notes,
      addons: addonsToAdd,
      basePrice: Number(modal.price),
      addonPrice,
    });
    toast.success("Added to cart");
    setModal(null);
  };

  const getTotalItemPrice = () => {
    if (!modal) return 0;
    const isDrink = modal.category_slug === "drinks";
    let total = Number(modal.price);
    if (isDrink && selectedSize) {
      total += selectedSize.price;
    } else {
      selectedAddons.forEach((addon) => {
        total += addon.price;
      });
    }
    return total;
  };

  return (
    <div className="min-h-screen bg-cream-100 text-earth-800">
      <PageHeader
        title="Menu Browsing"
        showBack
        onBack={() => navigate("/")}
        right={
          <Link
            to="/kiosk/cart"
            className="relative inline-flex min-h-12 items-center gap-2 rounded-2xl bg-earth-800 px-4 py-3 text-sm font-black text-cream-50 shadow"
          >
            <ShoppingBag className="h-5 w-5" />
            Cart
            {cartCount ? (
              <span className="absolute -right-2 -top-2 grid h-7 min-w-7 place-items-center rounded-full bg-matcha-500 px-2 text-xs text-cream-50">
                {cartCount}
              </span>
            ) : null}
          </Link>
        }
      />

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[1fr_360px]">
        <section className="min-w-0 space-y-5">
          <div className="akasia-card rounded-[1.75rem] p-4 sm:p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-matcha-700" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search meals, drinks, desserts..."
                  className="min-h-16 w-full rounded-3xl border border-cream-300 bg-cream-50 py-3 pl-14 pr-4 text-lg font-semibold text-earth-800"
                />
              </div>
              <div className="flex min-w-fit items-center gap-2 rounded-3xl border border-cream-300 bg-cream-50 px-4 py-3">
                <SlidersHorizontal className="h-5 w-5 text-matcha-700" />
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="border-0 bg-transparent text-base font-black"
                >
                  <option value="recommended">Recommended</option>
                  <option value="price-low">Price: Low to high</option>
                  <option value="price-high">Price: High to low</option>
                </select>
              </div>
            </div>
          </div>

          <nav className="flex gap-3 overflow-x-auto pb-2">
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategorySlug(c.slug);
                }}
                className={`min-h-16 shrink-0 rounded-3xl border px-6 text-lg font-black ${
                  c.slug === categorySlug && !search.trim()
                    ? "border-matcha-700 bg-matcha-700 text-cream-50 shadow-lg"
                    : "border-cream-300 bg-cream-50 text-earth-700 hover:border-matcha-300"
                }`}
              >
                {c.label}
              </button>
            ))}
          </nav>

          <section className="akasia-card rounded-[1.75rem] p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.18em] text-matcha-700">
                  <Sparkles className="h-4 w-4" />
                  AI Recommended Meals
                </p>
                <h2 className="akasia-heading mt-1 text-2xl font-black text-earth-800">
                  Popular picks for today
                </h2>
              </div>
              <Clock className="h-7 w-7 text-matcha-700" />
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {recommended.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openModal(item)}
                  className="min-w-[230px] rounded-3xl border border-cream-300 bg-cream-50 p-4 text-left hover:-translate-y-1 hover:border-matcha-300 hover:shadow-lg"
                >
                  <div
                    className={`mb-3 h-28 rounded-3xl bg-gradient-to-br ${itemTone(index)} p-4`}
                  >
                    <div className="grid h-full place-items-center rounded-2xl bg-cream-50/75">
                      <Utensils className="h-10 w-10 text-matcha-700" />
                    </div>
                  </div>
                  <p className="line-clamp-1 text-lg font-black text-earth-800">
                    {item.name}
                  </p>
                  <p className="mt-1 text-sm font-bold text-earth-600">
                    {peso(item.price)}
                  </p>
                </button>
              ))}
            </div>
          </section>

          {loading ? (
            <div className="akasia-card rounded-[1.75rem] p-8 text-center text-lg font-bold text-earth-600">
              Loading fresh menu items...
            </div>
          ) : (
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item, index) => (
                <article
                  key={item.id}
                  className="akasia-card overflow-hidden rounded-[1.75rem] transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <button
                    type="button"
                    onClick={() => openModal(item)}
                    className="block w-full text-left"
                  >
                    <div
                      className={`h-44 bg-gradient-to-br ${itemTone(index)} p-5`}
                    >
                      <div className="flex h-full items-end justify-between rounded-3xl bg-cream-50/72 p-4">
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-matcha-700 px-3 py-1 text-xs font-black text-cream-50">
                            <Star className="h-3.5 w-3.5 fill-current" />
                            {index % 2 ? "4.8" : "Top pick"}
                          </span>
                        </div>
                        <Utensils className="h-12 w-12 text-matcha-700" />
                      </div>
                    </div>
                    <div className="space-y-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="akasia-heading text-xl font-black text-earth-800">
                          {item.name}
                        </h3>
                        <p className="shrink-0 text-lg font-black text-matcha-700">
                          {peso(item.price)}
                        </p>
                      </div>
                      <p className="line-clamp-2 min-h-10 text-base font-medium text-earth-600">
                        {item.description ||
                          "Freshly prepared AKASIA favorite."}
                      </p>
                    </div>
                  </button>
                  <div className="px-5 pb-5">
                    <button
                      type="button"
                      onClick={() => openModal(item)}
                      className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-matcha-500 text-base font-black text-cream-50 shadow-lg shadow-matcha-700/15 hover:bg-matcha-700"
                    >
                      Quick Add
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </section>

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="akasia-card rounded-[1.75rem] p-5">
              <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
                Sticky Cart
              </p>
              <h2 className="akasia-heading mt-1 text-2xl font-black text-earth-800">
                Your order
              </h2>
              <div className="mt-4 max-h-64 space-y-3 overflow-y-auto">
                {lines.length ? (
                  lines.slice(0, 5).map((line, index) => (
                    <div
                      key={`${line.id}-${index}`}
                      className="flex justify-between gap-3 rounded-2xl bg-cream-100 p-3"
                    >
                      <div>
                        <p className="font-black text-earth-800">
                          {line.quantity}x {line.name}
                        </p>
                        <p className="text-sm font-semibold text-earth-600">
                          {peso(line.price * line.quantity)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="rounded-2xl bg-matcha-50 p-4 text-sm font-bold text-earth-600">
                    Add a meal to begin. Your order summary will stay here.
                  </p>
                )}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-cream-300 pt-4 text-lg font-black">
                <span>Total</span>
                <span>{peso(subtotal)}</span>
              </div>
              <Link
                to="/kiosk/cart"
                className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-earth-800 text-base font-black text-cream-50"
              >
                Checkout
                <ChevronRight className="h-5 w-5" />
              </Link>
            </div>

            <div className="akasia-card rounded-[1.75rem] p-5">
              <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
                Frequently Ordered Together
              </p>
              <div className="mt-4 space-y-3">
                {recommended.slice(0, 3).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openModal(item)}
                    className="flex w-full items-center justify-between rounded-2xl border border-cream-300 bg-cream-50 p-3 text-left hover:border-matcha-300"
                  >
                    <span className="font-black text-earth-800">
                      {item.name}
                    </span>
                    <Plus className="h-5 w-5 text-matcha-700" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-cream-300 bg-cream-50/95 p-3 shadow-2xl backdrop-blur lg:hidden">
        <Link
          to="/kiosk/cart"
          className="mx-auto flex min-h-16 max-w-xl items-center justify-between rounded-3xl bg-earth-800 px-5 text-lg font-black text-cream-50"
        >
          <span>{cartCount} items</span>
          <span>{peso(subtotal)} - View cart</span>
        </Link>
      </div>

      {modal ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-earth-900/55 p-3 backdrop-blur-sm md:items-center">
          <div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-[2rem] border border-cream-300 bg-cream-50 shadow-2xl">
            <div className="grid gap-0 md:grid-cols-[0.9fr_1.1fr]">
              <div className="akasia-food-visual min-h-72 p-6">
                <div className="flex h-full min-h-64 items-end rounded-[1.5rem] bg-cream-50/72 p-5">
                  <div>
                    <span className="inline-flex items-center gap-2 rounded-full bg-matcha-700 px-4 py-2 text-sm font-black text-cream-50">
                      <Flame className="h-4 w-4" />
                      Customer favorite
                    </span>
                    <h3 className="akasia-heading mt-4 text-4xl font-black text-earth-800">
                      {modal.name}
                    </h3>
                    <p className="mt-2 text-2xl font-black text-matcha-700">
                      {peso(modal.price)}
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-5 sm:p-7">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-matcha-700">
                  Product details
                </p>
                <p className="mt-3 text-lg font-semibold leading-relaxed text-earth-600">
                  {modal.description ||
                    "Freshly prepared with AKASIA house ingredients."}
                </p>

                <div className="mt-5 rounded-3xl bg-matcha-50 p-4">
                  <p className="font-black text-earth-800">Ingredients</p>
                  <p className="mt-1 text-sm font-semibold text-earth-600">
                    Seasonal vegetables, house sauce, steamed rice pairing, and
                    chef garnish.
                  </p>
                </div>

                {modal.category_slug === "drinks" ? (
                  <div className="mt-5">
                    <p className="mb-2 font-black text-earth-800">Size</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {drinkSizeOptions.map((size) => (
                        <button
                          key={size.name}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={`min-h-12 rounded-2xl border px-3 text-sm font-black ${
                            selectedSize?.name === size.name
                              ? "border-matcha-700 bg-matcha-700 text-cream-50"
                              : "border-cream-300 bg-cream-50 text-earth-700"
                          }`}
                        >
                          {size.name}{" "}
                          {size.price > 0 ? `+${peso(size.price)}` : ""}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="mt-5">
                      <p className="mb-2 font-black text-earth-800">Add-ons</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {addonOptions.map((addon) => {
                          const active = selectedAddons.some(
                            (a) => a.name === addon.name,
                          );
                          return (
                            <button
                              key={addon.name}
                              type="button"
                              onClick={() =>
                                setSelectedAddons((prev) =>
                                  active
                                    ? prev.filter((a) => a.name !== addon.name)
                                    : [...prev, addon],
                                )
                              }
                              className={`min-h-12 rounded-2xl border px-3 text-sm font-black ${
                                active
                                  ? "border-matcha-700 bg-matcha-700 text-cream-50"
                                  : "border-cream-300 bg-cream-50 text-earth-700"
                              }`}
                            >
                              {addon.name} +{peso(addon.price)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-[160px_1fr]">
                  <div>
                    <p className="mb-2 font-black text-earth-800">Quantity</p>
                    <div className="flex min-h-14 items-center justify-between rounded-2xl border border-cream-300 bg-cream-50 px-2">
                      <button
                        type="button"
                        onClick={() => setQuantity((v) => Math.max(1, v - 1))}
                        className="grid h-10 w-10 place-items-center rounded-xl bg-matcha-100"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="text-xl font-black">{quantity}</span>
                      <button
                        type="button"
                        onClick={() => setQuantity((v) => v + 1)}
                        className="grid h-10 w-10 place-items-center rounded-xl bg-matcha-100"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-2 block font-black text-earth-800">
                      Notes
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={2}
                      placeholder="No onions, less sauce, allergy note..."
                      className="w-full rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-base"
                    />
                  </div>
                </div>

                <div className="mt-5 rounded-3xl bg-cream-100 p-4 text-sm font-bold text-earth-600">
                  Nutrition note: balanced serving with optional add-ons. Ask
                  staff for allergen help.
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="min-h-14 flex-1 rounded-2xl border border-cream-300 bg-cream-50 text-base font-black text-earth-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmAdd}
                    className="min-h-14 flex-[1.4] rounded-2xl bg-matcha-500 text-base font-black text-cream-50 shadow-lg shadow-matcha-700/20 hover:bg-matcha-700"
                  >
                    Add to Cart - {peso(getTotalItemPrice() * quantity)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
