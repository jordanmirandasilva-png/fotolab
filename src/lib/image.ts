/** Utilitários de imagem que rodam no navegador. */

export const MAX_SIDE = 4096;           // limite de lado (canvas do iOS)
export const MAX_PIXELS = 12_000_000;   // ~12 MP: cabe na memória de celular

export type LoadedImage = { blob: Blob; width: number; height: number; bitmap: ImageBitmap };

export class ImageError extends Error {
  constructor(public code: "unsupported" | "too_large" | "decode", message?: string) { super(message ?? code); }
}

/** Lê o arquivo, aplica a orientação EXIF, reduz se passar do limite e reencoda (JPEG, ou PNG se tiver transparência). */
export async function normalizeFile(file: File): Promise<LoadedImage> {
  if (!file.type.startsWith("image/") && !/\.(heic|heif)$/i.test(file.name)) throw new ImageError("unsupported");
  if (file.size > 40 * 1024 * 1024) throw new ImageError("too_large");
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new ImageError("decode", "Não deu para abrir essa imagem. Tente JPG ou PNG.");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height), Math.sqrt(MAX_PIXELS / (bmp.width * bmp.height)));
  const width = Math.round(bmp.width * scale), height = Math.round(bmp.height * scale);
  const canvas = makeCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();
  const keepAlpha = file.type === "image/png" || file.type === "image/webp";
  const blob = await toBlob(canvas, keepAlpha ? "image/png" : "image/jpeg", 0.92);
  const bitmap = await createImageBitmap(canvas as HTMLCanvasElement);
  return { blob, width, height, bitmap };
}

export function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

export function toBlob(canvas: HTMLCanvasElement, type: "image/png" | "image/jpeg", quality = 0.92): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("toBlob falhou"))), type, quality));
}

export async function loadBitmap(url: string): Promise<ImageBitmap> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return createImageBitmap(await r.blob());
}

/** Reduz para a IA (o modelo trabalha em 1024 de qualquer jeito). Retorna RGBA. */
export function downscaleToImageData(src: CanvasImageSource & { width: number; height: number }, maxSide = 1024): ImageData {
  const s = Math.min(1, maxSide / Math.max(src.width, src.height));
  const w = Math.round(src.width * s), h = Math.round(src.height * s);
  const c = makeCanvas(w, h);
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(src, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

/**
 * Junta a foto em resolução cheia com a máscara (pequena) da IA:
 * a máscara vira o canal alfa, ampliada com suavização.
 */
export function applyMask(full: ImageBitmap, mask: { data: Uint8ClampedArray | Uint8Array; width: number; height: number }): HTMLCanvasElement {
  const m = makeCanvas(mask.width, mask.height);
  const mctx = m.getContext("2d")!;
  const id = mctx.createImageData(mask.width, mask.height);
  for (let i = 0, j = 0; i < mask.data.length; i++, j += 4) {
    id.data[j] = 0; id.data[j + 1] = 0; id.data[j + 2] = 0; id.data[j + 3] = mask.data[i];
  }
  mctx.putImageData(id, 0, 0);
  const out = makeCanvas(full.width, full.height);
  const ctx = out.getContext("2d")!;
  ctx.drawImage(full, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(m, 0, 0, full.width, full.height);
  return out;
}

/** Desfoque que funciona em todo navegador (Safari não tem ctx.filter em versões antigas): reduz e amplia. */
export function drawBlurred(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, w: number, h: number, amount: number) {
  const f = Math.max(4, Math.round(amount)); // fator de redução
  const sw = Math.max(1, Math.round(w / f)), sh = Math.max(1, Math.round(h / f));
  const small = makeCanvas(sw, sh);
  const sctx = small.getContext("2d")!;
  sctx.imageSmoothingQuality = "high";
  sctx.drawImage(img, 0, 0, sw, sh);
  // duas passadas deixam o desfoque mais suave
  const mid = makeCanvas(Math.max(1, sw * 2), Math.max(1, sh * 2));
  const m = mid.getContext("2d")!;
  m.imageSmoothingQuality = "high";
  m.drawImage(small, 0, 0, mid.width, mid.height);
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(mid, 0, 0, w, h);
  ctx.restore();
}
