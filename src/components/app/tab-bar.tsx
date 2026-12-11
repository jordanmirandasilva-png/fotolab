"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, FolderOpen, User, Plus } from "lucide-react";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/", label: "Início", icon: Home },
  { href: "/projects", label: "Projetos", icon: FolderOpen },
  { href: "/profile", label: "Perfil", icon: User },
];

/** Barra de abas inferior no celular; vira trilho lateral a partir de md. */
export function TabBar({ onCreate }: { onCreate: () => void }) {
  const path = usePathname();
  const tab = (t: (typeof TABS)[number]) => {
    const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
    const Icon = t.icon;
    return (
      <Link key={t.href} href={t.href} aria-current={on ? "page" : undefined}
        className={cn("flex flex-1 flex-col items-center justify-center gap-0.5 text-2xs md:flex-none md:h-16 md:w-full",
          on ? "text-accent" : "text-text-muted hover:text-text")}>
        <Icon className="size-6" aria-hidden />
        {t.label}
      </Link>
    );
  };
  return (
    <nav aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] items-stretch border-t border-border bg-bg pb-[env(safe-area-inset-bottom)]
                 md:inset-y-0 md:left-0 md:right-auto md:h-auto md:w-20 md:flex-col md:justify-start md:gap-2 md:border-r md:border-t-0 md:pt-4">
      <Link href="/" className="hidden md:order-first md:mb-4 md:flex md:justify-center md:text-sm md:font-bold" aria-label="fotolab, início">fl</Link>
      {tab(TABS[0])}
      <div className="flex flex-1 items-center justify-center md:order-first md:mb-2 md:flex-none">
        <button onClick={onCreate} aria-label="Editar uma foto nova"
          className="flex size-12 items-center justify-center rounded-pill bg-accent text-on-accent shadow-pop hover:bg-accent-hover">
          <Plus className="size-6" />
        </button>
      </div>
      {tab(TABS[1])}
      {tab(TABS[2])}
    </nav>
  );
}
