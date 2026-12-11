# Arquitetura: editor de fotos com IA (estudo das funcionalidades do Picsart)

Base: `recon.md` e `features.csv`. Recorte: editor de fotos + IA, Web/PWA, portfólio.
Nome provisório do projeto: **fotolab** (trocar em /replica-brand).

## Stack

| camada | escolha | por quê |
| --- | --- | --- |
| web | Next.js 15 (App Router) + TypeScript | você já usa no app de treino; server actions para IA |
| estilo | Tailwind + tokens de /replica-design | rápido e consistente |
| canvas | **Konva.js** (react-konva) | camadas, transformar (alças), exportação em alta resolução, eventos de toque |
| filtros/ajustes | Konva filters + WebGL (glfx.js ou shader próprio) para LUTs | 12 MP em tempo real só com GPU |
| estado do editor | Zustand + histórico de "patches" (immer) | desfazer/refazer barato |
| banco | Postgres no Supabase | um banco só, RLS, você já tem conta |
| auth | Supabase Auth (e-mail + Google) | integrado ao RLS |
| arquivos | Supabase Storage, bucket privado `assets` | URLs assinadas, RLS por pasta |
| IA | **fal.ai** (BiRefNet remover fundo, LaMa remover objeto, ESRGAN upscale, Flux gerar/preencher) | API pública, paga por uso, webhooks; trocar modelo = trocar 1 string |
| IA sem custo (opcional) | transformers.js + BiRefNet no navegador | remover fundo grátis, offline; mais lento em celular fraco |
| pagamentos | Stripe Checkout + Billing (modo teste) | portfólio: mostra o fluxo sem cobrar |
| e-mail | e-mails do Supabase Auth | não precisa de mais nada no recorte |
| jobs | Vercel Cron | concessão mensal de créditos, limpeza |
| hospedagem | Vercel | já usa; PWA via `next-pwa`/serwist |

Sem microserviços. Processamento de imagem comum (ajustes, filtros, texto, corte, exportação) roda **no navegador**; o servidor só chama a IA e guarda arquivos.

## Schema

Tabelas: 6 (`profiles`, `assets`, `projects`, `ai_jobs`, `credit_ledger`, `subscriptions`) + view `credit_balances` + bucket `assets`.
Acesso: **RLS** em todas. Cliente só lê jobs/créditos; escrita via função `start_ai_job` (security definer) e pelo servidor com service role.
SQL completo: `schema.sql` (validado sintaticamente, 56 comandos).

Formato de `projects.document` (versionado):

```json
{
  "version": 1, "width": 3024, "height": 4032,
  "background": { "type": "asset", "assetId": "…" },
  "adjust": { "brightness": 0, "contrast": 0, "saturation": 0, "warmth": 0, "sharpen": 0 },
  "filter": { "id": "vivid-01", "intensity": 0.8 },
  "crop": { "x": 0, "y": 0, "w": 3024, "h": 3024, "rotation": 0, "flipX": false },
  "layers": [
    { "id": "l1", "type": "image", "assetId": "…", "x": 0, "y": 0, "scale": 1, "rotation": 0, "opacity": 1, "blend": "normal" },
    { "id": "l2", "type": "text", "text": "Olá", "font": "Inter", "size": 96, "fill": "#fff", "stroke": "#000", "strokeWidth": 4, "shadow": null, "x": 100, "y": 200, "rotation": 0, "opacity": 1 }
  ]
}
```

Edições destrutivas de IA (fundo removido, objeto apagado) geram um **novo asset** e trocam o `assetId` da camada — o original fica guardado, então "desfazer" funciona também para IA.

## API

Server actions / route handlers do Next.js. Todas exigem sessão, exceto webhooks.

| método rota | faz | quem | entrada | saída | fluxo |
| --- | --- | --- | --- | --- | --- |
| — (Supabase Auth) | login e-mail / Google | público | — | sessão | — |
| POST /api/assets/upload-url | cria URL assinada de upload em `{uid}/uploads/…` | usuário | mime, tamanho, largura, altura | url, storage_path | F01–F05 |
| POST /api/assets | registra asset após upload (confere que o arquivo existe e o tamanho) | usuário | storage_path, metadados | asset | F01–F05 |
| GET /api/assets/:id/url | URL assinada de leitura (1 h) | dono | id | url | todos |
| GET /api/projects | lista projetos | dono | cursor | projetos + thumbnails | F06 |
| POST /api/projects | cria projeto a partir de um asset | usuário | asset_id | projeto | F01–F05 |
| PATCH /api/projects/:id | salva documento (autosave a cada 5 s ocioso) | dono | document, revision | revision nova ou 409 | todos |
| DELETE /api/projects/:id | apaga projeto | dono | id | ok | F06 |
| POST /api/ai/jobs | **inicia job**: `start_ai_job` (débito atômico) → envia ao fal.ai com webhook | usuário | tool, input_asset_id, mask_asset_id?, prompt?, params, idempotency_key | job (status queued) | F01, F03, F04 |
| GET /api/ai/jobs/:id | status do job (o cliente também ouve via Supabase Realtime) | dono | id | job + url do resultado | F01, F03, F04 |
| POST /api/webhooks/fal | resultado da IA: baixa imagem, salva asset, marca succeeded; se falhou, `refund_ai_job` | fal.ai (assinatura verificada) | payload | 200 | F01, F03, F04 |
| GET /api/credits | saldo + extrato | dono | — | balance, ledger | F07 |
| POST /api/billing/checkout | sessão Stripe Checkout | usuário | plan, period | url | F07 |
| POST /api/billing/portal | portal do cliente Stripe | assinante | — | url | F07 |
| POST /api/webhooks/stripe | sincroniza assinatura, concede créditos do plano | Stripe (assinatura verificada) | evento | 200 | F07 |

Custo por ferramenta (config no servidor, nunca vem do cliente): remove_bg 1 · remove_object 2 · enhance 2 · replace/expand 4 · generate 3.
Free: 20 créditos no cadastro + 5/semana. Pro: 300/mês. Ultra: 1500/mês (números do clone, não do original).

Webhooks de entrada: fal.ai, Stripe. Saída: nenhum.
Jobs (Vercel Cron):
- `0 3 * * 1` créditos semanais do plano free (`weekly_free`; insere só se o usuário não tiver `weekly_free` nos últimos 6 dias, então rodar duas vezes não duplica).
- `*/10 * * * *` jobs presos em `running` há > 5 min → `failed` + reembolso.
- `0 4 * * *` apagar assets órfãos (`ai_output`/`mask` sem projeto há > 7 dias) e recalcular `storage_used_bytes`.

Só APIs públicas com suas próprias chaves. Nada de endpoints privados do Picsart.

## As partes que mordem

- **Memória no celular:** foto de 12 MP = ~48 MB por cópia no canvas. Editar numa versão reduzida (lado maior 2048 px) e aplicar tudo de novo no original só na exportação, num OffscreenCanvas/Web Worker. iOS Safari limita o tamanho do canvas (~16,7 MP): limitar a exportação a 4096 px.
- **EXIF/orientação:** fotos de iPhone vêm giradas pelo EXIF e podem ser HEIC. Normalizar no upload (createImageBitmap com `imageOrientation: 'from-image'`; HEIC → JPEG com `heic2any`).
- **Idempotência:** duplo toque em "Remover fundo" → mesma `idempotency_key` → mesmo job e um débito só. Webhook do fal/Stripe chegando duas vezes → `provider_request_id` e `stripe_event_id` únicos.
- **Corrida de créditos:** dois jobs ao mesmo tempo com saldo para um → `pg_advisory_xact_lock` por usuário dentro de `start_ai_job`.
- **Reembolso:** toda falha (provedor, timeout, imagem rejeitada) passa por `refund_ai_job`, que só reembolsa uma vez (índice único).
- **Limites de arquivo:** 30 MB e 8192 px no banco e no bucket; o cliente comprime antes de subir.
- **Custo da IA:** limite por usuário (ex.: 30 jobs/hora) e créditos evitam conta surpresa; no portfólio, deixar o modo "IA no navegador" como padrão para remover fundo.
- **Moderação:** prompts de geração passam por filtro do próprio provedor + lista de bloqueio; nada de face swap.
- **Realtime:** status do job via Supabase Realtime na tabela `ai_jobs` (RLS se aplica).
- **Offline/PWA:** editor e filtros funcionam offline; IA e salvar na nuvem mostram "sem conexão" e enfileiram o salvamento.
- **Conflito de edição:** `revision` no projeto; se outro aparelho salvou antes, 409 → perguntar qual manter.
- **LGPD/excluir conta:** `on delete cascade` de auth.users apaga tudo no banco; job apaga a pasta `{uid}/` do Storage.

## Ordem de construção

1. **Fatia vertical (feia, ponta a ponta)** — F01
   Telas S01, S03, S04, S07, S16 · tabelas profiles, assets, projects, ai_jobs, credit_ledger · rotas upload-url, assets, projects (POST), ai/jobs, webhooks/fal.
   Pronto quando: entro com Google, escolho foto no celular, removo o fundo, baixo o PNG e vejo 1 crédito a menos.
2. **Essenciais** (15 must)
   - Editor: zoom/pan, desfazer/refazer, camadas transformáveis, antes/depois (S04, S15)
   - Ajustes: cortar, girar, espelhar, sliders (S05)
   - Filtros com intensidade (S06)
   - Recorte: refinar com pincel, trocar fundo (S07)
   - Texto (S11)
   - Exportar JPG/PNG (S16)
3. **Importantes** (12 should): remover objeto (S08), melhorar (S09), gerador (S17), créditos/extrato (S20), stickers (S12), painel de camadas (S15), projetos na nuvem + autosave (S18), retoque (S13), Web Share, aviso ao sair, paywall Stripe teste (S19), PWA instalável.
4. **Opcionais** (9 could): AI Replace/Expand (S10), desenho, bordas, blend modes, curvas/perspectiva, lote, colagem, stock Unsplash.
5. **Correções do /replica-entrepreneur** (o que os usuários do Picsart reclamam) — depois que rodar.
