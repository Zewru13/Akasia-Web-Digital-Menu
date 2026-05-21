import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Clock,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  ShoppingBag,
  Sparkles,
  Wallet,
} from "lucide-react";
import PageHeader from "../../components/PageHeader";
import { createKioskOrder } from "../../lib/drfApi";
import { useCartStore } from "../../stores/useCartStore";

const peso = (value) => `PHP ${Number(value || 0).toFixed(0)}`;

export default function KioskCart() {
  const navigate = useNavigate();
  const lines = useCartStore((s) => s.lines);
  const setQty = useCartStore((s) => s.setQty);
  const clear = useCartStore((s) => s.clear);
  const pendingReceipt = useCartStore((s) => s.pendingReceipt);
  const setPendingReceipt = useCartStore((s) => s.setPendingReceipt);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const prepTime = useMemo(
    () => Math.max(8, Math.min(28, 8 + lines.length * 4)),
    [lines.length],
  );

  const placeOrder = async () => {
    if (!lines.length) {
      toast.error("Your cart is empty");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        customer_note: note,
        items: lines.map((l) => ({
          menu_item: l.id,
          quantity: l.quantity,
          line_note: [l.notes, ...(l.addons || [])].filter(Boolean).join(" | "),
        })),
      };
      const res = await createKioskOrder(payload);
      if (res.success && res.data?.reference_code) {
        clear();
        setPendingReceipt(res.data.reference_code);
        navigate(
          `/kiosk/receipt/${encodeURIComponent(res.data.reference_code)}`,
          {
            replace: true,
          },
        );
      } else {
        toast.error(res.message || "Could not create order");
      }
    } catch (e) {
      toast.error(e.message || "Could not create order");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 pb-28 text-earth-800">
      <PageHeader title="Cart & Checkout" />
      {pendingReceipt && (
        <div className="bg-matcha-700 px-4 py-3 text-center">
          <p className="text-sm font-semibold text-cream-50">
            You have a pending order. &nbsp;
            <Link
              to={`/kiosk/receipt/${encodeURIComponent(pendingReceipt)}`}
              className="font-black underline hover:text-cream-100"
            >
              Return to receipt
            </Link>
          </p>
        </div>
      )}
      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[1fr_380px]">
        <section className="space-y-4">
          <div className="akasia-card rounded-[1.75rem] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
                  Order Summary
                </p>
                <h2 className="akasia-heading mt-1 text-3xl font-black text-earth-800">
                  Review your meal
                </h2>
              </div>
              <ShoppingBag className="h-9 w-9 text-matcha-700" />
            </div>
          </div>

          {!lines.length ? (
            <div className="akasia-card rounded-[1.75rem] p-8 text-center">
              <p className="text-xl font-black text-earth-800">No items yet.</p>
              <Link
                to="/kiosk/menu"
                className="mt-5 inline-flex min-h-14 items-center rounded-2xl bg-matcha-500 px-6 text-base font-black text-cream-50"
              >
                Browse menu
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {lines.map((line, idx) => (
                <li
                  key={`${line.id}-${idx}`}
                  className="akasia-card rounded-[1.75rem] p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex gap-4">
                      <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-matcha-100 text-matcha-700">
                        <ReceiptText className="h-9 w-9" />
                      </div>
                      <div>
                        <p className="akasia-heading text-2xl font-black text-earth-800">
                          {line.name}
                        </p>
                        {line.notes ? (
                          <p className="mt-1 text-sm font-semibold text-earth-600">
                            Note: {line.notes}
                          </p>
                        ) : null}
                        {line.addons?.length ? (
                          <p className="mt-1 text-sm font-semibold text-earth-600">
                            {line.addons.join(", ")}
                          </p>
                        ) : null}
                        <p className="mt-2 text-lg font-black text-matcha-700">
                          {peso(line.price * line.quantity)}
                        </p>
                      </div>
                    </div>
                    <div className="flex min-h-14 items-center justify-between rounded-2xl border border-cream-300 bg-cream-50 px-2 sm:w-40">
                      <button
                        type="button"
                        className="grid h-11 w-11 place-items-center rounded-xl bg-matcha-100 text-earth-800"
                        onClick={() => setQty(idx, line.quantity - 1)}
                        aria-label={`Decrease ${line.name}`}
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <span className="text-xl font-black">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        className="grid h-11 w-11 place-items-center rounded-xl bg-matcha-100 text-earth-800"
                        onClick={() => setQty(idx, line.quantity + 1)}
                        aria-label={`Increase ${line.name}`}
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {lines.length ? (
            <div className="akasia-card rounded-[1.75rem] p-5">
              <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                Whole-order note
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Table request, allergy note, packaging preference..."
                className="mt-3 w-full rounded-3xl border border-cream-300 bg-cream-50 px-4 py-3 text-base font-semibold"
              />
            </div>
          ) : null}
        </section>

        <aside className="space-y-4">
          <div className="akasia-card rounded-[1.75rem] p-5">
            <p className="text-sm font-black uppercase tracking-[0.2em] text-matcha-700">
              Payment
            </p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3 rounded-3xl border-2 border-matcha-500 bg-matcha-50 p-4">
                <Wallet className="h-8 w-8 text-matcha-700" />
                <div>
                  <p className="text-lg font-black text-earth-800">Cash</p>
                  <p className="text-sm font-bold text-earth-600">
                    Pay at cashier after checkout
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-3xl bg-cream-100 p-4">
                <Clock className="h-7 w-7 text-matcha-700" />
                <div>
                  <p className="font-black text-earth-800">
                    Estimated preparation
                  </p>
                  <p className="text-sm font-bold text-earth-600">
                    {prepTime} minutes after payment
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-3xl bg-cream-100 p-4">
                <Printer className="h-7 w-7 text-matcha-700" />
                <div>
                  <p className="font-black text-earth-800">Digital receipt</p>
                  <p className="text-sm font-bold text-earth-600">
                    QR and order number included
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3 border-t border-cream-300 pt-5">
              <div className="flex justify-between text-base font-bold text-earth-600">
                <span>Subtotal</span>
                <span>{peso(subtotal)}</span>
              </div>
              <div className="flex justify-between text-2xl font-black text-earth-800">
                <span>Total</span>
                <span>{peso(subtotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting || !lines.length}
              onClick={placeOrder}
              className="mt-5 flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-matcha-500 px-5 text-lg font-black text-cream-50 shadow-xl shadow-matcha-700/20 hover:bg-matcha-700 disabled:opacity-60"
            >
              {submitting ? "Creating order..." : "Checkout & Get Receipt"}
            </button>
            <p className="mt-3 text-center text-sm font-bold text-earth-600">
              Bring your reference code to the cashier for cash payment.
            </p>
          </div>

          <div className="akasia-card rounded-[1.75rem] p-5">
            <p className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.18em] text-matcha-700">
              <Sparkles className="h-4 w-4" />
              Smart Upsell
            </p>
            <p className="mt-2 text-lg font-black text-earth-800">
              Add a matcha iced tea at the counter.
            </p>
            <p className="mt-1 text-sm font-bold text-earth-600">
              A calm pairing for rich meals and desserts.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
