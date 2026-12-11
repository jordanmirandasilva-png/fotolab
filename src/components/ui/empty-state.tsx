import { cn } from "@/lib/cn";
export function EmptyState({
  icon, title, body, action, className,
}: { icon: React.ReactNode; title: string; body?: string; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-lg border border-dashed border-border px-6 py-10 text-center", className)}>
      <div className="flex size-12 items-center justify-center rounded-pill bg-surface text-text-muted" aria-hidden>{icon}</div>
      <p className="text-base font-semibold">{title}</p>
      {body && <p className="max-w-xs text-sm text-text-muted">{body}</p>}
      {action}
    </div>
  );
}
