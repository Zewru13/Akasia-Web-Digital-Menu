import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../providers/useAuth";
import PageHeader from "../components/PageHeader";
import * as api from "../lib/drfApi";

const Home = () => {
  const { user, role, loading } = useAuth();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    if (!user) return undefined;
    const run = () => {
      api
        .getPendingPaymentOrders()
        .then((r) => {
          if (r.success) setPending((r.data || []).length);
        })
        .catch(() => {});
    };
    run();
    const t = setInterval(run, 3000);
    return () => clearInterval(t);
  }, [user]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-cream-100 text-earth-800">
      <PageHeader title="Staff home" showBack={false} />
      <div className="mx-auto max-w-6xl px-4 py-8">
        {loading ? (
          <p className="text-earth-600">Loading session…</p>
        ) : !user ? (
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-8 shadow-sm">
            <p className="text-earth-600">Please sign in.</p>
            <Link to="/login" className="mt-4 inline-block font-semibold text-matcha-700">
              Go to login
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="rounded-2xl border border-matcha-300 bg-gradient-to-br from-matcha-50 via-cream-50 to-clay-100 p-8 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-widest text-matcha-700">
                AKASIA RESTAURANT
              </p>
              <h2 className="mt-2 text-2xl font-bold text-earth-800">
                {user.full_name || user.employee_id}
              </h2>
              <p className="mt-2 text-earth-600">
                Role: <span className="font-semibold capitalize">{role}</span>
              </p>
            </div>

            <div className="rounded-2xl border border-clay-300 bg-clay-100 px-4 py-3 text-sm font-semibold text-earth-800 shadow-sm">
              Orders awaiting payment (live):{" "}
              <strong className="font-mono text-lg">{pending}</strong>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {["admin", "cashier"].includes(role) ? (
                <Link
                  to="/cashier"
                  className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow ring-1 ring-cream-200 transition hover:border-matcha-300 hover:ring-matcha-200"
                >
                  <h3 className="text-lg font-bold text-earth-800">Cashier desk</h3>
                  <p className="mt-2 text-sm text-earth-600">Payment queue, scan reference, edit unpaid orders.</p>
                </Link>
              ) : null}
              {["admin", "kitchen"].includes(role) ? (
                <Link
                  to="/kitchen"
                  className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow ring-1 ring-cream-200 transition hover:border-matcha-300 hover:ring-matcha-200"
                >
                  <h3 className="text-lg font-bold text-earth-800">Kitchen board</h3>
                  <p className="mt-2 text-sm text-earth-600">Preparing → ready → completed.</p>
                </Link>
              ) : null}
              {role === "admin" ? (
                <Link
                  to="/admin"
                  className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow ring-1 ring-cream-200 transition hover:border-matcha-300 hover:ring-matcha-200"
                >
                  <h3 className="text-lg font-bold text-earth-800">Admin</h3>
                  <p className="mt-2 text-sm text-earth-600">Staff, menu, orders, daily cashier sales.</p>
                </Link>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;
