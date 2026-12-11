"use client";
import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Bottom sheet no celular, modal centralizado a partir de md. Foco preso, Esc fecha. */
export function Sheet({
  open, onOpenChange, title, description, children, tone = "light",
}: {
  open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string;
  children: React.ReactNode; tone?: "light" | "editor";
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-scrim/60 data-[state=open]:animate-[fade_200ms]" />
        <D.Content
          className={cn(
            "fixed z-50 inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-xl p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-sheet",
            "md:inset-auto md:left-1/2 md:top-1/2 md:w-[440px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl",
            tone === "light" ? "bg-bg text-text" : "theme-editor bg-editor-surface",
          )}
        >
          <div className="mx-auto mb-3 h-1 w-10 rounded-pill bg-current opacity-20 md:hidden" aria-hidden />
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <D.Title className="text-lg">{title}</D.Title>
              {description && (
                <D.Description className={cn("mt-1 text-sm", tone === "light" ? "text-text-muted" : "text-editor-text-muted")}>
                  {description}
                </D.Description>
              )}
            </div>
            <D.Close className="-m-2 rounded-md p-2 opacity-70 hover:opacity-100" aria-label="Fechar">
              <X className="size-5" />
            </D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
