"use client";
import { ArrowLeft, Redo2, Undo2, Layers } from "lucide-react";
import { IconButton, Button } from "@/components/ui/button";

export function EditorHeader({
  onBack, onUndo, onRedo, canUndo, canRedo, onLayers, layersOpen, onExport, saving, title, extra,
}: {
  onBack: () => void; onUndo: () => void; onRedo: () => void; canUndo: boolean; canRedo: boolean;
  onLayers?: () => void; layersOpen?: boolean; onExport: () => void; saving?: boolean; title?: string; extra?: React.ReactNode;
}) {
  return (
    <header className="flex h-[var(--editor-header-h)] items-center gap-1 bg-editor-surface px-1 pt-[env(safe-area-inset-top)]">
      <IconButton label="Voltar" onClick={onBack}><ArrowLeft className="size-5" /></IconButton>
      <h1 className="sr-only">{title ?? "Editor"}</h1>
      <div className="flex-1" />
      <IconButton label="Desfazer" onClick={onUndo} disabled={!canUndo}><Undo2 className="size-5" /></IconButton>
      <IconButton label="Refazer" onClick={onRedo} disabled={!canRedo}><Redo2 className="size-5" /></IconButton>
      {onLayers && (
        <IconButton label="Camadas" onClick={onLayers} active={layersOpen}><Layers className="size-5" /></IconButton>
      )}
      {extra}
      <Button variant="editor-primary" size="sm" className="ml-1 mr-2" onClick={onExport} loading={saving}>
        Salvar
      </Button>
    </header>
  );
}
