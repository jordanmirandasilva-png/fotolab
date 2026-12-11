"use client";
import { ImagePlus, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreateFromFile } from "@/hooks/use-create-from-file";

/** S03: entrada direta pelo link /new (a Home já abre o seletor sem passar por aqui). */
export default function NewPage() {
  const { open, busy, inputEl } = useCreateFromFile();
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
      <ImagePlus className="size-10 text-accent" aria-hidden />
      <h1 className="text-xl">Escolha uma foto</h1>
      <p className="text-sm text-text-muted">JPG, PNG ou foto da câmera. Até 40 MB.</p>
      <Button size="lg" className="w-full" onClick={() => open()} loading={busy}>Galeria</Button>
      <Button size="lg" variant="secondary" className="w-full" icon={<Camera className="size-5" />} onClick={() => open("", true)}>Câmera</Button>
      {inputEl}
    </main>
  );
}
