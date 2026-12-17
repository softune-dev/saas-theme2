"use client";

import { formatTaka } from "@/lib/utils";
import { useCart } from "./CartContext";

/** Progress toward free delivery: a bar with the message centred under it.
 * Shows only when the store has the rule on and the cart would otherwise pay
 * for delivery (same condition as FreeDeliveryNote). */
export function FreeDeliveryBar({ className = "" }: { className?: string }) {
  const { freeDeliveryThreshold, subtotal, hasChargedItems } = useCart();
  if (!freeDeliveryThreshold || !hasChargedItems) return null;
  const left = freeDeliveryThreshold - subtotal;
  const done = left <= 0;
  const pct = Math.max(4, Math.min(100, Math.round((subtotal / freeDeliveryThreshold) * 100)));
  return (
    <div className={className}>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={done ? 100 : pct}
        className="h-2 w-full overflow-hidden rounded-full bg-stone-200"
      >
        <div
          className="h-full rounded-full bg-[var(--brand)] transition-[width] duration-500 ease-out"
          style={{ width: `${done ? 100 : pct}%` }}
        />
      </div>
      <p className="mt-2 text-center text-xs font-medium text-stone-600">
        {done ? "You've got free delivery" : `Add ${formatTaka(left)} more for free delivery`}
      </p>
    </div>
  );
}
