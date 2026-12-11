"use client";
import { Camera, ImagePlus, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export type MediaItem = { id: string; preview: string; label: string };

/** Grade de mídia (S03 seletor, S18 projetos). state cobre vazio / carregando / sem permissão. */
export function MediaGrid({
  items, onPick, state = "ready", onUpload, onCamera,
}: {
  items: MediaItem[]; onPick: (id: string) => void; state?: "ready" | "loading" | "denied" | "empty";
  onUpload?: () => void; onCamera?: () => void;
}) {
  if (state === "denied")
    return <EmptyState icon={<ShieldAlert className="size-5" />} title="Sem acesso às fotos" body="Permita o acesso nas configurações do navegador ou envie um arquivo." action={<Button onClick={onUpload}>Enviar arquivo</Button>} />;
  if (state === "empty")
    return <EmptyState icon={<ImagePlus className="size-5" />} title="Nada por aqui ainda" body="Escolha uma foto para começar a editar." action={<Button onClick={onUpload}>Escolher foto</Button>} />;
  return (
    <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4 md:grid-cols-6" aria-busy={state === "loading"}>
      {onCamera && (
        <li>
          <button onClick={onCamera} className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-sm bg-surface text-xs text-text-muted hover:bg-surface-2">
            <Camera className="size-6" aria-hidden /> Câmera
          </button>
        </li>
      )}
      {state === "loading"
        ? Array.from({ length: 11 }, (_, i) => <li key={i} className="aspect-square animate-pulse rounded-sm bg-surface-2" aria-hidden />)
        : items.map((m) => (
            <li key={m.id}>
              <button onClick={() => onPick(m.id)} aria-label={m.label} className="block aspect-square w-full rounded-sm bg-cover bg-center transition hover:opacity-85" style={{ background: m.preview }} />
            </li>
          ))}
    </ul>
  );
}
