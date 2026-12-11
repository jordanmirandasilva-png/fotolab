import { Crown, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";

export function PremiumBadge({ tone = "light", className }: { tone?: "light" | "editor"; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-pill px-1.5 text-2xs uppercase tracking-wide",
        tone === "light" ? "bg-premium-bg text-premium" : "text-editor-premium",
        className,
      )}
    >
      <Crown className="size-3" aria-hidden />
      Pro
    </span>
  );
}

export function CreditBadge({ credits, tone = "light", low = 5 }: { credits: number; tone?: "light" | "editor"; low?: number }) {
  const isLow = credits <= low;
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center gap-1.5 rounded-pill px-3 text-xs tabular-nums",
        tone === "light" ? "bg-surface text-text" : "bg-editor-surface-2 text-editor-text",
        isLow && (tone === "light" ? "text-warning" : "text-editor-premium"),
      )}
      aria-label={`${credits} créditos${isLow ? ", saldo baixo" : ""}`}
    >
      <Sparkles className="size-3.5" aria-hidden />
      {credits}
    </span>
  );
}
