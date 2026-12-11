"use client";
import * as RS from "@radix-ui/react-slider";
import { cn } from "@/lib/cn";

/** Slider do editor. bipolar = -100..+100 com o zero no meio (ajustes). */
export function Slider({
  label, value, onChange, min = 0, max = 100, step = 1, bipolar, showValue = true, className,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min?: number; max?: number; step?: number; bipolar?: boolean; showValue?: boolean; className?: string;
}) {
  const lo = bipolar ? -100 : min, hi = bipolar ? 100 : max;
  const pct = (v: number) => ((v - lo) / (hi - lo)) * 100;
  const zero = bipolar ? 50 : 0;
  const cur = pct(value);
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="w-24 shrink-0 text-xs text-editor-text-muted">{label}</span>
      <RS.Root
        className="relative flex h-11 flex-1 touch-none select-none items-center"
        min={lo} max={hi} step={step} value={[value]}
        onValueChange={([v]) => onChange(v)}
        onDoubleClick={() => bipolar && onChange(0)}
        aria-label={label}
      >
        <RS.Track className="relative h-1 grow rounded-pill bg-editor-surface-2">
          <span
            className="absolute h-full rounded-pill bg-editor-accent"
            style={{ left: `${Math.min(zero, cur)}%`, width: `${Math.abs(cur - zero)}%` }}
          />
          {bipolar && <span className="absolute left-1/2 top-1/2 h-2.5 w-px -translate-y-1/2 bg-editor-text-muted" />}
        </RS.Track>
        <RS.Thumb className="block size-5 rounded-pill bg-editor-text shadow-pop focus-visible:outline-2 focus-visible:outline-editor-accent" />
      </RS.Root>
      {showValue && (
        <output className="w-9 text-right text-xs tabular-nums text-editor-text" aria-hidden>
          {bipolar && value > 0 ? `+${value}` : value}
        </output>
      )}
    </div>
  );
}
