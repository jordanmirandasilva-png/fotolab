"use client";
import { Crown } from "lucide-react";
import { cn } from "@/lib/cn";

export type Thumb = { id: string; label: string; preview: string; premium?: boolean };

/** Carrossel de miniaturas (filtros, fundos, fontes). preview = CSS background (url ou gradiente). */
export function ThumbCarousel({
  items, value, onChange, label, loading,
}: { items: Thumb[]; value?: string; onChange: (id: string) => void; label: string; loading?: boolean }) {
  return (
    <div role="listbox" aria-label={label} className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-2">
      {loading
        ? Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-[88px] w-16 shrink-0 animate-pulse rounded-md bg-editor-surface-2" aria-hidden />
          ))
        : items.map((it) => {
            const on = it.id === value;
            return (
              <button
                key={it.id}
                role="option"
                aria-selected={on}
                onClick={() => onChange(it.id)}
                className="flex w-16 shrink-0 flex-col items-center gap-1"
              >
                <span
                  className={cn(
                    "relative block size-16 rounded-md bg-cover bg-center ring-2 ring-offset-2 ring-offset-editor-surface transition",
                    on ? "ring-editor-accent" : "ring-transparent",
                  )}
                  style={{ background: it.preview }}
                >
                  {it.premium && <Crown className="absolute right-1 top-1 size-3 text-editor-premium drop-shadow" aria-label="Pro" />}
                </span>
                <span className={cn("w-full truncate text-center text-2xs", on ? "text-editor-text" : "text-editor-text-muted")}>
                  {it.label}
                </span>
              </button>
            );
          })}
    </div>
  );
}
