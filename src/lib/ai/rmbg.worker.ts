/// <reference lib="webworker" />
// Remove o fundo no próprio aparelho com RMBG-1.4 (BRIA, licença não comercial: ok para estudo/portfólio).
// Trocar por BiRefNet (MIT) ou API paga para uso comercial: só muda MODEL_ID e o pré-processamento.
import { AutoModel, AutoProcessor, RawImage, env } from "@huggingface/transformers";

const MODEL_ID = "briaai/RMBG-1.4";
env.allowLocalModels = false;

type Req = { id: number; data: Uint8ClampedArray; width: number; height: number };

let ready: Promise<{ model: Awaited<ReturnType<typeof AutoModel.from_pretrained>>; processor: Awaited<ReturnType<typeof AutoProcessor.from_pretrained>> }> | null = null;

function load() {
  ready ??= (async () => {
    const progress = (p: { status: string; progress?: number; file?: string }) => {
      if (p.status === "progress" && typeof p.progress === "number" && p.file?.endsWith(".onnx")) {
        self.postMessage({ type: "progress", phase: "download", value: p.progress });
      }
    };
    const model = await AutoModel.from_pretrained(MODEL_ID, {
      config: { model_type: "custom" } as never,
      dtype: "q8",
      device: "wasm",
      progress_callback: progress as never,
    });
    const processor = await AutoProcessor.from_pretrained(MODEL_ID, {
      config: {
        do_normalize: true, do_pad: false, do_rescale: true, do_resize: true,
        image_mean: [0.5, 0.5, 0.5], image_std: [1, 1, 1], resample: 2,
        rescale_factor: 1 / 255, size: { width: 1024, height: 1024 },
        feature_extractor_type: "ImageFeatureExtractor",
      } as never,
    });
    return { model, processor };
  })();
  ready.catch(() => { ready = null; });
  return ready;
}

self.onmessage = async (e: MessageEvent<Req | { type: "warmup" }>) => {
  if ("type" in e.data) { load().catch(() => {}); return; }
  const { id, data, width, height } = e.data;
  try {
    const { model, processor } = await load();
    self.postMessage({ type: "progress", phase: "run", value: 0 });
    const image = new RawImage(data, width, height, 4);
    const { pixel_values } = await (processor as unknown as (i: RawImage) => Promise<{ pixel_values: unknown }>)(image);
    const { output } = await (model as unknown as (x: object) => Promise<{ output: { [k: number]: { mul: (n: number) => { to: (t: string) => unknown } } } }>)({ input: pixel_values });
    const mask = await RawImage.fromTensor(output[0].mul(255).to("uint8") as never).resize(width, height);
    const out = new Uint8Array(mask.data.buffer.slice(0));
    self.postMessage({ type: "done", id, mask: out, width: mask.width, height: mask.height }, [out.buffer]);
  } catch (err) {
    self.postMessage({ type: "error", id, message: err instanceof Error ? err.message : String(err) });
  }
};
