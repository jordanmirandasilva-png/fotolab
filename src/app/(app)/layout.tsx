"use client";
import { Loader2 } from "lucide-react";
import { TabBar } from "@/components/app/tab-bar";
import { CreateCtx } from "@/components/app/create-context";
import { useCreateFromFile } from "@/hooks/use-create-from-file";
import { DEMO } from "@/lib/env";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const create = useCreateFromFile();
  return (
    <CreateCtx.Provider value={{ open: create.open, busy: create.busy }}>
      {DEMO && (
        <p className="bg-premium-bg px-4 py-1.5 text-center text-xs text-premium md:pl-24">
          Modo demonstração: nada é salvo de verdade.
        </p>
      )}
      <div className="min-h-dvh pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom)+16px)] md:pb-8 md:pl-20">{children}</div>
      <TabBar onCreate={() => create.open()} />
      {create.inputEl}
      {create.busy && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-scrim/60 text-editor-text" role="status" aria-live="polite">
          <Loader2 className="size-8 animate-spin" aria-hidden />
          <p className="text-sm font-semibold">Preparando sua foto…</p>
        </div>
      )}
    </CreateCtx.Provider>
  );
}
