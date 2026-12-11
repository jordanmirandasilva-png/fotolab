"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera, Eraser, ImagePlus, Scissors, Sparkles, Wand2, ZapIcon, Crown } from "lucide-react";
import { TopBar } from "@/components/app/top-bar";
import { useCreate } from "@/components/app/create-context";
import { ProjectThumb } from "@/components/app/project-thumb";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useCredits } from "@/hooks/use-credits";
import { data, type Project } from "@/lib/data";

const SHORTCUTS = [
  { id: "cutout", label: "Tirar o fundo", desc: "1 crédito", icon: Scissors, ready: true, tone: "from-[#ffd6a5] to-[#ffadad]" },
  { id: "remove", label: "Apagar objeto", desc: "Em breve", icon: Eraser, premium: true, tone: "from-[#caffbf] to-[#9bf6ff]" },
  { id: "enhance", label: "Deixar nítida", desc: "Em breve", icon: ZapIcon, tone: "from-[#a0c4ff] to-[#bdb2ff]" },
  { id: "generate", label: "Criar com texto", desc: "Em breve", icon: Sparkles, href: "/generate", tone: "from-[#ffc6ff] to-[#bdb2ff]" },
];

export default function Home() {
  const { open, busy } = useCreate();
  const { balance } = useCredits();
  const [recent, setRecent] = useState<Project[] | null>(null);
  useEffect(() => { data.listProjects().then((p) => setRecent(p.slice(0, 6))).catch(() => setRecent([])); }, []);

  return (
    <>
      <TopBar title="fotolab" balance={balance} />
      <main className="mx-auto flex max-w-[var(--max-content)] flex-col gap-8 px-4 pt-2">
        <section aria-labelledby="start" className="rounded-xl bg-surface p-5">
          <h2 id="start" className="text-xl">O que vamos editar hoje?</h2>
          <p className="mt-1 text-sm text-text-muted">Escolha uma foto do aparelho. Ela fica só na sua conta.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="lg" icon={<ImagePlus className="size-5" />} onClick={() => open()} loading={busy}>Escolher foto</Button>
            <Button size="lg" variant="secondary" icon={<Camera className="size-5" />} onClick={() => open("", true)}>Câmera</Button>
          </div>
        </section>

        <section aria-labelledby="ai">
          <h2 id="ai" className="mb-3 text-lg">Atalhos de IA</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {SHORTCUTS.map((s) => {
              const Icon = s.icon;
              const body = (
                <>
                  <span className={`flex size-11 items-center justify-center rounded-md bg-gradient-to-br ${s.tone} text-text`} aria-hidden>
                    <Icon className="size-5" />
                  </span>
                  <span className="mt-3 flex items-center gap-1 text-sm font-semibold">
                    {s.label}{s.premium && <Crown className="size-3.5 text-premium" aria-label="Pro" />}
                  </span>
                  <span className="text-xs text-text-muted">{s.desc}</span>
                </>
              );
              const cls = "flex h-full w-full flex-col items-start rounded-lg border border-border p-4 text-left transition hover:bg-surface disabled:opacity-60";
              return (
                <li key={s.id}>
                  {s.ready ? (
                    <button className={cls} onClick={() => open("?tool=cutout&auto=1")} disabled={busy}>{body}</button>
                  ) : s.href ? (
                    <Link className={cls} href={s.href}>{body}</Link>
                  ) : (
                    <button className={cls} disabled aria-disabled>{body}</button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="recent">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="recent" className="text-lg">Recentes</h2>
            {recent && recent.length > 0 && <Link href="/projects" className="text-sm font-semibold text-accent">Ver todos</Link>}
          </div>
          {recent === null ? (
            <ul className="grid grid-cols-3 gap-2 md:grid-cols-6" aria-busy>
              {Array.from({ length: 3 }, (_, i) => <li key={i} className="aspect-square animate-pulse rounded-md bg-surface-2" />)}
            </ul>
          ) : recent.length === 0 ? (
            <EmptyState icon={<Wand2 className="size-5" />} title="Nenhuma edição ainda" body="Suas fotos editadas aparecem aqui, prontas para continuar de onde parou." />
          ) : (
            <ul className="grid grid-cols-3 gap-2 md:grid-cols-6">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link href={`/editor/${p.id}`} className="block">
                    <ProjectThumb assetId={p.thumbnail_asset_id} alt={p.title} className="aspect-square rounded-md" />
                    <span className="mt-1 block truncate text-xs text-text-muted">{p.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
