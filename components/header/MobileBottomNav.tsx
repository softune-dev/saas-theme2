"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { useCart } from "@/components/cart/CartContext";
import {
  AccountIcon,
  BagIcon,
  CategoriesIcon,
  HomeIcon,
  ShopIcon,
} from "@/components/ui/NavIcons";

// Bazaar is the marketplace theme: busy, commercial, the cart is the point.
// So the middle slot is a raised round cart button in the brand colour with
// the count on it, sitting in a notch cut out of a white bar with rounded top
// corners. The four other tabs are icon + label, active ones in brand colour
// with a sliding dot under them.

const LEFT = [
  { key: "home", href: "/", label: "Home", Icon: HomeIcon },
  { key: "shop", href: "/shop", label: "Shop", Icon: ShopIcon },
] as const;
const RIGHT = [
  { key: "categories", href: "/categories", label: "Categories", Icon: CategoriesIcon },
  { key: "account", href: "/login", label: "Account", Icon: AccountIcon },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const { itemCount, openDrawer } = useCart();
  const hidden = pathname === "/checkout" || pathname.startsWith("/checkout/");

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--sf-bottom-nav", hidden ? "0px" : "72px");
    return () => {
      root.style.removeProperty("--sf-bottom-nav");
    };
  }, [hidden]);

  if (hidden) return null;

  const tab = ({ key, href, label, Icon }: (typeof LEFT)[number] | (typeof RIGHT)[number]) => {
    const active = isActive(pathname, href);
    return (
      <Link
        key={key}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`relative flex h-[60px] flex-col items-center justify-center gap-0.5 pt-1 text-[10px] font-semibold ${
          active ? "text-[var(--brand)]" : "text-[var(--muted-foreground)]"
        }`}
      >
        <Icon className="size-6" />
        <span>{label}</span>
        {active ? (
          <motion.span
            layoutId="bazaar-nav-dot"
            className="absolute bottom-0.5 size-1 rounded-full bg-[var(--brand)]"
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          />
        ) : null}
      </Link>
    );
  };

  return (
    <>
      <div aria-hidden className="h-[72px] lg:hidden" />
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
        <div className="relative rounded-t-3xl border-t border-[var(--border)] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(15,23,42,0.10)]">
          <div className="grid grid-cols-5 items-end px-1">
            {LEFT.map(tab)}
            <div className="flex justify-center">
              <button
                type="button"
                onClick={openDrawer}
                aria-label="Cart"
                className="relative -mt-7 flex size-[60px] items-center justify-center rounded-full bg-[var(--brand)] text-[var(--brand-fg)] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.35)] ring-[5px] ring-[var(--background)] transition-transform active:scale-95"
              >
                <BagIcon className="size-7" />
                {itemCount > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex size-[22px] items-center justify-center rounded-full bg-white text-[11px] font-bold leading-none text-[var(--brand)] shadow ring-1 ring-black/10">
                    {itemCount}
                  </span>
                ) : null}
              </button>
            </div>
            {RIGHT.map(tab)}
          </div>
        </div>
      </nav>
    </>
  );
}
