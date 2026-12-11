"use client";
import { Sparkles } from "lucide-react";

/** Cobre o canvas enquanto a IA trabalha. aria-live anuncia; cancelar é opcional. */
export function ProcessingOverlay({ label, progress, onCancel }: { label: string; progress?: number; onCancel?: () => void }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-scrim/55 backdrop-blur-[2px]" role="status" aria-live="polite">
      <div className="relative size-16">
        <div className="absolute inset-0 animate-spin rounded-pill border-4 border-editor-surface-2 border-t-editor-accent" />
        <Sparkles className="absolute inset-0 m-auto size-6 text-editor-accent" aria-hidden />
      </div>
      <p className="text-sm font-semibold text-editor-text">{label}</p>
      {progress != null && (
        <div className="h-1 w-40 overflow-hidden rounded-pill bg-editor-surface-2" aria-hidden>
          <div className="h-full bg-editor-accent transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {onCancel && (
        <button onClick={onCancel} className="h-10 rounded-pill px-4 text-sm text-editor-text-muted hover:text-editor-text">
          Cancelar
        </button>
      )}
    </div>
  );
}
