import { forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "editor" | "editor-primary";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "bg-surface text-text border border-border hover:bg-surface-2",
  ghost: "bg-transparent text-text hover:bg-surface",
  danger: "bg-danger text-on-accent hover:opacity-90",
  editor: "bg-editor-surface-2 text-editor-text hover:brightness-125",
  "editor-primary": "bg-editor-accent text-editor-on-accent hover:brightness-110",
};
const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm gap-1.5 rounded-sm",
  md: "h-10 px-4 text-sm font-semibold gap-2 rounded-md",
  lg: "h-12 px-5 text-base font-semibold gap-2 rounded-md",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, icon, className, children, disabled, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap select-none",
        "transition-[background-color,filter,opacity] duration-[var(--motion-fast)]",
        "disabled:opacity-45 disabled:pointer-events-none active:scale-[.98]",
        variants[variant], sizes[size], className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      <span>{children}</span>
    </button>
  );
});

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string; // obrigatório: vira aria-label e title
  tone?: "light" | "editor";
  active?: boolean;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, tone = "editor", active, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      aria-pressed={active ?? undefined}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-md transition-colors",
        "disabled:opacity-35 disabled:pointer-events-none",
        tone === "editor"
          ? "text-editor-text hover:bg-editor-surface-2 aria-pressed:text-editor-accent"
          : "text-text hover:bg-surface aria-pressed:text-accent",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});
