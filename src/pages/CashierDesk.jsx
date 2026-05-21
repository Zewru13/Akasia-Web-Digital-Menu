import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  Banknote,
  Clock,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import * as api from "../lib/drfApi";
import { getKioskMenu } from "../lib/drfApi";

const POLL_MS = 2500;
const peso = (value) => `PHP ${Number(value || 0).toFixed(0)}`;

export default function CashierDesk() {
  const [queue, setQueue] = useState([]);
  const [refInput, setRefInput] = useState("");
  const [order, setOrder] = useState(null);
  const [lines, setLines] = useState([]);
  const [note, setNote] = useState("");
  const [menuItems, setMenuItems] = useState([]);
  const [addId, setAddId] = useState("");
  const [busy, setBusy] = useState(false);
  const [stats, setStats] = useState(null);
  const [showSales, setShowSales] = useState(false);

  const refreshQueue = async () => {
    try {
      const res = await api.getPendingPaymentOrders();
      if (res.success) setQueue(res.data || []);
    } catch {
      /* ignore poll errors */
    }
  };

  const refreshStats = async () => {
    try {
      const res = await api.getCashierStats();
      if (res.success) setStats(res);
    } catch {
      /* ignore poll errors */
    }
  };

  const loadMenu = async () => {
    try {
      const res = await getKioskMenu({});
      if (res.success) setMenuItems(res.items || []);
    } catch {
      /* optional */
    }
  };

  useEffect(() => {
    void loadMenu();
    void refreshStats();
  }, []);

  useEffect(() => {
    void refreshQueue();
    void refreshStats();
    const t = setInterval(() => {
      void refreshQueue();
      void refreshStats();
    }, POLL_MS);
    return () => clearInterval(t);
  }, []);

  const syncLinesFromOrder = (o) => {
    if (!o) {
      setLines([]);
      setNote("");
      return;
    }
    setNote(o.customer_note || "");
    setLines(
      (o.items || []).map((it) => ({
        id: it.id,
        menu_item: it.menu_item,
        menu_item_name: it.menu_item_name,
        quantity: it.quantity,
        unit_price: it.unit_price,
        line_note: it.line_note || "",
      })),
    );
  };

  const loadOrder = async (o) => {
    setOrder(o);
    syncLinesFromOrder(o);
  };

  const lookup = async (code) => {
    const c = (code || "").trim().toUpperCase();
    if (!c) {
      toast.error("Enter reference or scan QR value");
      return;
    }
    setBusy(true);
    try {
      const res = await api.lookupOrderByReference(c);
      if (res.success && res.data) {
        await loadOrder(res.data);
        toast.success("Order loaded");
      }
    } catch (e) {
      toast.error(e.message || "Not found");
    } finally {
      setBusy(false);
    }
  };

  const setQty = (idx, q) => {
    const n = Math.max(0, q);
    setLines((prev) => {
      const next = [...prev];
      if (!next[idx]) return prev;
      if (n === 0) next.splice(idx, 1);
      else next[idx] = { ...next[idx], quantity: n };
      return next;
    });
  };

  const addLine = () => {
    const id = Number(addId);
    if (!id) return;
    const mi = menuItems.find((m) => m.id === id);
    if (!mi) return;
    setLines((prev) => [
      ...prev,
      {
        id: `new-${Date.now()}`,
        menu_item: mi.id,
        menu_item_name: mi.name,
        quantity: 1,
        unit_price: mi.price,
        line_note: "",
      },
    ]);
    setAddId("");
  };

  const saveEdits = async () => {
    if (!order || order.payment_status !== "pending") return;
    if (!lines.length) {
      toast.error("Order needs at least one item");
      return;
    }
    setBusy(true);
    try {
      const res = await api.patchOrderItems(order.id, {
        customer_note: note,
        items: lines.map((l) => ({
          menu_item: l.menu_item,
          quantity: l.quantity,
          line_note: l.line_note || "",
        })),
      });
      if (res.success && res.data) {
        await loadOrder(res.data);
        toast.success("Order updated");
        void refreshQueue();
      }
    } catch (e) {
      toast.error(e.message || "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const pay = async () => {
    if (!order || order.payment_status !== "pending") return;
    setBusy(true);
    try {
      const res = await api.markOrderPaid(order.id);
      if (res.success && res.data) {
        await loadOrder(res.data);
        toast.success("Marked paid - sent to kitchen");
        void refreshQueue();
      }
    } catch (e) {
      toast.error(e.message || "Could not mark paid");
    } finally {
      setBusy(false);
    }
  };

  const canEdit = order?.payment_status === "pending";
  const subtotal = useMemo(
    () => lines.reduce((s, l) => s + Number(l.unit_price) * l.quantity, 0),
    [lines],
  );
  const queueTotal = queue.reduce(
    (sum, item) => sum + Number(item.total_amount || 0),
    0,
  );

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-cream-100 text-earth-800">
      <PageHeader title="Cashier Dashboard" />
      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 xl:grid-cols-[320px_1fr_340px]">
        <aside className="space-y-4">
          <section className="akasia-card rounded-[1.75rem] p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
              Fast Lookup
            </p>
            <div className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-matcha-700" />
                <input
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                  maxLength={8}
                  className="min-h-14 w-full rounded-2xl border border-cream-300 bg-cream-50 pl-10 pr-3 font-mono text-xl font-black uppercase"
                  placeholder="A1B2"
                />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void lookup(refInput)}
                className="min-h-14 rounded-2xl bg-matcha-500 px-5 text-sm font-black text-cream-50 hover:bg-matcha-700 disabled:opacity-50"
              >
                Load
              </button>
            </div>
          </section>

          <section className="akasia-card rounded-[1.75rem] p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
              Queue Management
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-3xl bg-matcha-50 p-4">
                <p className="text-sm font-bold text-earth-600">Waiting</p>
                <p className="text-3xl font-black text-earth-800">
                  {queue.length}
                </p>
              </div>
              <div className="rounded-3xl bg-cream-100 p-4">
                <p className="text-sm font-bold text-earth-600">Unpaid</p>
                <p className="text-2xl font-black text-earth-800">
                  {peso(queueTotal)}
                </p>
              </div>
            </div>
            <ul className="mt-4 max-h-[430px] space-y-2 overflow-y-auto">
              {queue.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => void lookup(o.reference_code)}
                    className="flex w-full items-center justify-between rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-left hover:border-matcha-300"
                  >
                    <span className="font-mono text-xl font-black">
                      {o.reference_code}
                    </span>
                    <span className="status-pill bg-cream-200 text-earth-800">
                      {peso(o.total_amount)}
                    </span>
                  </button>
                </li>
              ))}
              {!queue.length ? (
                <p className="rounded-2xl bg-matcha-50 p-4 text-sm font-bold text-earth-600">
                  No orders waiting.
                </p>
              ) : null}
            </ul>
          </section>

          <section className="akasia-card rounded-[1.75rem] p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
              <TrendingUp className="mb-1 inline h-4 w-4" /> Daily Sales
            </p>
            <div className="mt-4 space-y-3">
              <div className="rounded-3xl bg-matcha-50 p-4">
                <p className="text-sm font-bold text-earth-600">Orders</p>
                <p className="text-3xl font-black text-earth-800">
                  {stats?.order_count || 0}
                </p>
              </div>
              <div className="rounded-3xl bg-cream-100 p-4">
                <p className="text-sm font-bold text-earth-600">Total Sales</p>
                <p className="text-2xl font-black text-matcha-700">
                  {peso(stats?.total_sales || 0)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSales(!showSales)}
              className="mt-4 w-full rounded-2xl bg-matcha-500 py-3 text-sm font-black text-cream-50 hover:bg-matcha-700"
            >
              {showSales ? "Hide" : "View"} Sales Records
            </button>
          </section>
        </aside>

        <section className="akasia-card rounded-[1.75rem] p-5">
          {!order ? (
            <div className="grid min-h-[520px] place-items-center text-center">
              <div>
                <ReceiptText className="mx-auto h-16 w-16 text-matcha-700" />
                <h2 className="akasia-heading mt-4 text-3xl font-black text-earth-800">
                  Load an order
                </h2>
                <p className="mt-2 max-w-md text-base font-bold text-earth-600">
                  Scan or type the reference code to verify payment, edit unpaid
                  items, print receipt, or manage exceptions.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-300 pb-5">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
                    Current Order
                  </p>
                  <p className="font-mono text-4xl font-black text-earth-800">
                    {order.reference_code}
                  </p>
                </div>
                <span
                  className={`status-pill ${
                    canEdit
                      ? "bg-cream-200 text-earth-800"
                      : "bg-matcha-700 text-cream-50"
                  }`}
                >
                  {canEdit ? "Unpaid - editable" : "Paid"}
                </span>
              </div>

              <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                Customer note
              </label>
              <textarea
                value={note}
                disabled={!canEdit}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="w-full rounded-3xl border border-cream-300 bg-cream-50 px-4 py-3 text-base font-semibold disabled:bg-cream-100"
              />

              <div className="overflow-hidden rounded-3xl border border-cream-300">
                <table className="w-full text-left">
                  <thead className="bg-matcha-50 text-xs uppercase tracking-[0.14em] text-earth-600">
                    <tr>
                      <th className="px-4 py-3">Item</th>
                      <th className="px-4 py-3">Qty</th>
                      <th className="px-4 py-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-300 bg-cream-50">
                    {lines.map((line, idx) => (
                      <tr key={line.id}>
                        <td className="px-4 py-4">
                          <p className="font-black text-earth-800">
                            {line.menu_item_name}
                          </p>
                          <p className="text-sm font-bold text-earth-600">
                            {peso(line.unit_price)} each
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <div className="inline-flex items-center gap-2 rounded-2xl bg-cream-100 p-1">
                            <button
                              disabled={!canEdit}
                              type="button"
                              className="grid h-9 w-9 place-items-center rounded-xl bg-cream-50 disabled:opacity-40"
                              onClick={() => setQty(idx, line.quantity - 1)}
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="w-7 text-center font-black">
                              {line.quantity}
                            </span>
                            <button
                              disabled={!canEdit}
                              type="button"
                              className="grid h-9 w-9 place-items-center rounded-xl bg-cream-50 disabled:opacity-40"
                              onClick={() => setQty(idx, line.quantity + 1)}
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right font-black">
                          {peso(Number(line.unit_price) * line.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {canEdit ? (
                <div className="flex flex-wrap gap-2">
                  <select
                    value={addId}
                    onChange={(e) => setAddId(e.target.value)}
                    className="min-h-12 min-w-0 flex-1 rounded-2xl border border-cream-300 bg-cream-50 px-3 text-sm font-bold"
                  >
                    <option value="">Add menu item...</option>
                    {menuItems.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} - {peso(m.price)}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addLine}
                    className="min-h-12 rounded-2xl bg-earth-800 px-5 text-sm font-black text-cream-50"
                  >
                    Add item
                  </button>
                </div>
              ) : null}

              <div className="flex justify-between border-t border-cream-300 pt-5 text-3xl font-black text-earth-800">
                <span>Total</span>
                <span>{peso(subtotal)}</span>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <button
                  disabled={!canEdit || busy}
                  type="button"
                  onClick={() => void saveEdits()}
                  className="min-h-14 rounded-2xl bg-earth-800 px-4 text-sm font-black text-cream-50 disabled:opacity-50"
                >
                  Save changes
                </button>
                <button
                  disabled={!canEdit || busy}
                  type="button"
                  onClick={() => void pay()}
                  className="min-h-14 rounded-2xl bg-matcha-500 px-4 text-sm font-black text-cream-50 disabled:opacity-50"
                >
                  Verify cash
                </button>
                <button
                  type="button"
                  onClick={() => toast.success("Receipt sent to printer")}
                  className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-cream-300 bg-cream-50 px-4 text-sm font-black text-earth-800"
                >
                  <Printer className="h-4 w-4" />
                  Print
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toast.error("Refund/cancel requires manager approval")
                  }
                  className="flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-alert bg-cream-50 px-4 text-sm font-black text-alert"
                >
                  <RotateCcw className="h-4 w-4" />
                  Refund/Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <section className="akasia-card rounded-[1.75rem] p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
              Daily Sales
            </p>
            <div className="mt-4 space-y-3">
              <div className="rounded-3xl bg-matcha-700 p-5 text-cream-50">
                <p className="text-sm font-bold text-matcha-100">
                  Separate cashier view
                </p>
                <p className="mt-1 text-3xl font-black">
                  {peso(stats?.total_sales || 0)}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-3xl bg-cream-100 p-4">
                  <Banknote className="h-6 w-6 text-matcha-700" />
                  <p className="mt-2 text-sm font-bold text-earth-600">
                    Orders
                  </p>
                  <p className="text-xl font-black">
                    {stats?.order_count || 0}
                  </p>
                </div>
                <div className="rounded-3xl bg-cream-100 p-4">
                  <Clock className="h-6 w-6 text-matcha-700" />
                  <p className="mt-2 text-sm font-bold text-earth-600">
                    Waiting
                  </p>
                  <p className="text-xl font-black">{queue.length}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="akasia-card rounded-[1.75rem] p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
              Status Indicators
            </p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3 rounded-2xl bg-cream-100 p-3">
                <span className="h-3 w-3 rounded-full bg-cream-300" />
                <span className="font-bold">Pending cash</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-matcha-50 p-3">
                <span className="h-3 w-3 rounded-full bg-matcha-700" />
                <span className="font-bold">Paid and sent</span>
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-3">
                <ShieldAlert className="h-5 w-5 text-alert" />
                <span className="font-bold">Manager action</span>
              </div>
            </div>
          </section>
        </aside>
      </main>

      {showSales && stats?.orders ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-[2rem] border border-cream-300 bg-cream-50 p-6 shadow-2xl sm:p-8">
            <h2 className="akasia-heading text-2xl font-black text-earth-800">
              Sales Records - {stats?.date}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-2xl bg-matcha-50 p-4">
                <p className="text-sm font-bold text-earth-600">Total Orders</p>
                <p className="mt-2 text-3xl font-black text-matcha-700">
                  {stats?.order_count || 0}
                </p>
              </div>
              <div className="rounded-2xl bg-cream-100 p-4">
                <p className="text-sm font-bold text-earth-600">Total Sales</p>
                <p className="mt-2 text-3xl font-black text-earth-800">
                  {peso(stats?.total_sales || 0)}
                </p>
              </div>
            </div>

            <div className="mt-6 max-h-96 overflow-y-auto rounded-2xl border border-cream-300">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-matcha-50 text-xs uppercase tracking-[0.14em] text-earth-600">
                  <tr>
                    <th className="px-4 py-3 text-left">Reference</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-300">
                  {(stats?.orders || []).map((o) => (
                    <tr key={o.id} className="bg-cream-50 hover:bg-cream-100">
                      <td className="px-4 py-3 font-mono font-bold text-earth-800">
                        {o.reference_code}
                      </td>
                      <td className="px-4 py-3 text-right font-black text-matcha-700">
                        {peso(o.total_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={() => setShowSales(false)}
              className="mt-6 w-full rounded-2xl bg-matcha-500 py-3 text-sm font-black text-cream-50 hover:bg-matcha-700"
            >
              Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
