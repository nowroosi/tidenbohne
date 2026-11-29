"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { SearchSuggestion } from "@/app/api/suche/vorschlaege/route";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { cx } from "@/lib/cx";

interface SearchFieldProps {
  defaultValue?: string;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
}

/**
 * Pill search field with live suggestions (design system: SearchField),
 * implemented as an ARIA combobox: arrow keys move, Enter opens, Escape closes.
 */
export function SearchField({
  defaultValue = "",
  placeholder = "Kaffee, Herkunft, Geschmack …",
  className,
  autoFocus,
}: SearchFieldProps) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState(defaultValue);
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/suche/vorschlaege?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        setResults(response.ok ? await response.json() : []);
        setActive(-1);
      } catch {
        // Aborted or offline: keep the field usable, the full search still works.
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Below two characters there are no suggestions (derived, not stored).
  const suggestions = query.trim().length >= 2 ? results : [];
  const expanded = open && suggestions.length > 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    if (active >= 0 && suggestions[active]) {
      router.push(suggestions[active].href);
    } else if (term) {
      router.push(`/suche?q=${encodeURIComponent(term)}`);
    }
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp" && suggestions.length > 0) {
      event.preventDefault();
      setActive((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  return (
    <form role="search" action="/suche" onSubmit={submit} className={cx("relative", className)}>
      <div className="relative flex items-center">
        <Icon
          name="search"
          size={20}
          className="pointer-events-none absolute left-4 text-ink-muted"
        />
        <input
          type="search"
          name="q"
          role="combobox"
          aria-label="Shop durchsuchen"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            clearTimeout(blurTimer.current);
            setOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 150);
          }}
          onKeyDown={onKeyDown}
          className={cx(
            "h-(--control-md) w-full rounded-full border border-transparent bg-surface px-[46px] text-body text-ink",
            "placeholder:text-ink-muted hover:border-border-strong",
            "focus-visible:border-focus focus-visible:bg-surface-raised focus-visible:shadow-[0_0_0_3px_var(--primary-soft)] focus-visible:outline-none",
            "[&::-webkit-search-cancel-button]:appearance-none",
          )}
        />
        <span className="absolute right-px">
          {loading ? (
            <span
              role="status"
              aria-label="Suche läuft"
              className="m-[15px] block size-4 animate-[tb-spin_700ms_linear_infinite] rounded-full border-2 border-ink-muted border-r-transparent"
            />
          ) : query ? (
            <IconButton
              icon="close"
              label="Suche leeren"
              size={18}
              onClick={() => {
                setQuery("");
              }}
            />
          ) : null}
        </span>
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Vorschläge"
        hidden={!expanded}
        className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-lg border border-border bg-surface-raised py-2 shadow-md"
      >
        {suggestions.map((suggestion, index) => (
          <li
            key={suggestion.href}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              router.push(suggestion.href);
              setOpen(false);
            }}
            className={cx(
              "flex cursor-pointer items-center justify-between gap-4 px-4 py-2 text-body",
              index === active ? "bg-primary-soft text-primary" : "hover:bg-surface",
            )}
          >
            <span>{suggestion.name}</span>
            <span className="tabular text-body-sm text-ink-muted">{suggestion.price}</span>
          </li>
        ))}
        <li
          role="presentation"
          className="border-t border-border px-4 pt-2 text-body-sm text-ink-muted"
        >
          Enter zeigt alle Ergebnisse
        </li>
      </ul>
    </form>
  );
}
