"use client";
import { cn } from "@/lib/cn";

/** Controle segmentado (ex.: Apagar | Restaurar, JPG | PNG). role=radiogroup, setas navegam. */
export function Segmented<T extends string>({
  options, value, onChange, label, tone = "editor",
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; tone?: "light" | "editor" }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn("inline-flex rounded-md p-1", tone === "editor" ? "bg-editor-surface-2" : "bg-surface")}
      onKeyDown={(e) => {
        const i = options.findIndex((o) => o.value === value);
        if (e.key === "ArrowRight") onChange(options[(i + 1) % options.length].value);
        if (e.key === "ArrowLeft") onChange(options[(i - 1 + options.length) % options.length].value);
      }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-9 min-w-16 rounded-sm px-3 text-xs font-semibold transition-colors",
              tone === "editor"
                ? on ? "bg-editor-text text-editor-bg" : "text-editor-text-muted"
                : on ? "bg-bg text-text shadow-card" : "text-text-muted",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
