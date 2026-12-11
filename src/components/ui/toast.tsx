"use client";
import * as T from "@radix-ui/react-toast";
import { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

type Kind = "success" | "error" | "credits";
type Item = { id: number; kind: Kind; title: string; action?: { label: string; onClick: () => void } };
const Ctx = createContext<(t: Omit<Item, "id">) => void>(() => {});
export const useToast = () => useContext(Ctx);

const icons = { success: CheckCircle2, error: AlertCircle, credits: Sparkles };

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const push = useCallback((t: Omit<Item, "id">) => setItems((s) => [...s, { ...t, id: Date.now() + Math.random() }]), []);
  return (
    <Ctx.Provider value={push}>
      <T.Provider swipeDirection="up" duration={4000}>
        {children}
        {items.map((t) => {
          const Icon = icons[t.kind];
          return (
            <T.Root
              key={t.id}
              type={t.kind === "error" ? "foreground" : "background"}
              onOpenChange={(o) => !o && setItems((s) => s.filter((x) => x.id !== t.id))}
              className="flex items-center gap-3 rounded-lg bg-editor-surface-2 px-4 py-3 text-sm text-editor-text shadow-pop"
            >
              <Icon
                className={cn("size-5 shrink-0",
                  t.kind === "success" && "text-editor-accent",
                  t.kind === "error" && "text-editor-danger",
                  t.kind === "credits" && "text-editor-premium")}
                aria-hidden
              />
              <T.Title className="flex-1">{t.title}</T.Title>
              {t.action && (
                <T.Action altText={t.action.label} onClick={t.action.onClick} className="font-semibold text-editor-accent">
                  {t.action.label}
                </T.Action>
              )}
            </T.Root>
          );
        })}
        <T.Viewport className="fixed inset-x-0 top-[calc(var(--header-h)+8px+env(safe-area-inset-top))] z-[60] mx-auto flex w-full max-w-sm flex-col gap-2 px-4 outline-none" />
      </T.Provider>
    </Ctx.Provider>
  );
}
