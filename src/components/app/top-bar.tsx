"use client";
import Link from "next/link";
import { CreditBadge } from "@/components/ui/badge";

export function TopBar({ title, balance }: { title: string; balance: number | null }) {
  return (
    <header className="sticky top-0 z-20 bg-bg/90 px-4 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[var(--max-content)] items-center justify-between">
      <h1 className="text-lg">{title}</h1>
      <Link href="/profile" aria-label="Ver créditos" className="rounded-pill">
        {balance === null ? <span className="block h-8 w-14 animate-pulse rounded-pill bg-surface" /> : <CreditBadge credits={balance} />}
      </Link>
      </div>
    </header>
  );
}
