"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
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


// Little coloured stickers, drawn inline so there is nothing to download.
const STICKER: Record<Stage | "none", { from: string; to: string; glyph: ReactNode }> = {
  placed: { from: "#60a5fa", to: "#2563eb", glyph: <path d="M4 8l8-4 8 4v8l-8 4-8-4V8zm0 0l8 4m0 0l8-4m-8 4v8" /> },
  confirmed: { from: "#4ade80", to: "#16a34a", glyph: <path d="M5 12.5l4.5 4.5L19 7.5" /> },
  shipped: { from: "#fbbf24", to: "#f97316", glyph: <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm10 0a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" /> },
  delivered: { from: "#34d399", to: "#059669", glyph: <path d="M4 11l8-7 8 7v9H4zM9.5 20v-5h5v5" /> },
  cancelled: { from: "#fb7185", to: "#e11d48", glyph: <path d="M6 6l12 12M18 6L6 18" /> },
  refunded: { from: "#a78bfa", to: "#7c3aed", glyph: <path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 12" transform="translate(0 -3)" /> },
  none: { from: "#94a3b8", to: "#64748b", glyph: <path d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4" /> },
};

function Sticker({ kind }: { kind: Stage | "none" }) {
  const { from, to, glyph } = STICKER[kind];
  const id = `g-${kind}`;
  return (
    <motion.svg
      width="72"
      height="72"
      viewBox="0 0 24 24"
      initial={{ scale: 0.4, rotate: -12, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.1 }}
      className="drop-shadow-lg"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="11.5" fill={`url(#${id})`} />
      <ellipse cx="9" cy="6.5" rx="5" ry="2.4" fill="#fff" opacity="0.22" />
      <g fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" transform="translate(2.4 2.4) scale(0.8)">
        {glyph}
      </g>
    </motion.svg>
  );
}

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
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-5 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOrders(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Order status"
              className="relative max-h-[85dvh] w-full max-w-sm overflow-y-auto rounded-3xl bg-[var(--background)] px-6 pb-7 pt-8 text-center shadow-2xl"
              initial={{ scale: 0.92, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 8, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOrders(null)}
                aria-label="Close"
                className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-xl leading-none text-[var(--muted-foreground)] hover:bg-black/5 hover:text-[var(--foreground)]"
              >
                ×
              </button>

              {orders.length === 0 ? (
                <div className="flex flex-col items-center gap-4">
                  <Sticker kind="none" />
                  <div>
                    <p className="text-lg font-semibold text-[var(--foreground)]">No order found</p>
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      Check the order number or phone number and try again.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="space-y-7">
                  {orders.map((o) => {
                    const at = STEPS.findIndex((s) => s.key === o.stage);
                    return (
                      <li key={o.order_number} className="border-t border-[var(--border)] pt-6 first:border-t-0 first:pt-0">
                        <div className="flex flex-col items-center">
                          <Sticker kind={o.stage} />
                          <p className="mt-3 text-xl font-semibold text-[var(--foreground)]">
                            {HEADLINE[o.stage]}
                          </p>
                          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                            {o.order_number} · {formatDate(o.placed_at)}
                          </p>
                        </div>
                        {at >= 0 ? (
                          <div className="mt-5 text-left">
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
