# fotolab

Editor de fotos com IA que roda no navegador — projeto de estudo, reconstruindo do zero (sem copiar código nem assets) as funcionalidades centrais de editores como o Picsart.

## O que já funciona

- Login por link no e-mail (Supabase Auth) — Google pronto no código, falta ativar no painel
- Escolher foto da galeria ou câmera (corrige a rotação EXIF, limita a 12 MP para caber na memória do celular)
- **Tirar o fundo com IA no próprio aparelho** (RMBG-1.4 via transformers.js num Web Worker — sem custo de servidor)
- Trocar o fundo (transparente, original, desfoque, cores) e ajustar a borda com pincel (apagar/restaurar)
- Desfazer/refazer, segurar para comparar com o original
- Exportar PNG transparente ou JPG na resolução original, ou compartilhar (Web Share)
- Projetos salvos automaticamente na nuvem com trava de revisão (evita sobrescrever edição de outro aparelho)
- Créditos: gasto atômico no banco, idempotente (toque duplo não cobra duas vezes), reembolso automático se a IA falhar, extrato

## Stack

Next.js 15 (App Router) · TypeScript · Tailwind v4 com tokens de design · Radix UI · Supabase (Postgres + RLS + Storage + Auth) · transformers.js / ONNX Runtime Web · Vercel

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha com as chaves do seu Supabase
npm run dev
```

Sem as variáveis do Supabase o app abre em **modo demonstração** (dados em memória).
`NEXT_PUBLIC_FAKE_AI=1` troca a IA por uma máscara falsa, útil para testes automatizados.

O banco está em [`design/schema.sql`](design/schema.sql). Planejamento, sistema de design e registro da construção em [`design/`](design/).

## Licenças

- Código: seu.
- Modelo RMBG-1.4 (BRIA AI): licença **não comercial** — ok para estudo/portfólio. Para uso comercial, troque por BiRefNet (MIT) ou uma API paga em `src/lib/ai/rmbg.worker.ts`.
- Ícones Lucide (ISC), fonte Inter (OFL).
