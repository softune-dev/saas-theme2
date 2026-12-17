"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";

export type SelectOption = { value: string; label: string; alt?: string };

const MAX_SHOWN = 60;

/**
 * A dropdown you can type into. Built for the 64-district / 500-thana lists:
 * the options are lowercased once, filtering is a plain `includes` over at
 * most a few hundred strings, and only the first 60 matches are ever put in
 * the DOM, so it stays instant on a cheap phone. English and Bangla both
 * match (`alt` carries the other spelling).
 */
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  invalid = false,
  inputClassName,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder: string;
  disabled?: boolean;
  invalid?: boolean;
  /** The theme's own input look, so this matches the other fields. */
  inputClassName: string;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();

  const keyed = useMemo(
    () => options.map((o) => ({ o, k: `${o.label} ${o.alt ?? ""}`.toLowerCase() })),
    [options],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options.slice(0, MAX_SHOWN);
    const starts: SelectOption[] = [];
    const rest: SelectOption[] = [];
    for (const { o, k } of keyed) {
      if (!k.includes(q)) continue;
      (k.startsWith(q) ? starts : rest).push(o);
      if (starts.length >= MAX_SHOWN) break;
    }
    return starts.concat(rest).slice(0, MAX_SHOWN);
  }, [query, keyed, options]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent | TouchEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("touchstart", away);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("touchstart", away);
    };
  }, [open]);

  // Keep the highlighted row in view while arrowing through a long list.
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const selected = options.find((o) => o.value === value);

  function pick(o: SelectOption) {
    onChange(o.value);
    setOpen(false);
    setQuery("");
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, shown.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && open && shown[active]) {
      e.preventDefault();
      pick(shown[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={wrap} className="relative">
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        autoComplete="off"
        disabled={disabled}
        placeholder={placeholder}
        value={open ? query : selected?.label ?? ""}
        onFocus={() => {
          setQuery("");
          setActive(0);
          setOpen(true);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onKeyDown={onKey}
        className={`${inputClassName} pr-10 ${invalid ? "!border-red-500" : ""} ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
      />
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className={`pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-stone-400 transition-transform ${open ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 8l5 5 5-5" />
      </svg>

      {open ? (
        <ul
          id={listId}
          ref={list}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto overscroll-contain border border-stone-300 bg-[var(--background)] py-1 shadow-xl"
        >
          {shown.length === 0 ? (
            <li className="px-3.5 py-3 text-sm text-stone-500">No match</li>
          ) : (
            shown.map((o, i) => (
              <li
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(o);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-[15px] text-[var(--foreground)] ${
                  i === active ? "bg-stone-100" : ""
                } ${o.value === value ? "font-semibold" : ""}`}
              >
                <span className="truncate">{o.label}</span>
                {o.alt ? <span className="shrink-0 text-xs text-stone-400">{o.alt}</span> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
