"use client";

import { formatTaka } from "@/lib/utils";
import { useCart } from "@/components/cart/CartContext";

/**
 * The store's delivery zones with what each costs for this cart; tapping one
 * applies its price. Picking a district above selects the matching zone for
 * the shopper, and they can still change it here. Rates are the merchant's
 * per-product delivery charges, and drop to "Free" once the cart passes the
 * free-delivery amount.
 */
export function DeliveryRates({ roundedClass = "" }: { roundedClass?: string }) {
  const { items, deliveryLocations, selectedDeliveryLocation, setDeliveryLocation, freeDeliveryThreshold, subtotal } = useCart();
  if (deliveryLocations.length === 0) return null;
  const free = freeDeliveryThreshold > 0 && subtotal >= freeDeliveryThreshold;

  const feeFor = (loc: string) =>
    items
      .filter((i) => !i.product.freeDelivery && (i.product.deliveryCharges?.length ?? 0) > 0)
      .reduce((max, i) => {
        const m = i.product.deliveryCharges.find((dc) => dc.name === loc);
        return m ? Math.max(max, m.charge) : max;
      }, 0);

  return (
    <section className="text-left">
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-[var(--foreground)]">
        Shipping
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {deliveryLocations.map((loc) => {
          const on = loc === selectedDeliveryLocation;
          const fee = feeFor(loc);
          return (
            <li key={loc}>
              <button
                type="button"
                onClick={() => setDeliveryLocation(loc)}
                aria-pressed={on}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 border px-4 py-3 text-left text-sm transition-colors ${roundedClass} ${
                  on
                    ? "border-[var(--brand)] bg-[var(--brand)]/5"
                    : "border-stone-200 text-stone-500 hover:border-[var(--brand)]/50"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${
                      on ? "border-[var(--brand)] bg-[var(--brand)]" : "border-stone-300"
                    }`}
                  >
                    {on ? <span className="size-1.5 rounded-full bg-[var(--background)]" /> : null}
                  </span>
                  <span className={on ? "font-semibold text-[var(--foreground)]" : ""}>{loc}</span>
                </span>
                <span className={`tabular-nums ${on ? "font-semibold text-[var(--brand)]" : ""}`}>
                  {free || fee === 0 ? "Free" : formatTaka(fee)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
