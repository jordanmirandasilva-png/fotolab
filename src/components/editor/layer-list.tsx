"use client";
import { Eye, EyeOff, GripVertical, Image as ImageIcon, Lock, Type, Sticker, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type LayerRow = { id: string; type: "image" | "text" | "sticker"; name: string; visible: boolean; locked?: boolean; preview?: string };
const icon = { image: ImageIcon, text: Type, sticker: Sticker };

/** Lista de camadas (topo primeiro). Arrastar = reordenar (dnd fica no /replica-build); Alt+↑/↓ também reordena. */
export function LayerList({
  layers, selected, onSelect, onToggle, onDelete, onMove,
}: {
  layers: LayerRow[]; selected?: string; onSelect: (id: string) => void; onToggle: (id: string) => void;
  onDelete: (id: string) => void; onMove: (id: string, dir: -1 | 1) => void;
}) {
  return (
    <ul aria-label="Camadas" className="flex flex-col gap-1 p-2">
      {layers.map((l) => {
        const Icon = icon[l.type];
        const on = l.id === selected;
        return (
          <li
            key={l.id}
            className={cn("flex h-14 items-center gap-2 rounded-md pr-1", on ? "bg-editor-surface-2" : "hover:bg-editor-surface-2/60")}
          >
            <GripVertical className="size-4 shrink-0 text-editor-text-muted" aria-hidden />
            <button
              className="flex min-w-0 flex-1 items-center gap-3 text-left"
              aria-pressed={on}
              onClick={() => onSelect(l.id)}
              onKeyDown={(e) => {
                if (e.altKey && e.key === "ArrowUp") { e.preventDefault(); onMove(l.id, -1); }
                if (e.altKey && e.key === "ArrowDown") { e.preventDefault(); onMove(l.id, 1); }
              }}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-sm checkerboard" style={l.preview ? { background: l.preview } : undefined}>
                {!l.preview && <Icon className="size-4 text-editor-bg" aria-hidden />}
              </span>
              <span className={cn("truncate text-sm", !l.visible && "text-editor-text-muted line-through")}>{l.name}</span>
              {l.locked && <Lock className="size-3.5 text-editor-text-muted" aria-label="Travada" />}
            </button>
            <button className="flex size-10 items-center justify-center rounded-md text-editor-text-muted hover:text-editor-text" aria-label={l.visible ? `Ocultar ${l.name}` : `Mostrar ${l.name}`} onClick={() => onToggle(l.id)}>
              {l.visible ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            </button>
            <button className="flex size-10 items-center justify-center rounded-md text-editor-text-muted hover:text-editor-danger" aria-label={`Apagar ${l.name}`} onClick={() => onDelete(l.id)}>
              <Trash2 className="size-4" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
