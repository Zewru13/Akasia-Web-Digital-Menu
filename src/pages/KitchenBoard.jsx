import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, ChefHat, Clock3, Flame, Moon, RefreshCw, SunMedium } from "lucide-react";
import PageHeader from "../components/PageHeader";
import * as api from "../lib/drfApi";

const POLL_MS = 2500;

const stageStyles = {
  queued: "bg-cream-200 text-earth-800",
  preparing: "bg-yellow-100 text-yellow-900",
  ready: "bg-matcha-600 text-cream-50",
  completed: "bg-earth-800 text-cream-50",
};

function minutesFrom(value) {
  if (!value) return 7;
  const created = new Date(value).getTime();
  if (Number.isNaN(created)) return 7;
  return Math.max(1, Math.round((Date.now() - created) / 60000));
}

export default function KitchenBoard() {
  const [orders, setOrders] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [dark, setDark] = useState(true);

  const load = async () => {
    try {
      const res = await api.getKitchenQueue();
      if (res.success) setOrders(res.data || []);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    void load();
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, []);

  const run = async (id, fn) => {
    setBusyId(id);
    try {
      await fn();
      toast.success("Kitchen status updated");
      void load();
    } catch (e) {
      toast.error(e.message || "Failed");
    } finally {
      setBusyId(null);
    }
  };

  const counts = useMemo(
    () => ({
      queued: orders.filter((o) => o.kitchen_stage === "queued").length,
      preparing: orders.filter((o) => o.kitchen_stage === "preparing").length,
      ready: orders.filter((o) => o.kitchen_stage === "ready").length,
    }),
    [orders],
  );

  return (
    <div className={`min-h-[calc(100vh-4rem)] ${dark ? "bg-earth-900 text-cream-50" : "bg-cream-100 text-earth-800"}`}>
      <PageHeader
        title="Kitchen Dashboard"
        right={
          <button
            type="button"
            onClick={() => setDark((value) => !value)}
            className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-cream-300 bg-cream-50 px-4 text-sm font-black text-earth-800"
          >
            {dark ? <SunMedium className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            {dark ? "Light" : "Dark"}
          </button>
        }
      />
      <main className="mx-auto max-w-7xl px-4 py-5">
        <section className={`mb-5 rounded-[1.75rem] p-5 ${dark ? "bg-earth-800" : "akasia-card"}`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.25em] text-matcha-300">
                Auto-refreshing Queue
              </p>
              <h2 className="akasia-heading mt-1 text-3xl font-black">Live kitchen flow</h2>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-matcha-700 px-4 py-3 text-sm font-black text-cream-50">
              <RefreshCw className="h-5 w-5 animate-spin [animation-duration:2.5s]" />
              Refreshes every 2.5s
            </div>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {[
              ["Queued", counts.queued],
              ["Preparing", counts.preparing],
              ["Ready", counts.ready],
            ].map(([label, value]) => (
              <div key={label} className={`rounded-3xl p-5 ${dark ? "bg-earth-900/70" : "bg-cream-100"}`}>
                <p className="text-sm font-bold opacity-75">{label}</p>
                <p className="mt-1 text-4xl font-black">{value}</p>
              </div>
            ))}
          </div>
        </section>

        {!orders.length ? (
          <div className={`rounded-[1.75rem] p-10 text-center text-lg font-bold ${dark ? "bg-earth-800" : "akasia-card"}`}>
            No active kitchen orders.
          </div>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {orders.map((o) => {
            const stage = o.kitchen_stage || "queued";
            const age = minutesFrom(o.created_at || o.created || o.updated_at);
            const priority = age >= 15;
            return (
              <article
                key={o.id}
                className={`rounded-[1.75rem] border p-5 shadow-xl ${
                  dark ? "border-earth-700 bg-earth-800" : "border-cream-300 bg-cream-50"
                } ${priority ? "ring-4 ring-alert/50" : ""}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-4xl font-black text-matcha-300">{o.reference_code}</p>
                    <span className={`mt-3 inline-flex rounded-full px-4 py-2 text-sm font-black capitalize ${stageStyles[stage] || stageStyles.queued}`}>
                      {stage}
                    </span>
                  </div>
                  <div className={`rounded-3xl p-4 text-center ${dark ? "bg-earth-900" : "bg-cream-100"}`}>
                    <Clock3 className="mx-auto h-7 w-7 text-matcha-300" />
                    <p className="mt-1 text-3xl font-black">{age}m</p>
                  </div>
                </div>

                {priority ? (
                  <div className="mt-4 flex items-center gap-2 rounded-2xl bg-alert px-4 py-3 text-sm font-black text-cream-50">
                    <Flame className="h-5 w-5" />
                    Priority order
                  </div>
                ) : null}

                <ul className="mt-5 space-y-3 text-xl font-black">
                  {o.items?.map((it) => (
                    <li key={it.id} className={`rounded-2xl p-4 ${dark ? "bg-earth-900/70" : "bg-cream-100"}`}>
                      {it.quantity}x {it.menu_item_name}
                    </li>
                  ))}
                </ul>

                {o.customer_note ? (
                  <p className={`mt-4 rounded-2xl p-4 text-base font-bold ${dark ? "bg-matcha-900 text-matcha-100" : "bg-matcha-50 text-earth-700"}`}>
                    Note: {o.customer_note}
                  </p>
                ) : null}

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={busyId === o.id || stage !== "queued"}
                    onClick={() => run(o.id, () => api.kitchenMarkPreparing(o.id))}
                    className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-earth-700 px-3 text-sm font-black text-cream-50 disabled:opacity-35"
                  >
                    <ChefHat className="h-5 w-5" />
                    Preparing
                  </button>
                  <button
                    type="button"
                    disabled={busyId === o.id || stage !== "preparing"}
                    onClick={() => run(o.id, () => api.kitchenMarkReady(o.id))}
                    className="min-h-16 rounded-2xl bg-matcha-600 px-3 text-sm font-black text-cream-50 disabled:opacity-35"
                  >
                    Ready
                  </button>
                  <button
                    type="button"
                    disabled={busyId === o.id || stage !== "ready"}
                    onClick={() => run(o.id, () => api.kitchenMarkCompleted(o.id))}
                    className="flex min-h-16 items-center justify-center gap-2 rounded-2xl bg-cream-50 px-3 text-sm font-black text-earth-800 disabled:opacity-35"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    Completed
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
