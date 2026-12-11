"use client";
import { useId } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/cn";

export function TextField({
  label, error, hint, className, ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      <input
        id={id}
        aria-invalid={!!error || undefined}
        aria-describedby={error || hint ? `${id}-msg` : undefined}
        className={cn(
          "h-11 rounded-md border border-border-input bg-bg px-3 text-base",
          "placeholder:text-text-muted aria-invalid:border-danger",
        )}
        {...rest}
      />
      {(error || hint) && (
        <p id={`${id}-msg`} className={cn("text-xs", error ? "text-danger" : "text-text-muted")}>{error ?? hint}</p>
      )}
    </div>
  );
}

/** Campo de prompt para IA (S10, S17). Enter envia, Shift+Enter quebra linha. */
export function PromptField({
  value, onChange, onSubmit, cost, disabled, placeholder = "Descreva o que você quer criar…", maxLength = 1000,
}: {
  value: string; onChange: (v: string) => void; onSubmit: () => void;
  cost: number; disabled?: boolean; placeholder?: string; maxLength?: number;
}) {
  const id = useId();
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (value.trim()) onSubmit(); }}
      className="flex items-end gap-2 rounded-lg bg-editor-surface-2 p-2 focus-within:ring-2 focus-within:ring-editor-accent"
    >
      <label htmlFor={id} className="sr-only">Prompt</label>
      <textarea
        id={id}
        rows={2}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
        }}
        className="min-h-12 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-editor-text placeholder:text-editor-text-muted focus:outline-none"
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className="flex h-10 items-center gap-1.5 rounded-md bg-editor-accent px-3 text-sm font-semibold text-editor-on-accent disabled:opacity-40"
        aria-label={`Gerar, custa ${cost} créditos`}
      >
        <ArrowUp className="size-4" aria-hidden /> {cost}
      </button>
    </form>
  );
}
