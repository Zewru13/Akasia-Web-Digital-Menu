import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarClock,
  Leaf,
  ShoppingBag,
  Store,
  Utensils,
} from "lucide-react";

const Splash = () => {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [orderType, setOrderType] = useState("Dine In");
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const displayDate = useMemo(
    () =>
      new Intl.DateTimeFormat("en-PH", {
        weekday: "long",
        month: "long",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(now),
    [now],
  );

  const start = () => {
    if (busy) return;
    setBusy(true);
    setTimeout(() => navigate("/kiosk/menu"), 450);
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-cream-100 text-earth-800">
      <div className="pointer-events-none absolute left-8 top-24 h-20 w-20 animate-float rounded-[2rem] bg-matcha-100/80" />
      <div className="pointer-events-none absolute right-10 top-16 h-28 w-28 animate-float rounded-full bg-cream-200/70 [animation-delay:1.2s]" />
      <div className="pointer-events-none absolute bottom-16 left-1/4 h-16 w-16 animate-float rounded-[1.5rem] bg-matcha-200/70 [animation-delay:2s]" />

      <section className="mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-5 py-6 lg:grid-cols-[1.03fr_0.97fr] lg:px-10">
        <div className="space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="akasia-logo-mark h-20 w-20 rounded-[1.6rem]">
                <Leaf className="h-10 w-10" />
              </div>
              <div>
                <p className="text-sm font-black uppercase tracking-[0.32em] text-matcha-700">
                  AKASIA
                </p>
                <h1 className="akasia-heading text-5xl font-black leading-none text-earth-800 md:text-7xl">
                  AKASIA
                </h1>
                <p className="mt-2 text-xl font-bold text-earth-600">
                  Restaurant Kiosk
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-2 rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-sm font-bold text-earth-700 shadow-sm">
              <CalendarClock className="h-5 w-5 text-matcha-700" />
              {displayDate}
            </div>
          </div>

          <div className="akasia-card overflow-hidden rounded-[2rem]">
            <div className="akasia-food-visual relative min-h-[310px] p-7 sm:min-h-[380px]">
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(44,29,17,0.72),rgba(44,29,17,0.18),rgba(255,252,246,0.18))]" />
              <div className="relative max-w-lg text-cream-50">
                <p className="text-sm font-black uppercase tracking-[0.28em] text-matcha-100">
                  MANGAN TAYO KAKABSAT!
                </p>
                <h2 className="akasia-heading mt-4 text-4xl font-black leading-tight sm:text-5xl">
                  Calm ordering, fresh meals, quick service.
                </h2>
                <p className="mt-4 text-lg font-semibold text-cream-100">
                  Pick your favorites, review clearly, then pay cash at the
                  cashier.
                </p>
              </div>
            </div>
          </div>
        </div>

        <aside className="akasia-card rounded-[2rem] p-5 sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.25em] text-matcha-700">
                Welcome
              </p>
              <h2 className="akasia-heading mt-1 text-3xl font-black text-earth-800">
                Start your order
              </h2>
            </div>
            <Utensils className="h-9 w-9 text-matcha-700" />
          </div>

          <div className="space-y-5">
            <div>
              <p className="mb-3 text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                Order type
              </p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Dine In", Store],
                  ["Take Out", ShoppingBag],
                ].map(([item, orderIcon]) => {
                  const OrderIcon = orderIcon;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setOrderType(item)}
                      className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-3xl border text-lg font-black ${
                        orderType === item
                          ? "border-matcha-700 bg-matcha-700 text-cream-50 shadow-lg"
                          : "border-cream-300 bg-cream-50 text-earth-800 hover:border-matcha-300"
                      }`}
                    >
                      <OrderIcon className="h-7 w-7" />
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={start}
              disabled={busy}
              className="mt-2 flex min-h-24 w-full items-center justify-center rounded-[1.75rem] bg-matcha-500 px-6 text-2xl font-black text-cream-50 shadow-xl shadow-matcha-700/20 hover:bg-matcha-700 disabled:opacity-70"
            >
              {busy ? "Opening menu..." : "Start Ordering"}
            </button>
          </div>
        </aside>
      </section>
    </main>
  );
};

export default Splash;
