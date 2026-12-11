"use client";
import { FAKE_AI } from "@/lib/env";

export type Mask = { data: Uint8Array; width: number; height: number };
export type Progress = { phase: "download" | "run"; value: number };

let worker: Worker | null = null;
let seq = 0;

function getWorker() {
  worker ??= new Worker(new URL("./rmbg.worker.ts", import.meta.url), { type: "module" });
  return worker;
}

/** Começa a baixar o modelo cedo (quando o usuário abre a ferramenta), para o clique ser rápido. */
export function warmupRemoveBg() {
  if (!FAKE_AI) getWorker().postMessage({ type: "warmup" });
}

/** Máscara de primeiro plano (0–255) no tamanho da imagem enviada. */
export function removeBackground(img: ImageData, onProgress?: (p: Progress) => void, signal?: AbortSignal): Promise<Mask> {
  if (FAKE_AI) return fakeMask(img, onProgress, signal);
  const w = getWorker();
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const onMsg = (e: MessageEvent) => {
      const m = e.data;
      if (m.type === "progress") onProgress?.({ phase: m.phase, value: m.value });
      if (m.id !== id) return;
      cleanup();
      if (m.type === "done") resolve({ data: m.mask, width: m.width, height: m.height });
      else reject(new Error(m.message));
    };
    const onErr = (e: ErrorEvent) => { cleanup(); reject(new Error(e.message || "worker falhou")); };
    const onAbort = () => { cleanup(); reject(new DOMException("cancelado", "AbortError")); };
    const cleanup = () => { w.removeEventListener("message", onMsg); w.removeEventListener("error", onErr); signal?.removeEventListener("abort", onAbort); };
    w.addEventListener("message", onMsg);
    w.addEventListener("error", onErr);
    signal?.addEventListener("abort", onAbort);
    const copy = new Uint8ClampedArray(img.data);
    w.postMessage({ id, data: copy, width: img.width, height: img.height }, [copy.buffer]);
  });
}

/** IA de mentira para testes: elipse suave no centro. */
async function fakeMask(img: ImageData, onProgress?: (p: Progress) => void, signal?: AbortSignal): Promise<Mask> {
  for (let p = 0; p <= 100; p += 25) {
    if (signal?.aborted) throw new DOMException("cancelado", "AbortError");
    onProgress?.({ phase: p < 50 ? "download" : "run", value: p });
    await new Promise((r) => setTimeout(r, 120));
  }
  const { width: w, height: h } = img;
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x - w / 2) / (w * 0.32), dy = (y - h * 0.55) / (h * 0.4);
    const d = Math.sqrt(dx * dx + dy * dy);
    data[y * w + x] = Math.max(0, Math.min(255, Math.round((1.08 - d) * 255 * 6)));
  }
  return { data, width: w, height: h };
}
