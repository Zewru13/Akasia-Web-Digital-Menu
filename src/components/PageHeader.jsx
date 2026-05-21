import { ArrowLeft, Leaf } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * @param {{ title: string; showBack?: boolean; onBack?: () => void; right?: import("react").ReactNode }} props
 */
export default function PageHeader({ title, showBack = true, onBack, right = null }) {
  const navigate = useNavigate();
  const go = () => {
    if (onBack) onBack();
    else navigate(-1);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-cream-300 bg-cream-50/95 shadow-sm backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="akasia-logo-mark h-12 w-12 shrink-0 rounded-2xl" aria-hidden>
            <Leaf className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-black uppercase tracking-[0.22em] text-matcha-700">
              AKASIA
            </p>
            <h1 className="akasia-heading truncate text-xl font-black text-earth-800 sm:text-2xl">
              {title}
            </h1>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {right}
          {showBack ? (
            <button
              type="button"
              onClick={go}
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-matcha-700 bg-matcha-700 px-4 py-3 text-sm font-black text-cream-50 shadow-sm hover:bg-matcha-800"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Back
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
