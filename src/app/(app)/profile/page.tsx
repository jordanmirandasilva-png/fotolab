"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LogOut, Sparkles } from "lucide-react";
import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { PremiumBadge } from "@/components/ui/badge";
import { useCredits } from "@/hooks/use-credits";
import { data, type LedgerRow, type Profile } from "@/lib/data";

const REASON: Record<string, string> = {
  signup_bonus: "Bônus de boas-vindas", weekly_free: "Créditos da semana", monthly_grant: "Créditos do plano",
  top_up: "Compra de créditos", ai_spend: "Uso de IA", ai_refund: "Devolução (falha da IA)", admin: "Ajuste",
};
const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function ProfilePage() {
  const router = useRouter();
  const { balance } = useCredits();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[] | null>(null);
  useEffect(() => {
    data.getProfile().then(setProfile);
    data.listLedger().then(setLedger).catch(() => setLedger([]));
  }, []);

  return (
    <>
      <TopBar title="Perfil" balance={balance} />
      <main className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-2">
        <section className="flex items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-pill bg-surface-2 text-lg font-bold" aria-hidden>
            {(profile?.display_name ?? profile?.email ?? "?").slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{profile?.display_name ?? "…"}</p>
            <p className="truncate text-sm text-text-muted">{profile?.email}</p>
          </div>
        </section>

        <section aria-labelledby="credits" className="rounded-xl bg-surface p-5">
          <h2 id="credits" className="text-sm text-text-muted">Seus créditos</h2>
          <p className="mt-1 flex items-center gap-2 text-xl"><Sparkles className="size-6 text-accent" aria-hidden />{balance ?? "…"}</p>
          <p className="mt-1 text-sm text-text-muted">
            Plano {profile?.plan === "free" ? "Grátis" : profile?.plan === "pro" ? "Pro" : profile?.plan === "ultra" ? "Ultra" : "…"}.
            Tirar o fundo custa 1 crédito. Se a IA falhar, o crédito volta.
          </p>
          <Link href="/plans" className="mt-4 inline-flex"><Button variant="secondary" icon={<PremiumBadge />}>Ver planos</Button></Link>
        </section>

        <section aria-labelledby="hist">
          <h2 id="hist" className="mb-2 text-lg">Extrato</h2>
          {ledger === null ? <div className="h-24 animate-pulse rounded-lg bg-surface" aria-busy /> : ledger.length === 0 ? (
            <p className="text-sm text-text-muted">Nenhuma movimentação.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {ledger.map((r) => (
                <li key={r.id} className="flex items-center justify-between px-4 py-3">
                  <span>
                    <span className="block text-sm">{REASON[r.reason] ?? r.reason}</span>
                    <span className="block text-xs text-text-muted">{fmt.format(new Date(r.created_at))}</span>
                  </span>
                  <span className={`text-sm font-semibold tabular-nums ${r.delta > 0 ? "text-success" : "text-text"}`}>{r.delta > 0 ? `+${r.delta}` : r.delta}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {data.mode === "supabase" && (
          <Button variant="ghost" icon={<LogOut className="size-4" />} onClick={async () => { await data.signOut(); router.replace("/login"); router.refresh(); }}>
            Sair
          </Button>
        )}
      </main>
    </>
  );
}
