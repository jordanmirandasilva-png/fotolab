"use client";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Crop, Download, Eraser, ImageOff, Scissors, Share2, SlidersHorizontal, Smile, Sparkles, Sticker, Type, Wand2, ZapIcon,
} from "lucide-react";
import { EditorHeader } from "@/components/editor/editor-header";
import { ToolBar, type Tool } from "@/components/editor/tool-bar";
import { ThumbCarousel, type Thumb } from "@/components/editor/thumb-carousel";
import { ProcessingOverlay } from "@/components/editor/processing-overlay";
import { BrushControl, type BrushMode } from "@/components/editor/brush-control";
import { Button } from "@/components/ui/button";
import { CreditBadge } from "@/components/ui/badge";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/components/ui/toast";
import { useCredits } from "@/hooks/use-credits";
import { data, DataError, TOOL_COST, type Background, type Project, type ProjectDoc } from "@/lib/data";
import { applyMask, downscaleToImageData, drawBlurred, loadBitmap, makeCanvas, toBlob } from "@/lib/image";
import { removeBackground, warmupRemoveBg, type Progress } from "@/lib/ai/remove-bg";
import { renderDoc, isTransparent } from "@/lib/render";
import { FAKE_AI } from "@/lib/env";
import { cn } from "@/lib/cn";

type Src = ImageBitmap | HTMLCanvasElement;
const MODEL = FAKE_AI ? "fake-browser" : "rmbg-1.4-browser";

const TOOLS: Tool[] = [
  { id: "cutout", label: "Tirar fundo", icon: Scissors },
  { id: "remove", label: "Apagar obj.", icon: Eraser, premium: true },
  { id: "enhance", label: "Nitidez", icon: ZapIcon },
  { id: "adjust", label: "Ajustes", icon: SlidersHorizontal },
  { id: "crop", label: "Cortar", icon: Crop },
  { id: "filters", label: "Filtros", icon: Wand2 },
  { id: "text", label: "Texto", icon: Type },
  { id: "stickers", label: "Stickers", icon: Sticker },
  { id: "retouch", label: "Retoque", icon: Smile },
  { id: "generate", label: "Gerar", icon: Sparkles },
];

const CHECKER = "repeating-conic-gradient(#d9dce1 0 25%, #ffffff 0 50%) 0 0 / 16px 16px";
const COLORS: [string, string][] = [["Branco", "#ffffff"], ["Preto", "#111111"], ["Cinza", "#d5d8de"], ["Areia", "#efe3cf"], ["Céu", "#bfdcff"], ["Rosa", "#ffd1dc"], ["Menta", "#cdeedd"]];

const bgKey = (b: Background) => b.type === "color" ? `color:${b.color}` : b.type === "blur" ? `blur:${b.amount}` : b.type;
const sameDoc = (a: ProjectDoc, b: ProjectDoc) => JSON.stringify(a) === JSON.stringify(b);

export default function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const toast = useToast();
  const { balance, refresh: refreshCredits } = useCredits();

  // ---------- documento + histórico ----------
  const [project, setProject] = useState<Project | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [doc, setDoc] = useState<ProjectDoc | null>(null);
  const [past, setPast] = useState<ProjectDoc[]>([]);
  const [future, setFuture] = useState<ProjectDoc[]>([]);
  const commit = useCallback((next: ProjectDoc) => {
    setDoc((cur) => {
      if (!cur || sameDoc(cur, next)) return cur;
      setPast((p) => [...p.slice(-49), cur]);
      setFuture([]);
      return next;
    });
  }, []);
  const undo = useCallback(() => {
    setPast((p) => {
      if (!p.length || !doc) return p;
      setFuture((f) => [doc, ...f]);
      setDoc(p[p.length - 1]);
      return p.slice(0, -1);
    });
  }, [doc]);
  const redo = useCallback(() => {
    setFuture((f) => {
      if (!f.length || !doc) return f;
      setPast((p) => [...p, doc]);
      setDoc(f[0]);
      return f.slice(1);
    });
  }, [doc]);

  // ---------- imagens (cache por asset) ----------
  const cache = useRef(new Map<string, Src>());
  const [, bump] = useState(0);
  const getSrc = useCallback(async (assetId: string) => {
    const hit = cache.current.get(assetId);
    if (hit) return hit;
    const a = await data.getAsset(assetId);
    const bmp = await loadBitmap(await data.assetUrl(a));
    cache.current.set(assetId, bmp);
    bump((n) => n + 1);
    return bmp;
  }, []);
  const base = doc ? cache.current.get(doc.baseAssetId) : undefined;
  const cutout = doc?.cutoutAssetId ? cache.current.get(doc.cutoutAssetId) : undefined;

  useEffect(() => {
    let alive = true;
    data.getProject(id)
      .then(async (p) => {
        if (!alive) return;
        setProject(p); setDoc(p.document); revRef.current = p.revision; savedRef.current = p.document;
        await getSrc(p.document.baseAssetId);
        if (p.document.cutoutAssetId) await getSrc(p.document.cutoutAssetId);
      })
      .catch((e) => alive && setLoadError(e instanceof DataError && e.code === "not_found" ? "not_found" : "error"));
    return () => { alive = false; };
  }, [id, getSrc]);
  useEffect(() => { if (doc?.cutoutAssetId && !cutout) getSrc(doc.cutoutAssetId).catch(() => {}); }, [doc?.cutoutAssetId, cutout, getSrc]);

  // ---------- salvamento automático ----------
  const revRef = useRef(0);
  const savedRef = useRef<ProjectDoc | null>(null);
  const thumbRef = useRef<string | undefined>(undefined);
  const [saveState, setSaveState] = useState<"saved" | "pending" | "saving" | "error">("saved");
  const save = useCallback(async (d: ProjectDoc) => {
    if (savedRef.current && sameDoc(savedRef.current, d) && !thumbRef.current) { setSaveState("saved"); return; }
    setSaveState("saving");
    try {
      const thumb = thumbRef.current; thumbRef.current = undefined;
      revRef.current = await data.saveProject(id, d, revRef.current, thumb);
      savedRef.current = d;
      setSaveState("saved");
    } catch (e) {
      setSaveState("error");
      if (e instanceof DataError && e.code === "conflict") {
        toast({ kind: "error", title: "Este projeto mudou em outro aparelho.", action: { label: "Recarregar", onClick: () => location.reload() } });
      } else toast({ kind: "error", title: "Não deu para salvar. Vamos tentar de novo." });
    }
  }, [id, toast]);
  useEffect(() => {
    if (!doc || !savedRef.current || sameDoc(savedRef.current, doc)) return;
    setSaveState("pending");
    const t = setTimeout(() => save(doc), 1200);
    return () => clearTimeout(t);
  }, [doc, save]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (saveState !== "saved") e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [saveState]);

  // ---------- ferramenta / estado da IA ----------
  const [tool, setTool] = useState<string>(search.get("tool") ?? "cutout");
  const [panel, setPanel] = useState<"bg" | "refine">("bg");
  const [job, setJob] = useState<{ label: string; progress?: number; abort: AbortController } | null>(null);
  const [holding, setHolding] = useState(false);
  useEffect(() => { if (tool === "cutout") warmupRemoveBg(); }, [tool]);

  const makeThumb = useCallback(async (d: ProjectDoc, src: { base: Src; cutout?: Src }) => {
    const s = Math.min(1, 480 / Math.max(d.width, d.height));
    const c = makeCanvas(Math.round(d.width * s), Math.round(d.height * s));
    renderDoc(c.getContext("2d")!, d, src, c.width, c.height);
    const png = isTransparent(d);
    const blob = await toBlob(c, png ? "image/png" : "image/jpeg", 0.85);
    const a = await data.uploadImage(blob, { kind: "thumbnail", width: c.width, height: c.height });
    thumbRef.current = a.id;
  }, []);

  const runRemoveBg = useCallback(async () => {
    if (!doc || !base || job) return;
    const abort = new AbortController();
    setJob({ label: "Preparando…", abort });
    let jobId: string | null = null;
    try {
      const j = await data.startJob({ tool: "remove_bg", model: MODEL, idempotencyKey: crypto.randomUUID(), inputAssetId: doc.baseAssetId, projectId: id });
      jobId = j.id;
      refreshCredits();
      const small = downscaleToImageData(base, 1024);
      const onProgress = (p: Progress) => setJob((s) => s && {
        ...s,
        label: p.phase === "download" ? "Baixando a IA (só na primeira vez)…" : "Tirando o fundo…",
        progress: p.phase === "download" ? Math.round(p.value) : undefined,
      });
      const mask = await removeBackground(small, onProgress, abort.signal);
      setJob((s) => s && { ...s, label: "Finalizando…", progress: undefined });
      const full = applyMask(base as ImageBitmap, mask);
      const blob = await toBlob(full, "image/png");
      const asset = await data.uploadImage(blob, { kind: "ai_output", width: full.width, height: full.height });
      await data.completeBrowserJob(j.id, true, asset.id);
      cache.current.set(asset.id, full);
      const next: ProjectDoc = { ...doc, cutoutAssetId: asset.id, background: { type: "transparent" } };
      commit(next);
      setPanel("bg");
      makeThumb(next, { base, cutout: full }).catch(() => {});
      toast({ kind: "success", title: `Fundo removido · −${j.cost_credits} crédito${j.cost_credits === 1 ? "" : "s"}` });
    } catch (e) {
      const cancelled = e instanceof DOMException && e.name === "AbortError";
      if (jobId) await data.completeBrowserJob(jobId, false, undefined, cancelled ? "cancelado" : String(e)).catch(() => {});
      if (e instanceof DataError && e.code === "insufficient_credits") {
        toast({ kind: "credits", title: "Seus créditos acabaram.", action: { label: "Ver planos", onClick: () => router.push("/plans") } });
      } else if (cancelled) {
        toast({ kind: "credits", title: "Cancelado. O crédito voltou." });
      } else {
        console.error(e);
        toast({ kind: "error", title: "A IA não conseguiu tirar o fundo. O crédito voltou.", action: { label: "Tentar de novo", onClick: () => runRef.current?.() } });
      }
    } finally {
      setJob(null);
      refreshCredits();
    }
  }, [doc, base, job, id, commit, makeThumb, refreshCredits, toast, router]);
  const runRef = useRef<typeof runRemoveBg | null>(null);
  runRef.current = runRemoveBg;

  // atalho da Home: tira o fundo assim que a foto carrega
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || search.get("auto") !== "1" || !doc || !base) return;
    autoRan.current = true;
    router.replace(`/editor/${id}?tool=cutout`);
    if (!doc.cutoutAssetId) runRemoveBg();
  }, [search, doc, base, id, router, runRemoveBg]);

  // ---------- canvas de exibição ----------
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [project]);
  const fit = useMemo(() => {
    if (!doc || !box.w || !box.h) return null;
    const pad = 16;
    const s = Math.min((box.w - pad * 2) / doc.width, (box.h - pad * 2) / doc.height);
    return { w: Math.max(1, Math.floor(doc.width * s)), h: Math.max(1, Math.floor(doc.height * s)) };
  }, [doc, box]);

  // refinar borda: cópia de trabalho do recorte
  const workRef = useRef<HTMLCanvasElement | null>(null);
  const [brush, setBrush] = useState<BrushMode>("erase");
  const [size, setSize] = useState(40);
  const bgCache = useRef<{ key: string; c: HTMLCanvasElement } | null>(null);

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    if (!cv || !doc || !base || !fit) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(fit.w * dpr), H = Math.round(fit.h * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const ctx = cv.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingQuality = "high";
    const cut = panel === "refine" && workRef.current ? workRef.current : cutout;
    if (holding || !doc.cutoutAssetId || !cut) { ctx.drawImage(base, 0, 0, W, H); return; }
    const bg = doc.background;
    if (bg.type === "original") ctx.drawImage(base, 0, 0, W, H);
    else if (bg.type === "color") { ctx.fillStyle = bg.color; ctx.fillRect(0, 0, W, H); }
    else if (bg.type === "blur") {
      const key = `${bg.amount}:${W}x${H}`;
      if (bgCache.current?.key !== key) {
        const c = makeCanvas(W, H);
        drawBlurred(c.getContext("2d")!, base, W, H, bg.amount * (W / doc.width) * 4);
        bgCache.current = { key, c };
      }
      ctx.drawImage(bgCache.current.c, 0, 0);
    }
    ctx.drawImage(cut, 0, 0, W, H);
  }, [doc, base, cutout, fit, holding, panel]);
  useEffect(() => { draw(); }, [draw]);

  const startRefine = () => {
    if (!cutout) return;
    const c = makeCanvas(cutout.width, cutout.height);
    c.getContext("2d")!.drawImage(cutout, 0, 0);
    workRef.current = c;
    setPanel("refine");
  };
  const cancelRefine = () => { workRef.current = null; setPanel("bg"); };
  const [applying, setApplying] = useState(false);
  const applyRefine = async () => {
    const w = workRef.current; if (!w || !doc || !base) return;
    setApplying(true);
    try {
      const blob = await toBlob(w, "image/png");
      const a = await data.uploadImage(blob, { kind: "ai_output", width: w.width, height: w.height });
      cache.current.set(a.id, w);
      const next = { ...doc, cutoutAssetId: a.id };
      commit(next);
      makeThumb(next, { base, cutout: w }).catch(() => {});
      workRef.current = null;
      setPanel("bg");
    } catch {
      toast({ kind: "error", title: "Não deu para salvar o ajuste. Tente de novo." });
    } finally { setApplying(false); }
  };

  // pincel
  const last = useRef<{ x: number; y: number } | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const toImage = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * doc!.width, y: ((e.clientY - r.top) / r.height) * doc!.height, sx: e.clientX - r.left, sy: e.clientY - r.top };
  };
  const dab = (x: number, y: number, rad: number) => {
    const ctx = workRef.current!.getContext("2d")!;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
    if (brush === "erase") { ctx.globalCompositeOperation = "destination-out"; ctx.fill(); }
    else { ctx.clip(); ctx.globalCompositeOperation = "source-over"; ctx.drawImage(base!, 0, 0); }
    ctx.restore();
  };
  const stroke = (e: React.PointerEvent) => {
    const p = toImage(e);
    const rad = (size / 2) * (doc!.width / fit!.w);
    const from = last.current ?? p;
    const dist = Math.hypot(p.x - from.x, p.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / (rad / 3)));
    for (let i = 1; i <= steps; i++) dab(from.x + ((p.x - from.x) * i) / steps, from.y + ((p.y - from.y) * i) / steps, rad);
    last.current = p;
    requestAnimationFrame(draw);
  };

  // atalhos de teclado
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z" || panel === "refine") return;
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [undo, redo, panel]);

  // ---------- exportar ----------
  const [exportOpen, setExportOpen] = useState(false);
  const [fmt, setFmt] = useState<"png" | "jpg">("png");
  const [exporting, setExporting] = useState(false);
  const canShare = typeof navigator !== "undefined" && "canShare" in navigator;
  useEffect(() => { if (exportOpen && doc) setFmt(isTransparent(doc) ? "png" : "jpg"); }, [exportOpen, doc]);
  const exportFile = async (mode: "download" | "share") => {
    if (!doc || !base) return;
    setExporting(true);
    try {
      const c = makeCanvas(doc.width, doc.height);
      renderDoc(c.getContext("2d")!, doc, { base, cutout }, doc.width, doc.height, { forceOpaque: fmt === "jpg" });
      const blob = await toBlob(c, fmt === "png" ? "image/png" : "image/jpeg", 0.92);
      const d = new Date(), z = (n: number) => String(n).padStart(2, "0");
      const stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}`;
      const name = `fotolab-${stamp}.${fmt}`;
      const file = new File([blob], name, { type: blob.type });
      if (mode === "share" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: project?.title ?? "fotolab" });
      } else {
        const url = URL.createObjectURL(blob);
        const a = Object.assign(document.createElement("a"), { href: url, download: name });
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
      }
      setExportOpen(false);
      toast({ kind: "success", title: mode === "share" ? "Pronto para compartilhar" : "Foto baixada" });
      if (saveState !== "saved") save(doc);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) toast({ kind: "error", title: "Não deu para gerar a imagem." });
    } finally { setExporting(false); }
  };

  // miniaturas de fundo
  const bgThumbs: Thumb[] = useMemo(() => {
    let orig = "", blur = "";
    if (base) {
      const s = 128 / Math.max(base.width, base.height);
      const c = makeCanvas(Math.round(base.width * s), Math.round(base.height * s));
      const x = c.getContext("2d")!;
      x.drawImage(base, 0, 0, c.width, c.height);
      orig = c.toDataURL("image/jpeg", 0.7);
      drawBlurred(x, base, c.width, c.height, 10);
      blur = c.toDataURL("image/jpeg", 0.7);
    }
    return [
      { id: "transparent", label: "Sem fundo", preview: CHECKER },
      { id: "original", label: "Original", preview: `url(${orig}) center / cover` },
      { id: "blur:24", label: "Desfoque", preview: `url(${blur}) center / cover` },
      { id: "blur:60", label: "Desfoque+", preview: `url(${blur}) center / cover` },
      ...COLORS.map(([label, color]) => ({ id: `color:${color}`, label, preview: color })),
    ];
  }, [base]);
  const pickBg = (key: string) => {
    if (!doc) return;
    const [t, v] = key.split(":");
    const bg: Background = t === "color" ? { type: "color", color: v } : t === "blur" ? { type: "blur", amount: Number(v) } : { type: t as "transparent" | "original" };
    commit({ ...doc, background: bg });
    thumbPending.current = true;
  };
  // atualiza a miniatura depois que o fundo muda (sem travar a interface)
  const thumbPending = useRef(false);
  useEffect(() => {
    if (!thumbPending.current || !doc || !base) return;
    thumbPending.current = false;
    const t = setTimeout(() => makeThumb(doc, { base, cutout }).catch(() => {}), 800);
    return () => clearTimeout(t);
  }, [doc, base, cutout, makeThumb]);

  // ---------- telas de erro / carregando ----------
  if (loadError) {
    return (
      <main className="theme-editor flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <ImageOff className="size-10 text-editor-text-muted" aria-hidden />
        <h1 className="text-lg">{loadError === "not_found" ? "Projeto não encontrado" : "Não deu para abrir o projeto"}</h1>
        <p className="text-sm text-editor-text-muted">{loadError === "not_found" ? "Ele pode ter sido apagado." : "Confira a conexão e tente de novo."}</p>
        <Link href="/"><Button variant="editor-primary">Voltar ao início</Button></Link>
      </main>
    );
  }

  const ready = !!(doc && base);
  const transparent = !!doc && isTransparent(doc) && !holding && !!cutout;
  const hasCutout = !!doc?.cutoutAssetId;

  return (
    <div className="theme-editor fixed inset-0 flex flex-col">
      <EditorHeader
        title={project?.title}
        onBack={() => { if (doc && saveState !== "saved") save(doc); router.push("/"); }}
        onUndo={undo} onRedo={redo}
        canUndo={past.length > 0 && panel !== "refine" && !job} canRedo={future.length > 0 && panel !== "refine" && !job}
        onExport={() => setExportOpen(true)}
        extra={
          <span className="mr-1 flex items-center gap-2">
            <span className="hidden text-2xs text-editor-text-muted sm:inline" aria-live="polite">
              {saveState === "saving" || saveState === "pending" ? "Salvando…" : saveState === "error" ? "Não salvo" : "Salvo"}
            </span>
            {balance !== null && <CreditBadge tone="editor" credits={balance} />}
          </span>
        }
      />

      <div ref={wrapRef} className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-editor-bg">
        {!ready ? (
          <div className="aspect-[4/5] h-3/4 animate-pulse rounded-sm bg-editor-surface-2" role="status" aria-label="Carregando foto" />
        ) : (
          <div className="relative" style={fit ? { width: fit.w, height: fit.h } : undefined}>
            <canvas
              ref={canvasRef}
              role="img"
              aria-label={holding ? "Foto original" : hasCutout ? "Foto com o fundo editado" : "Sua foto"}
              className={cn("block size-full touch-none rounded-[2px]", transparent && "checkerboard", panel === "refine" && "cursor-none")}
              onPointerDown={panel === "refine" ? (e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; stroke(e); } : undefined}
              onPointerMove={panel === "refine" ? (e) => { const p = toImage(e); setCursor({ x: p.sx, y: p.sy }); if (e.buttons) stroke(e); } : undefined}
              onPointerUp={() => { last.current = null; }}
              onPointerLeave={() => setCursor(null)}
            />
            {panel === "refine" && cursor && (
              <span className="pointer-events-none absolute rounded-pill border-2 border-white mix-blend-difference"
                style={{ width: size, height: size, left: cursor.x - size / 2, top: cursor.y - size / 2 }} aria-hidden />
            )}
          </div>
        )}
        {ready && hasCutout && panel !== "refine" && !job && (
          <button
            className="absolute bottom-3 right-3 h-9 select-none rounded-pill bg-editor-surface-2/90 px-3 text-xs font-semibold text-editor-text"
            onPointerDown={() => setHolding(true)} onPointerUp={() => setHolding(false)} onPointerLeave={() => setHolding(false)}
            onKeyDown={(e) => e.key === " " && setHolding(true)} onKeyUp={() => setHolding(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            Segure para ver o original
          </button>
        )}
        {job && <ProcessingOverlay label={job.label} progress={job.progress} onCancel={() => job.abort.abort()} />}
      </div>

      <section aria-label="Opções da ferramenta" className="min-h-[var(--editor-panel-h)] bg-editor-surface">
        {tool === "cutout" && !hasCutout && (
          <div className="flex flex-col gap-3 p-4">
            <p className="text-sm text-editor-text-muted">A IA separa a pessoa ou o objeto do fundo. Roda no seu aparelho; a primeira vez baixa o modelo (~45 MB).</p>
            <Button variant="editor-primary" size="lg" icon={<Scissors className="size-5" />} onClick={runRemoveBg} disabled={!ready} loading={!!job}>
              Tirar o fundo · {TOOL_COST.remove_bg} crédito
            </Button>
          </div>
        )}
        {tool === "cutout" && hasCutout && panel === "bg" && (
          <div className="flex flex-col gap-1 pt-2">
            <div className="flex items-center justify-between px-4">
              <span className="text-xs font-semibold text-editor-text-muted">Fundo</span>
              <Button variant="editor" size="sm" onClick={startRefine} disabled={!cutout}>Ajustar borda</Button>
            </div>
            <ThumbCarousel label="Fundo" items={bgThumbs} value={doc ? bgKey(doc.background) : undefined} onChange={pickBg} loading={!base} />
          </div>
        )}
        {tool === "cutout" && panel === "refine" && (
          <div className="flex flex-col pb-2">
            <BrushControl mode={brush} onMode={setBrush} size={size} onSize={setSize} />
            <div className="flex gap-2 px-4">
              <Button variant="editor" className="flex-1" onClick={cancelRefine} disabled={applying}>Cancelar</Button>
              <Button variant="editor-primary" className="flex-1" onClick={applyRefine} loading={applying}>Aplicar</Button>
            </div>
          </div>
        )}
      </section>

      <ToolBar tools={TOOLS} active={tool} onSelect={(t) => {
        if (job || panel === "refine") return;
        if (t === "cutout") return setTool(t);
        toast({ kind: "credits", title: t === "remove" ? "Apagar objeto será Pro e chega em breve." : "Essa ferramenta chega na próxima etapa." });
      }} />

      <Sheet open={exportOpen} onOpenChange={setExportOpen} title="Salvar foto" tone="editor"
        description={doc ? `${doc.width} × ${doc.height} px` : undefined}>
        <div className="flex flex-col gap-4">
          <Segmented label="Formato" value={fmt} onChange={setFmt}
            options={[{ value: "png", label: doc && isTransparent(doc) ? "PNG transparente" : "PNG" }, { value: "jpg", label: "JPG" }]} />
          {fmt === "jpg" && doc && isTransparent(doc) && <p className="text-xs text-editor-text-muted">JPG não tem transparência: o fundo sai branco.</p>}
          <Button variant="editor-primary" size="lg" icon={<Download className="size-5" />} loading={exporting} onClick={() => exportFile("download")}>Baixar</Button>
          {canShare && <Button variant="editor" size="lg" icon={<Share2 className="size-5" />} disabled={exporting} onClick={() => exportFile("share")}>Compartilhar</Button>}
        </div>
      </Sheet>
    </div>
  );
}
