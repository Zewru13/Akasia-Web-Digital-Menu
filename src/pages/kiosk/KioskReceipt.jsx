import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ChefHat,
  Clock3,
  CookingPot,
  ReceiptText,
  Star,
} from "lucide-react";
import PageHeader from "../../components/PageHeader";
import { getKioskReceipt } from "../../lib/drfApi";
import { useCartStore } from "../../stores/useCartStore";

const peso = (value) => `PHP ${Number(value || 0).toFixed(0)}`;

const statusLabel = (o) => {
  if (o.payment_status === "pending") return "Awaiting cash payment";
  if (o.payment_status === "paid") {
    if (o.kitchen_stage === "completed") return "Completed";
    if (o.kitchen_stage === "ready") return "Ready for pickup";
    if (o.kitchen_stage === "preparing") return "Preparing";
    return "Paid - in kitchen queue";
  }
  return o.payment_status || "Order received";
};

const trackerSteps = [
  ["pending", "Payment", Clock3],
  ["preparing", "Preparing", ChefHat],
  ["ready", "Ready", CookingPot],
  ["completed", "Complete", CheckCircle2],
];

function activeIndex(order) {
  if (!order) return 0;
  if (order.payment_status === "pending") return 0;
  if (order.kitchen_stage === "ready") return 2;
  if (order.kitchen_stage === "completed") return 3;
  return 1;
}

export default function KioskReceipt() {
  const { ref } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [showNewOrderDialog, setShowNewOrderDialog] = useState(false);
  const [showPaymentSuccess, setShowPaymentSuccess] = useState(false);
  const [wasPaid, setWasPaid] = useState(false);
  const clearPendingReceipt = useCartStore((s) => s.clearPendingReceipt);

  const load = useCallback(async () => {
    if (!ref) return;
    try {
      const res = await getKioskReceipt(ref);
      if (res.success) {
        const newOrder = res.data;
        setOrder(newOrder);

        // Show payment success message when payment status changes to paid
        if (!wasPaid && newOrder.payment_status === "paid") {
          setWasPaid(true);
          setShowPaymentSuccess(true);
          clearPendingReceipt();
        }
      }
    } catch (e) {
      toast.error(e.message || "Could not load order");
    }
  }, [ref, wasPaid, clearPendingReceipt]);

  useEffect(() => {
    const id = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(id);
  }, [load]);

  useEffect(() => {
    if (!ref) return undefined;
    const t = setInterval(() => void load(), 4000);
    return () => clearInterval(t);
  }, [ref, load]);

  const wait = useMemo(() => {
    const count =
      order?.items?.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0,
      ) || 1;
    return Math.min(30, Math.max(8, 8 + count * 3));
  }, [order]);

  if (!ref) {
    return <p className="p-6 text-earth-600">Missing reference.</p>;
  }

  const qrValue = order?.reference_code || ref;
  const current = activeIndex(order);
  const canRate = order?.payment_status === "paid" && !order?.has_rated;

  return (
    <div className="min-h-screen bg-cream-100 pb-24 text-earth-800">
      <PageHeader
        title="Order Tracking & Receipt"
        onBack={() => {
          // If unpaid, keep the user on the same receipt flow.
          // After payment, send them back to the start ordering flow.
          const paid = order?.payment_status === "paid";
          navigate(
            paid ? "/kiosk/menu" : `/kiosk/receipt/${encodeURIComponent(ref)}`,
          );
        }}
      />
      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 lg:grid-cols-[0.95fr_1.05fr]">
        {!order ? (
          <div className="akasia-card rounded-[1.75rem] p-8 text-lg font-bold text-earth-600">
            Loading receipt...
          </div>
        ) : (
          <>
            <section className="akasia-card animate-receipt rounded-[2rem] p-5 sm:p-7">
              <div className="text-center">
                <ReceiptText className="mx-auto h-12 w-12 text-matcha-700" />
                <p className="mt-4 text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
                  Animated Digital Receipt
                </p>
                <h2 className="akasia-heading mt-2 text-4xl font-black text-earth-800">
                  Order #{order.reference_code}
                </h2>
                <p className="mt-2 text-base font-bold text-earth-600">
                  Show this QR at the cashier. Cash payment only.
                </p>
              </div>

              <div className="mt-7 flex justify-center">
                <div className="rounded-[1.75rem] bg-cream-50 p-4 shadow-inner ring-2 ring-matcha-100">
                  <QRCodeSVG value={qrValue} size={210} level="M" />
                </div>
              </div>

              <div className="mt-7 rounded-3xl bg-matcha-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                    Current status
                  </span>
                  <span className="status-pill bg-matcha-700 text-cream-50">
                    {statusLabel(order)}
                  </span>
                </div>
                <p className="mt-3 text-sm font-bold text-earth-600">
                  Estimated waiting time: {wait} minutes after payment.
                </p>
              </div>

              {canRate ? (
                <Link
                  to={`/kiosk/feedback/${encodeURIComponent(order.reference_code)}`}
                  className="mt-5 flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-cream-300 bg-cream-50 text-base font-black text-earth-800 shadow-sm"
                >
                  <Star className="h-5 w-5 text-matcha-700" />
                  Rate this order
                </Link>
              ) : null}
            </section>

            <section className="space-y-5">
              <div className="akasia-card rounded-[2rem] p-5 sm:p-7">
                <p className="text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
                  Live Kitchen Queue Preview
                </p>
                <h2 className="akasia-heading mt-2 text-3xl font-black text-earth-800">
                  Track your order
                </h2>
                <div className="mt-7 grid grid-cols-4 gap-2">
                  {trackerSteps.map(([key, label, stepIcon], index) => {
                    const StepIcon = stepIcon;
                    const done = index <= current;
                    return (
                      <div key={key} className="relative text-center">
                        <div
                          className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl ${
                            done
                              ? "bg-matcha-700 text-cream-50 shadow-lg"
                              : "bg-cream-200 text-earth-500"
                          }`}
                        >
                          <StepIcon className="h-7 w-7" />
                        </div>
                        <p className="mt-2 text-xs font-black uppercase text-earth-700">
                          {label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="akasia-card rounded-[2rem] p-5 sm:p-7">
                <p className="text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
                  Order Summary
                </p>
                <ul className="mt-5 space-y-3">
                  {order.items?.map((line) => (
                    <li
                      key={line.id}
                      className="flex justify-between gap-3 rounded-2xl bg-cream-100 p-4"
                    >
                      <span className="text-base font-black text-earth-800">
                        {line.quantity}x {line.menu_item_name}
                      </span>
                      <span className="font-black text-earth-800">
                        {peso(Number(line.unit_price) * line.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 flex justify-between border-t border-cream-300 pt-4 text-2xl font-black text-earth-800">
                  <span>Total</span>
                  <span>{peso(order.total_amount)}</span>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    // If already paid, just start the new order flow.
                    if (order?.payment_status === "paid") {
                      navigate("/kiosk/menu");
                      return;
                    }
                    setShowNewOrderDialog(true);
                  }}
                  className="flex min-h-14 items-center justify-center rounded-2xl bg-earth-800 text-base font-black text-cream-50 shadow"
                >
                  New order
                </button>
              </div>
            </section>
          </>
        )}
      </main>

      {showPaymentSuccess ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] border border-matcha-300 bg-cream-50 p-6 text-center shadow-2xl sm:p-8">
            <CheckCircle2 className="mx-auto h-16 w-16 text-matcha-700" />
            <h2 className="akasia-heading mt-4 text-3xl font-black text-earth-800">
              Payment Successful!
            </h2>
            <p className="mt-3 text-base font-semibold text-earth-600">
              Your order has been confirmed and sent to the kitchen.
            </p>
            <p className="mt-2 text-sm font-semibold text-earth-600">
              Order Reference:{" "}
              <span className="font-mono font-black text-earth-800">{ref}</span>
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowPaymentSuccess(false);
                }}
                className="flex min-h-12 items-center justify-center rounded-2xl bg-matcha-500 text-base font-black text-cream-50 hover:bg-matcha-700"
              >
                Continue Tracking Order
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowPaymentSuccess(false);
                  navigate("/kiosk/menu");
                }}
                className="flex min-h-12 items-center justify-center rounded-2xl border border-cream-300 bg-cream-50 text-base font-black text-earth-800"
              >
                Start New Order
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showNewOrderDialog ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-earth-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[2rem] border border-cream-300 bg-cream-50 p-6 shadow-2xl sm:p-8">
            <p className="text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
              Action Warning
            </p>
            <h2 className="akasia-heading mt-3 text-2xl font-black text-earth-800">
              Starting a new order?
            </h2>
            <p className="mt-2 text-base font-semibold text-earth-600">
              Your current receipt will be void. You must complete payment at
              the cashier first to save this order.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => {
                  setShowNewOrderDialog(false);
                  navigate("/kiosk/menu");
                }}
                className="flex min-h-12 items-center justify-center rounded-2xl bg-matcha-500 text-base font-black text-cream-50 hover:bg-matcha-700"
              >
                Yes, start new order
              </button>
              <button
                type="button"
                onClick={() => setShowNewOrderDialog(false)}
                className="flex min-h-12 items-center justify-center rounded-2xl border border-cream-300 bg-cream-50 text-base font-black text-earth-800"
              >
                Cancel, keep this receipt
              </button>
            </div>
            <p className="mt-4 text-center text-xs font-bold text-earth-600">
              Pay first to keep your order. Ask the cashier at the counter.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
