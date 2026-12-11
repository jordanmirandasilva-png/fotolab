"use client";
import { Crown } from "lucide-react";
import { cn } from "@/lib/cn";

export type Tool = { id: string; label: string; icon: React.ComponentType<{ className?: string }>; premium?: boolean; isNew?: boolean };

/** Barra inferior de ferramentas: rolagem horizontal, roving tabindex, setas navegam. */
export function ToolBar({ tools, active, onSelect }: { tools: Tool[]; active?: string; onSelect: (id: string) => void }) {
  return (
    <nav aria-label="Ferramentas" className="bg-editor-surface pb-[env(safe-area-inset-bottom)]">
      <ul
        className="no-scrollbar flex h-[var(--editor-toolbar-h)] items-stretch gap-1 overflow-x-auto px-2"
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          const btns = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button")];
          const i = btns.indexOf(document.activeElement as HTMLButtonElement);
          btns[(i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length]?.focus();
        }}
      >
        {tools.map((t, i) => {
          const on = t.id === active;
          const Icon = t.icon;
          return (
            <li key={t.id} className="flex">
              <button
                onClick={() => onSelect(t.id)}
                aria-current={on ? "true" : undefined}
                tabIndex={on || (!active && i === 0) ? 0 : -1}
                className={cn(
                  "relative flex w-[68px] flex-col items-center justify-center gap-1 rounded-md text-2xs transition-colors",
                  on ? "text-editor-accent" : "text-editor-text-muted hover:text-editor-text",
                )}
              >
                <Icon className="size-6" />
                <span className="leading-tight">{t.label}</span>
                {t.premium && <Crown className="absolute right-2 top-2 size-3 text-editor-premium" aria-label="Pro" />}
                {t.isNew && !t.premium && (
                  <span className="absolute right-1.5 top-1.5 rounded-pill bg-editor-accent px-1 text-[9px] font-bold text-editor-on-accent">
                    NOVO
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
