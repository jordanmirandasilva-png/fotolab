"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { FolderOpen, Trash2 } from "lucide-react";
import { TopBar } from "@/components/app/top-bar";
import { ProjectThumb } from "@/components/app/project-thumb";
import { useCreate } from "@/components/app/create-context";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { useCredits } from "@/hooks/use-credits";
import { data, type Project } from "@/lib/data";

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function ProjectsPage() {
  const { balance } = useCredits();
  const { open } = useCreate();
  const toast = useToast();
  const [items, setItems] = useState<Project[] | null>(null);
  const [error, setError] = useState(false);
  const [del, setDel] = useState<Project | null>(null);
  const load = () => { setError(false); data.listProjects().then(setItems).catch(() => setError(true)); };
  useEffect(load, []);

  return (
    <>
      <TopBar title="Projetos" balance={balance} />
      <main className="mx-auto max-w-[var(--max-content)] px-4 pt-2">
        {error ? (
          <EmptyState icon={<FolderOpen className="size-5" />} title="Não deu para carregar seus projetos" body="Confira a conexão." action={<Button onClick={load}>Tentar de novo</Button>} />
        ) : items === null ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5" aria-busy>
            {Array.from({ length: 6 }, (_, i) => <li key={i} className="aspect-[4/5] animate-pulse rounded-lg bg-surface-2" />)}
          </ul>
        ) : items.length === 0 ? (
          <EmptyState icon={<FolderOpen className="size-5" />} title="Nenhum projeto ainda" body="Cada foto que você edita vira um projeto salvo automaticamente." action={<Button onClick={() => open()}>Editar uma foto</Button>} />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {items.map((p) => (
              <li key={p.id} className="group relative">
                <Link href={`/editor/${p.id}`} className="block">
                  <ProjectThumb assetId={p.thumbnail_asset_id} alt={p.title} className="aspect-[4/5] rounded-lg" />
                  <span className="mt-1.5 block truncate text-sm font-medium">{p.title}</span>
                  <span className="block text-xs text-text-muted">{fmt.format(new Date(p.updated_at))}</span>
                </Link>
                <button onClick={() => setDel(p)} aria-label={`Apagar ${p.title}`}
                  className="absolute right-2 top-2 flex size-9 items-center justify-center rounded-pill bg-bg/90 text-text-muted shadow-card hover:text-danger">
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Sheet open={!!del} onOpenChange={(o) => !o && setDel(null)} title="Apagar projeto?" description={del ? `“${del.title}” será apagado. Isso não tem volta.` : undefined}>
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setDel(null)}>Cancelar</Button>
          <Button variant="danger" className="flex-1" onClick={async () => {
            const p = del!; setDel(null);
            setItems((s) => s?.filter((x) => x.id !== p.id) ?? s);
            try { await data.deleteProject(p.id); toast({ kind: "success", title: "Projeto apagado" }); }
            catch { toast({ kind: "error", title: "Não deu para apagar." }); load(); }
          }}>Apagar</Button>
        </div>
      </Sheet>
    </>
  );
}
