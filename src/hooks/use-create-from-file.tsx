"use client";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { data, DataError, type ProjectDoc } from "@/lib/data";
import { ImageError, normalizeFile } from "@/lib/image";
import { useToast } from "@/components/ui/toast";

/** Abre o seletor de foto, prepara a imagem, sobe e cria o projeto, depois vai para o editor. */
export function useCreateFromFile() {
  const router = useRouter();
  const toast = useToast();
  const input = useRef<HTMLInputElement | null>(null);
  const after = useRef<string>("");
  const [busy, setBusy] = useState(false);

  const open = useCallback((query = "", capture = false) => {
    after.current = query;
    if (!input.current) return;
    if (capture) input.current.setAttribute("capture", "environment"); else input.current.removeAttribute("capture");
    input.current.value = "";
    input.current.click();
  }, []);

  const onChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const img = await normalizeFile(file);
      const asset = await data.uploadImage(img.blob, { kind: "upload", width: img.width, height: img.height });
      img.bitmap.close();
      const doc: ProjectDoc = { version: 1, width: img.width, height: img.height, baseAssetId: asset.id, cutoutAssetId: null, background: { type: "transparent" } };
      const title = file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Sem título";
      const project = await data.createProject(title, doc);
      router.push(`/editor/${project.id}${after.current}`);
    } catch (err) {
      setBusy(false);
      if (err instanceof ImageError) toast({ kind: "error", title: err.code === "too_large" ? "Arquivo grande demais (máx. 40 MB)." : err.code === "unsupported" ? "Esse arquivo não é uma imagem." : err.message });
      else if (err instanceof DataError && err.code === "not_authenticated") router.push("/login");
      else toast({ kind: "error", title: "Não deu para enviar a foto. Confira a conexão e tente de novo." });
    }
  }, [router, toast]);

  const inputEl = (
    <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={onChange} />
  );
  return { open, busy, inputEl };
}
