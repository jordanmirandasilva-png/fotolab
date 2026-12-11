import type { ProjectDoc } from "@/lib/data";
import { drawBlurred } from "@/lib/image";

export type Sources = { base: CanvasImageSource & { width: number; height: number }; cutout?: CanvasImageSource & { width: number; height: number } | null };

/** Desenha o documento inteiro no contexto, na escala do canvas (preview ou exportação). */
export function renderDoc(ctx: CanvasRenderingContext2D, doc: ProjectDoc, src: Sources, w: number, h: number, opts: { forceOpaque?: boolean } = {}) {
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingQuality = "high";
  if (!doc.cutoutAssetId || !src.cutout) {
    ctx.drawImage(src.base, 0, 0, w, h);
    return;
  }
  const bg = doc.background;
  if (bg.type === "original") ctx.drawImage(src.base, 0, 0, w, h);
  else if (bg.type === "color") { ctx.fillStyle = bg.color; ctx.fillRect(0, 0, w, h); }
  else if (bg.type === "blur") drawBlurred(ctx, src.base, w, h, bg.amount);
  else if (opts.forceOpaque) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
  ctx.drawImage(src.cutout, 0, 0, w, h);
}

export function isTransparent(doc: ProjectDoc) {
  return !!doc.cutoutAssetId && doc.background.type === "transparent";
}
