"use client";
import { Sparkles } from "lucide-react";
import { TopBar } from "@/components/app/top-bar";
import { EmptyState } from "@/components/ui/empty-state";
import { useCredits } from "@/hooks/use-credits";

export default function GeneratePage() {
  const { balance } = useCredits();
  return (
    <>
      <TopBar title="Criar com texto" balance={balance} />
      <main className="mx-auto max-w-xl px-4 pt-2">
        <EmptyState icon={<Sparkles className="size-5" />} title="Em construção" body="Descreva uma imagem e a IA cria para você. Chega depois das ferramentas essenciais do editor." />
      </main>
    </>
  );
}
