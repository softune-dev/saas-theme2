"use client";

import { FormEvent, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.API_URL ||
  "http://localhost:8000";

type Stage = "placed" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
type Tracked = { order_number: string; stage: Stage; placed_at: string };

// The happy path, in order. Cancelled and refunded step off it, so they show
// as a plain note instead of a progress bar.
const STEPS: { key: Stage; label: string }[] = [
  { key: "placed", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "On the way" },
  { key: "delivered", label: "Delivered" },
];

const HEADLINE: Record<Stage, string> = {
  placed: "Order received",
  confirmed: "Order confirmed",
  shipped: "On its way to you",
  delivered: "Delivered",
  cancelled: "Order cancelled",
  refunded: "Order refunded",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function TrackOrderClient({ host }: { host: string }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<Tracked[] | null>(null);

  // Escape closes the result.
  useEffect(() => {
    if (orders === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOrders(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [orders]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 3) {
      setError("Enter your order number or the phone number you ordered with.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/site/${host}/orders/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (res.status === 429) {
        setError("Too many tries. Please wait a few minutes and try again.");
        return;
      }
      if (!res.ok) throw new Error();
      setOrders(((await res.json()) as { orders: Tracked[] }).orders);
    } catch {
      setError("Couldn't check right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-lg px-6 py-12 md:py-20">
      <h1 className="font-display text-3xl leading-tight tracking-tight text-[var(--foreground)] md:text-4xl">
        Track your order
      </h1>
      <p className="mt-3 text-sm text-[var(--muted-foreground)]">
        Enter your order number (like ORD-1042) or the phone number you ordered with.
      </p>

      <form onSubmit={submit} className="mt-8 space-y-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          inputMode="text"
          autoComplete="off"
          placeholder="Order number or phone number"
          aria-label="Order number or phone number"
          className="h-12 w-full border border-[var(--border)] bg-transparent px-4 text-base text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)] focus:border-[var(--foreground)] rounded-[var(--theme-btn-radius,0px)]"
        />
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="h-12 w-full bg-[var(--brand)] text-sm font-semibold uppercase tracking-[0.14em] text-[var(--brand-fg,#fff)] transition-opacity hover:opacity-90 disabled:opacity-60 rounded-[var(--theme-btn-radius,0px)]"
        >
          {loading ? "Checking…" : "Track order"}
        </button>
      </form>

      <AnimatePresence>
        {orders !== null ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-xs sm:items-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOrders(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Order status"
              className="max-h-[85dvh] w-full max-w-md overflow-y-auto bg-[var(--background)] p-6 shadow-2xl rounded-[calc(var(--theme-btn-radius,0px)*1.5)]"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl text-[var(--foreground)]">Order status</h2>
                <button
                  type="button"
                  onClick={() => setOrders(null)}
                  aria-label="Close"
                  className="-mr-2 p-2 text-xl leading-none text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                >
                  ×
                </button>
              </div>

              {orders.length === 0 ? (
                <p className="py-4 text-sm text-[var(--muted-foreground)]">
                  We couldn&apos;t find an order with that number. Check it and try again.
                </p>
              ) : (
                <ul className="space-y-6">
                  {orders.map((o) => {
                    const at = STEPS.findIndex((s) => s.key === o.stage);
                    return (
                      <li key={o.order_number} className="border-t border-[var(--border)] pt-5 first:border-t-0 first:pt-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="font-semibold text-[var(--foreground)]">{o.order_number}</span>
                          <span className="text-xs text-[var(--muted-foreground)]">{formatDate(o.placed_at)}</span>
                        </div>
                        <p
                          className={`mt-1 text-lg font-medium ${
                            at < 0 ? "text-red-600" : "text-[var(--brand)]"
                          }`}
                        >
                          {HEADLINE[o.stage]}
                        </p>
                        {at >= 0 ? (
                          <div className="mt-4">
                            <div className="flex gap-1.5">
                              {STEPS.map((s, i) => (
                                <span
                                  key={s.key}
                                  className={`h-1.5 flex-1 rounded-full ${
                                    i <= at ? "bg-[var(--brand)]" : "bg-[var(--border)]"
                                  }`}
                                />
                              ))}
                            </div>
                            <div className="mt-2 flex justify-between gap-1 text-[10px] uppercase tracking-wider text-[var(--muted-foreground)]">
                              {STEPS.map((s, i) => (
                                <span key={s.key} className={i === at ? "font-semibold text-[var(--foreground)]" : ""}>
                                  {s.label}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
