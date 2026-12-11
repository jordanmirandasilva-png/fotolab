# Componentes — fotolab

Código: `fotolab/src/components/ui/*` e `fotolab/src/components/editor/*`. Vitrine: rota `/design`.
Tokens: `tokens.json` → `node scripts/build-tokens.mjs` → `src/styles/tokens.css` (variáveis CSS + `@theme` do Tailwind v4). Componentes usam só classes de papel (`bg-surface`, `text-editor-text-muted`), nunca hex.
Ícones: Lucide (ISC). Fonte: Inter (OFL). Imagens de exemplo: gradientes próprios.

Dois temas com a mesma escala: **claro** (home, login, projetos, paywall) e **editor** (escuro, a foto em destaque). Classe `.theme-editor` liga o tema escuro.

Alvo de toque mínimo: 44 px. Foco visível: anel de 2 px no `accent` (ou `editor-accent`). `prefers-reduced-motion` desliga animações.

---

```
Button
  variants  primary, secondary, ghost, danger, editor, editor-primary
  sizes     sm 32px, md 40px, lg 48px
  states    default, hover, active (scale .98), focus-visible, disabled (45%), loading (spinner + rótulo mantido, aria-busy)
  tokens    bg accent / text on-accent, radius md, text sm/600
  a11y      <button> real; loading desabilita mas o texto continua para leitor de tela
  used on   todas

IconButton
  variants  tone light | editor
  size      44px
  states    default, hover, pressed (aria-pressed → cor accent), disabled (35%)
  a11y      label obrigatório (aria-label + title)
  used on   S04 header, S15, S16

EditorHeader
  partes    voltar · (espaço) · desfazer · refazer · camadas · Salvar
  height    52px + safe-area topo
  states    desfazer/refazer desabilitados sem histórico; Salvar loading
  a11y      <header>, h1 escondido com o nome do projeto
  used on   S04–S15

ToolBar (barra inferior de ferramentas)
  item      ícone 24 + rótulo 11px, largura 68px, altura 76px + safe-area
  states    ativo (editor-accent, aria-current), premium (coroa editor-premium), novo (selo NOVO)
  teclado   roving tabindex, ←/→ navegam
  used on   S04

ThumbCarousel (filtros, fundos, fontes, stickers)
  item      64×64, radius md, rótulo 11px truncado
  states    selecionado (anel 2px editor-accent), premium (coroa), carregando (6 skeletons)
  a11y      role=listbox / option + aria-selected
  used on   S06, S07 (fundos), S11 (fontes), S12

Slider
  variants  simples (0..100), bipolar (−100..+100, zero no meio, duplo clique zera)
  layout    rótulo 96px · trilho · valor 36px; altura de toque 44px
  states    arrastando, foco no thumb
  a11y      Radix Slider (role=slider, setas, PageUp/Down, Home/End)
  used on   S05, S06, S07, S08, S13

CompareCanvas (placeholder do canvas Konva)
  modes     hold (segurar botão mostra o original), split (divisória arrastável, input range invisível)
  states    normal, transparente (xadrez), carregando
  a11y      role=img com rótulo “Foto original/editada”; espaço segura o comparar
  used on   S04, S07, S09

ProcessingOverlay
  partes    spinner + ícone, texto, barra de progresso opcional, Cancelar opcional
  tokens    scrim 55%, editor-accent
  a11y      role=status aria-live=polite
  used on   S07, S08, S09, S10, S17

BrushControl
  partes    Segmented Apagar|Restaurar (opcional) · Slider tamanho 4..120 · prévia do pincel
  used on   S07, S08, S10, S14

Segmented
  variants  tone light | editor
  states    selecionado, foco
  a11y      role=radiogroup/radio, ←/→
  used on   S07, S16, S19

LayerList
  linha     56px: alça · miniatura 40 (xadrez) · nome · olho · lixeira
  states    selecionada, oculta (nome riscado + muted), travada (cadeado)
  teclado   Alt+↑/↓ reordena (arrastar chega no build com dnd-kit)
  used on   S15

Sheet (bottom sheet / modal)
  layout    celular: colado embaixo, radius xl no topo, alça, safe-area; ≥ md: modal 440px centralizado
  tones     light, editor
  a11y      Radix Dialog: foco preso, Esc fecha, título + descrição ligados
  used on   S16 exportar, S19 paywall, confirmar sair sem salvar

Toast
  kinds     success, error (foreground, pode ter ação “Tentar de novo”), credits
  posição   acima da barra de ferramentas; arrastar para baixo fecha; 4 s
  a11y      Radix Toast (aria-live)
  used on   todas

TextField
  states    default, foco, erro (borda danger + mensagem ligada por aria-describedby), dica
  height    44px, texto 16px (evita zoom do iOS)
  used on   S01, S18 (renomear)

PromptField
  partes    textarea 2 linhas + botão enviar com custo em créditos
  states    vazio (enviar desabilitado), enviando, desabilitado (sem créditos)
  teclado   Enter envia, Shift+Enter quebra linha
  used on   S10, S17

PremiumBadge / CreditBadge
  tones     light, editor
  states    crédito baixo (≤ 5) muda para warning / editor-premium e anuncia “saldo baixo”
  used on   S04, S17, S19, S20

MediaGrid
  layout    3 col (celular), 4 (sm), 6 (md); gap 4px; primeira célula “Câmera”
  states    ready, loading (skeletons, aria-busy), empty, denied (sem permissão → enviar arquivo)
  used on   S03, S18

EmptyState
  partes    ícone em círculo, título, texto, ação
  used on   S03, S18, S12 (busca vazia)
```

## Ainda não construídos (entram no /replica-build)

- Canvas real (Konva) com camadas transformáveis e alças
- Seletor de cor completo (por enquanto: paleta de 6 cores)
- Seletor de fonte com prévia
- Tab bar das telas claras (Home · Projetos · Perfil)
- Card de atalho de IA da Home (S02)
