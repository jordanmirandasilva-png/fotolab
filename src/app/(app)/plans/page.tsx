"use client";
import { useState } from "react";
import { Check } from "lucide-react";
import { TopBar } from "@/components/app/top-bar";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { PremiumBadge } from "@/components/ui/badge";
import { useCredits } from "@/hooks/use-credits";
import { useToast } from "@/components/ui/toast";

const PLANS = [
  { id: "free", name: "Grátis", monthly: 0, annual: 0, credits: "20 no cadastro + 5/semana", perks: ["Edição básica", "Tirar o fundo no aparelho"] },
  { id: "pro", name: "Pro", monthly: 3290, annual: 1990, credits: "300 créditos/mês", perks: ["Todas as ferramentas de IA", "Exportação em alta resolução", "Projetos ilimitados"], best: true },
  { id: "ultra", name: "Ultra", monthly: 9990, annual: 5990, credits: "1500 créditos/mês", perks: ["Tudo do Pro", "Prioridade na fila de IA", "Edição em lote"] },
];
const brl = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function PlansPage() {
  const { balance } = useCredits();
  const toast = useToast();
  const [period, setPeriod] = useState<"monthly" | "annual">("annual");
  return (
    <>
      <TopBar title="Planos" balance={balance} />
      <main className="mx-auto flex max-w-[var(--max-content)] flex-col gap-5 px-4 pt-2">
        <p className="text-sm text-text-muted">Preços de exemplo. O pagamento entra depois, em modo de teste.</p>
        <Segmented tone="light" label="Período" value={period} onChange={setPeriod}
          options={[{ value: "monthly", label: "Mensal" }, { value: "annual", label: "Anual −40%" }]} />
        <ul className="grid gap-4 md:grid-cols-3">
          {PLANS.map((p) => (
            <li key={p.id} className={`flex flex-col rounded-xl border p-5 ${p.best ? "border-accent" : "border-border"}`}>
              <p className="flex items-center gap-2 text-lg">{p.name}{p.id !== "free" && <PremiumBadge />}</p>
              <p className="mt-2 text-xl">{p.monthly === 0 ? "R$ 0" : brl(period === "annual" ? p.annual : p.monthly)}<span className="text-sm font-normal text-text-muted">/mês</span></p>
              <p className="text-sm text-text-muted">{p.credits}</p>
              <ul className="my-4 flex flex-col gap-2 text-sm">
                {p.perks.map((x) => <li key={x} className="flex gap-2"><Check className="size-4 shrink-0 text-success" aria-hidden />{x}</li>)}
              </ul>
              {p.id !== "free" && (
                <Button className="mt-auto" variant={p.best ? "primary" : "secondary"}
                  onClick={() => toast({ kind: "credits", title: "Assinatura ainda não disponível (próxima etapa)." })}>
                  Assinar {p.name}
                </Button>
              )}
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
