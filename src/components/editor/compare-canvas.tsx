"use client";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Placeholder do canvas (o real será Konva). Mostra a área da foto e o comparador antes/depois:
 * segurar o botão "Comparar" mostra o original; ou arrastar a divisória (mode="split").
 */
export function CompareCanvas({
  before, after, transparent, mode = "hold", className, children,
}: {
  before: string; after: string; transparent?: boolean; mode?: "hold" | "split"; className?: string; children?: React.ReactNode;
}) {
  const [holding, setHolding] = useState(false);
  const [split, setSplit] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className={cn("relative flex flex-1 items-center justify-center overflow-hidden bg-editor-bg p-4", className)}>
      <div
        ref={ref}
        className={cn("relative aspect-[4/5] h-full max-h-full max-w-full overflow-hidden rounded-sm", transparent && "checkerboard")}
        role="img"
        aria-label={holding ? "Foto original" : "Foto editada"}
      >
        <div className="absolute inset-0" style={{ background: holding ? before : after }} />
        {mode === "split" && (
          <>
            <div className="absolute inset-0" style={{ background: before, clipPath: `inset(0 ${100 - split}% 0 0)` }} />
            <input
              type="range" min={0} max={100} value={split} onChange={(e) => setSplit(+e.target.value)}
              aria-label="Divisória antes e depois"
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${split}%` }} />
          </>
        )}
        {children}
      </div>
      {mode === "hold" && (
        <button
          className="absolute bottom-3 right-3 h-9 rounded-pill bg-editor-surface-2/90 px-3 text-xs font-semibold text-editor-text"
          onPointerDown={() => setHolding(true)}
          onPointerUp={() => setHolding(false)}
          onPointerLeave={() => setHolding(false)}
          onKeyDown={(e) => e.key === " " && setHolding(true)}
          onKeyUp={() => setHolding(false)}
        >
          Segure para comparar
        </button>
      )}
    </div>
  );
}
