"use client";
import { useState } from "react";
import {
  Crop, SlidersHorizontal, Wand2, Scissors, Eraser, Type, Sticker, Sparkles, ZapIcon, Smile, Plus, ImageUp, Download,
} from "lucide-react";
import { Button, IconButton } from "@/components/ui/button";
import { PremiumBadge, CreditBadge } from "@/components/ui/badge";
import { TextField, PromptField } from "@/components/ui/field";
import { Slider } from "@/components/ui/slider";
import { Sheet } from "@/components/ui/sheet";
import { Segmented } from "@/components/ui/segmented";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { EditorHeader } from "@/components/editor/editor-header";
import { ToolBar, type Tool } from "@/components/editor/tool-bar";
import { ThumbCarousel, type Thumb } from "@/components/editor/thumb-carousel";
import { CompareCanvas } from "@/components/editor/compare-canvas";
import { ProcessingOverlay } from "@/components/editor/processing-overlay";
import { BrushControl, type BrushMode } from "@/components/editor/brush-control";
import { LayerList, type LayerRow } from "@/components/editor/layer-list";
import { MediaGrid } from "@/components/editor/media-grid";

// Imagens de exemplo feitas só com gradientes (nada de foto de terceiros)
const SCENE = "linear-gradient(180deg,#f7b267 0%,#f4845f 35%,#7b4b94 70%,#2b2d42 100%)";
const SCENE_EDIT = "linear-gradient(180deg,#ffd29a 0%,#ff8f6b 35%,#8f5aa8 70%,#2b2d42 100%)";
const CUTOUT = "radial-gradient(circle at 50% 42%,#f4845f 0 22%,transparent 22.5%),radial-gradient(ellipse at 50% 85%,#7b4b94 0 30%,transparent 30.5%)";

const TOOLS: Tool[] = [
  { id: "ai", label: "IA", icon: Sparkles, isNew: true },
  { id: "cutout", label: "Recortar", icon: Scissors },
  { id: "remove", label: "Apagar obj.", icon: Eraser, premium: true },
  { id: "enhance", label: "Melhorar", icon: ZapIcon },
  { id: "adjust", label: "Ajustes", icon: SlidersHorizontal },
  { id: "crop", label: "Cortar", icon: Crop },
  { id: "filters", label: "Filtros", icon: Wand2 },
  { id: "text", label: "Texto", icon: Type },
  { id: "stickers", label: "Stickers", icon: Sticker },
  { id: "retouch", label: "Retoque", icon: Smile },
];

const FILTERS: Thumb[] = [
  ["none", "Original", SCENE], ["warm", "Quente", "linear-gradient(180deg,#ffc988,#e06c3c,#5b2e46)"],
  ["cool", "Frio", "linear-gradient(180deg,#a8d8ff,#5f8fd6,#2a2d5b)"], ["mono", "P&B", "linear-gradient(180deg,#eee,#888,#222)"],
  ["fade", "Suave", "linear-gradient(180deg,#f3ddd0,#d6a8a0,#7d6a84)"], ["pop", "Vivo", "linear-gradient(180deg,#ffe066,#ff5d8f,#3a0ca3)", true],
  ["film", "Filme", "linear-gradient(180deg,#e9d8a6,#94a084,#3d405b)", true],
].map(([id, label, preview, premium]) => ({ id, label, preview, premium } as Thumb));

const COLORS = ["#ffffff", "#121418", "#4150d8", "#c22f2f", "#1d7748", "#f4c542"];

function Section({ id, title, children, dark }: { id: string; title: string; children: React.ReactNode; dark?: boolean }) {
  return (
    <section id={id} className={dark ? "theme-editor rounded-xl p-5" : "rounded-xl border border-border p-5"}>
      <h2 className="mb-4 text-lg">{title}</h2>
      {children}
    </section>
  );
}

export default function DesignPage() {
  const toast = useToast();
  const [tool, setTool] = useState("filters");
  const [filter, setFilter] = useState("warm");
  const [intensity, setIntensity] = useState(80);
  const [bright, setBright] = useState(12);
  const [contrast, setContrast] = useState(-8);
  const [brush, setBrush] = useState<BrushMode>("erase");
  const [size, setSize] = useState(40);
  const [prompt, setPrompt] = useState("");
  const [sheet, setSheet] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const [fmt, setFmt] = useState<"jpg" | "png">("png");
  const [period, setPeriod] = useState<"monthly" | "annual">("annual");
  const [layers, setLayers] = useState<LayerRow[]>([
    { id: "t", type: "text", name: "Pôr do sol", visible: true },
    { id: "s", type: "sticker", name: "Estrela", visible: false },
    { id: "b", type: "image", name: "Foto", visible: true, locked: true, preview: SCENE },
  ]);
  const [sel, setSel] = useState("t");

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-6 p-4 md:p-8">
      <header>
        <p className="text-xs uppercase tracking-wider text-text-muted">fotolab · sistema de design</p>
        <h1 className="text-xl">Componentes base</h1>
        <p className="mt-1 text-sm text-text-muted">Cores são placeholders neutros até o /replica-brand. Nada aqui vem do Picsart.</p>
      </header>

      <Section id="type" title="Tipografia">
        <div className="flex flex-col gap-1">
          <p className="text-display">Display 40</p>
          <p className="text-xl">Título 28</p>
          <p className="text-lg">Subtítulo 20</p>
          <p className="text-base">Corpo 16 — edite fotos em segundos, direto no navegador.</p>
          <p className="text-sm text-text-muted">Pequeno 14, texto secundário</p>
          <p className="text-xs">Legenda 12</p>
          <p className="text-2xs">Rótulo de ferramenta 11</p>
        </div>
      </Section>

      <Section id="buttons" title="Botões e selos">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Excluir</Button>
          <Button loading>Salvando</Button>
          <Button disabled>Desabilitado</Button>
          <Button size="lg" icon={<ImageUp className="size-5" />}>Escolher foto</Button>
          <Button size="sm" variant="secondary" icon={<Plus className="size-4" />}>Novo</Button>
          <PremiumBadge />
          <CreditBadge credits={42} />
          <CreditBadge credits={3} />
        </div>
      </Section>

      <Section id="fields" title="Campos e controles">
        <div className="grid gap-4 md:grid-cols-3">
          <TextField label="E-mail" type="email" placeholder="voce@exemplo.com" hint="Enviamos um link de acesso." />
          <TextField label="Nome do projeto" defaultValue="" error="Dê um nome ao projeto." />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Formato</span>
            <Segmented tone="light" label="Formato de exportação" value={fmt} onChange={setFmt}
              options={[{ value: "jpg", label: "JPG" }, { value: "png", label: "PNG" }]} />
          </div>
        </div>
      </Section>

      <Section id="empty" title="Estados vazios e grade de mídia">
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState icon={<ImageUp className="size-5" />} title="Nenhum projeto ainda" body="Suas edições salvas aparecem aqui." action={<Button size="sm">Editar uma foto</Button>} />
          <MediaGrid
            onPick={() => {}} onCamera={() => {}}
            items={FILTERS.slice(1).map((f) => ({ id: f.id, preview: f.preview, label: `Foto ${f.label}` }))}
          />
        </div>
      </Section>

      <Section id="editor" title="Editor (tema escuro)" dark>
        <div className="mx-auto flex h-[720px] max-w-[420px] flex-col overflow-hidden rounded-xl border border-editor-border">
          <EditorHeader onBack={() => {}} onUndo={() => {}} onRedo={() => {}} canUndo canRedo={false}
            onLayers={() => {}} onExport={() => setSheet(true)} />
          <CompareCanvas before={SCENE} after={FILTERS.find((f) => f.id === filter)!.preview} />
          <div className="h-[var(--editor-panel-h)] bg-editor-surface">
            {tool === "filters" && (
              <>
                <ThumbCarousel label="Filtros" items={FILTERS} value={filter} onChange={setFilter} />
                <div className="px-4"><Slider label="Intensidade" value={intensity} onChange={setIntensity} /></div>
              </>
            )}
            {tool === "adjust" && (
              <div className="px-4 py-2">
                <Slider bipolar label="Brilho" value={bright} onChange={setBright} />
                <Slider bipolar label="Contraste" value={contrast} onChange={setContrast} />
              </div>
            )}
            {(tool === "cutout" || tool === "remove") && (
              <BrushControl mode={brush} onMode={setBrush} size={size} onSize={setSize} showMode={tool === "cutout"} />
            )}
            {tool === "ai" && (
              <div className="p-4"><PromptField value={prompt} onChange={setPrompt} cost={3} onSubmit={() => toast({ kind: "credits", title: "−3 créditos · gerando…" })} /></div>
            )}
            {!["filters", "adjust", "cutout", "remove", "ai"].includes(tool) && (
              <p className="p-6 text-center text-sm text-editor-text-muted">Painel “{TOOLS.find((t) => t.id === tool)?.label}” chega no /replica-build.</p>
            )}
          </div>
          <ToolBar tools={TOOLS} active={tool} onSelect={(id) => (id === "remove" ? setPaywall(true) : setTool(id))} />
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm text-editor-text-muted">Processando IA · recorte transparente</h3>
            <div className="relative h-[360px] overflow-hidden rounded-lg">
              <CompareCanvas before={SCENE} after={CUTOUT} transparent mode="split" className="h-full" />
              <ProcessingOverlay label="Removendo o fundo…" progress={62} onCancel={() => {}} />
            </div>
          </div>
          <div>
            <h3 className="mb-2 text-sm text-editor-text-muted">Camadas</h3>
            <div className="rounded-lg bg-editor-surface">
              <LayerList
                layers={layers} selected={sel} onSelect={setSel}
                onToggle={(id) => setLayers((ls) => ls.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)))}
                onDelete={(id) => setLayers((ls) => ls.filter((l) => l.id !== id))}
                onMove={(id, d) => setLayers((ls) => {
                  const i = ls.findIndex((l) => l.id === id), j = i + d;
                  if (j < 0 || j >= ls.length) return ls;
                  const c = [...ls]; [c[i], c[j]] = [c[j], c[i]]; return c;
                })}
              />
            </div>
            <h3 className="mb-2 mt-4 text-sm text-editor-text-muted">Cor do texto</h3>
            <div role="radiogroup" aria-label="Cor" className="flex gap-2">
              {COLORS.map((c) => (
                <button key={c} role="radio" aria-checked={c === "#ffffff"} aria-label={c} className="size-9 rounded-pill ring-2 ring-offset-2 ring-offset-editor-bg aria-checked:ring-editor-accent ring-transparent" style={{ background: c }} />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="editor" size="sm" onClick={() => toast({ kind: "success", title: "Foto salva na galeria" })}>Toast sucesso</Button>
              <Button variant="editor" size="sm" onClick={() => toast({ kind: "error", title: "Não deu para remover o fundo. Créditos devolvidos." , action: { label: "Tentar de novo", onClick: () => {} } })}>Toast erro</Button>
              <IconButton label="Baixar"><Download className="size-5" /></IconButton>
              <CreditBadge tone="editor" credits={18} />
              <PremiumBadge tone="editor" />
            </div>
          </div>
        </div>
      </Section>

      <Sheet open={sheet} onOpenChange={setSheet} title="Salvar foto" description="Escolha o formato e o tamanho." tone="editor">
        <div className="flex flex-col gap-4">
          <Segmented label="Formato" value={fmt} onChange={setFmt} options={[{ value: "jpg", label: "JPG" }, { value: "png", label: "PNG (transparente)" }]} />
          <Button variant="editor-primary" size="lg" icon={<Download className="size-5" />} onClick={() => { setSheet(false); toast({ kind: "success", title: "Foto salva" }); }}>
            Baixar
          </Button>
          <Button variant="editor" size="lg">Compartilhar</Button>
        </div>
      </Sheet>

      <Sheet open={paywall} onOpenChange={setPaywall} title="Desbloqueie o Pro" description="Apagar objetos e mais créditos de IA todo mês.">
        <div className="flex flex-col gap-4">
          <Segmented tone="light" label="Período" value={period} onChange={setPeriod}
            options={[{ value: "monthly", label: "Mensal" }, { value: "annual", label: "Anual −40%" }]} />
          {[
            { name: "Pro", price: period === "annual" ? "R$ 19,90" : "R$ 32,90", credits: 300 },
            { name: "Ultra", price: period === "annual" ? "R$ 59,90" : "R$ 99,90", credits: 1500 },
          ].map((p, i) => (
            <label key={p.name} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-4 has-checked:border-accent has-checked:bg-surface">
              <input type="radio" name="plan" defaultChecked={i === 0} className="size-5 accent-[var(--c-accent)]" />
              <span className="flex-1">
                <span className="flex items-center gap-2 text-base font-semibold">{p.name} {p.name === "Pro" && <PremiumBadge />}</span>
                <span className="text-sm text-text-muted">{p.credits} créditos/mês · todas as ferramentas</span>
              </span>
              <span className="text-right text-sm font-semibold">{p.price}<span className="block text-xs font-normal text-text-muted">/mês</span></span>
            </label>
          ))}
          <Button size="lg">Continuar</Button>
          <p className="text-center text-xs text-text-muted">Preços de exemplo (modo de teste). Cancele quando quiser.</p>
        </div>
      </Sheet>
    </main>
  );
}
