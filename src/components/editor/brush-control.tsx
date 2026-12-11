"use client";
import { Eraser, Paintbrush } from "lucide-react";
import { Segmented } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";

export type BrushMode = "erase" | "restore";

/** Controles do pincel (refinar recorte, remover objeto). */
export function BrushControl({
  mode, onMode, size, onSize, showMode = true,
}: { mode: BrushMode; onMode: (m: BrushMode) => void; size: number; onSize: (n: number) => void; showMode?: boolean }) {
  return (
    <div className="flex flex-col gap-2 px-4 py-2">
      {showMode && (
        <div className="flex items-center gap-3">
          <Segmented
            label="Modo do pincel"
            value={mode}
            onChange={onMode}
            options={[{ value: "erase", label: "Apagar" }, { value: "restore", label: "Restaurar" }]}
          />
          {mode === "erase" ? <Eraser className="size-4 text-editor-text-muted" aria-hidden /> : <Paintbrush className="size-4 text-editor-text-muted" aria-hidden />}
        </div>
      )}
      <div className="flex items-center gap-3">
        <Slider label="Tamanho" value={size} onChange={onSize} min={4} max={120} className="flex-1" />
        <span className="flex size-11 items-center justify-center" aria-hidden>
          <span className="rounded-pill border border-editor-text" style={{ width: Math.max(4, size / 3), height: Math.max(4, size / 3) }} />
        </span>
      </div>
    </div>
  );
}
