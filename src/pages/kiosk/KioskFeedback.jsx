import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { MessageSquareText, Send, Star } from "lucide-react";
import PageHeader from "../../components/PageHeader";
import { submitKioskFeedback, getKioskReceipt } from "../../lib/drfApi";

export default function KioskFeedback() {
  const { ref } = useParams();
  const navigate = useNavigate();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load order to check if paid and not already rated
  const loadOrder = useCallback(async () => {
    if (!ref) return;
    setLoading(true);
    try {
      const res = await getKioskReceipt(ref);
      if (res.success) {
        setOrder(res.data);
        // Check if order is not paid, redirect back
        if (res.data.payment_status !== "paid") {
          toast.error("Order must be paid before rating");
          navigate(`/kiosk/receipt/${encodeURIComponent(ref)}`, {
            replace: true,
          });
          return;
        }
        // Check if already rated
        if (res.data.has_rated) {
          toast.info("You have already rated this order");
          navigate(`/kiosk/receipt/${encodeURIComponent(ref)}`, {
            replace: true,
          });
          return;
        }
      }
    } catch (e) {
      toast.error(e.message || "Could not load order");
    } finally {
      setLoading(false);
    }
  }, [ref, navigate]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const submit = async () => {
    if (!ref) return;
    setBusy(true);
    try {
      await submitKioskFeedback(ref, { rating, comment });
      toast.success("Thank you for your feedback");
      // Go back to receipt QR immediately after rating
      navigate(`/kiosk/receipt/${encodeURIComponent(ref)}`, { replace: true });
      return;
    } catch (e) {
      toast.error(e.message || "Could not save feedback");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream-100">
        <p className="text-earth-700">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 text-earth-800">
      <PageHeader title="Customer Feedback" />
      <main className="mx-auto max-w-2xl px-4 py-6">
        <section className="akasia-card rounded-[2rem] p-6 sm:p-8">
          <div className="text-center">
            <MessageSquareText className="mx-auto h-12 w-12 text-matcha-700" />
            <p className="mt-4 text-sm font-black uppercase tracking-[0.25em] text-matcha-700">
              AKASIA Feedback
            </p>
            <h1 className="akasia-heading mt-2 text-4xl font-black text-earth-800">
              How was your visit?
            </h1>
            <p className="mt-2 text-base font-bold text-earth-600">
              Order reference{" "}
              <span className="font-mono text-earth-800">{ref}</span>
            </p>
          </div>

          <div className="mt-8 space-y-6">
            <div>
              <p className="mb-3 text-center text-lg font-black text-earth-800">
                Tap a rating
              </p>
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`grid min-h-16 place-items-center rounded-2xl border text-lg font-black ${
                      n <= rating
                        ? "border-matcha-700 bg-matcha-700 text-cream-50"
                        : "border-cream-300 bg-cream-50 text-earth-700"
                    }`}
                    aria-label={`${n} star rating`}
                  >
                    <Star className="h-7 w-7 fill-current" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-black uppercase tracking-[0.16em] text-earth-600">
                Comment
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                placeholder="Tell us what felt great or what we can improve."
                className="mt-3 w-full rounded-3xl border border-cream-300 bg-cream-50 px-4 py-3 text-base font-semibold"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={submit}
              className="flex min-h-16 w-full items-center justify-center gap-2 rounded-3xl bg-matcha-500 text-lg font-black text-cream-50 shadow-xl shadow-matcha-700/20 hover:bg-matcha-700 disabled:opacity-60"
            >
              <Send className="h-5 w-5" />
              {busy ? "Sending..." : "Submit feedback"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
