# Recon map: Picsart (iOS/Android/Web) → clone Web/PWA

Escopo: editor de fotos + ferramentas de IA (importar → editar → exportar). Fora: vídeo, comunidade/feed, templates de design em massa.
Para: estudo / portfólio
Data: 2026-12-11

> Regra do projeto: clonamos **funcionalidades e padrões de UX**, nunca código, logos, ícones, stickers, fontes licenciadas ou textos do Picsart. Screens de referência (se houver) ficam em `replica/screens/` e nunca vão para o clone.

## Fontes

| # | fonte | URL | notas |
| --- | --- | --- | --- |
| 1 | App Store BR | https://apps.apple.com/br/app/picsart-editor-de-fotos-ia/id587366035 | 4,8★ (~322 mil), v31.1.1, 290 MB, 16+, preços em BRL |
| 2 | Editor web (marketing) | https://picsart.com/photo-editor/ | ferramentas IA: remover fundo, AI Replace, remover objeto, enhance, gerador |
| 3 | Preços | https://picsart.com/pricing/ | Free / Pro / Ultra (5x Pro) / Enterprise; modelo de créditos |
| 4 | Central de ajuda – créditos | https://support.picsart.com/hc/en-us/articles/30864162142749-Transitioning-to-the-Credits-System | 500 créditos/mês Pro, 200 Plus, sem limite diário |
| 5 | Tutorial custo de créditos | https://picsart.com/tutorials/understand-ai-credit-costs-and-model-pricing/ | custo por modelo (1–2, 3–5 créditos…) |
| 6 | Página gold (tiers antigos) | https://picsart.com/ru/gold | Free: 5 créditos/semana, 100 MB nuvem; Plus: 20 GB, PNG/PDF |
| 7 | Reviews G2 | https://www.g2.com/products/picsart/reviews | 4,5★, elogios: tudo num lugar, remoção de fundo |
| 8 | Docs do SDK | https://docs.picsart.io | existe SDK de editor web embutível (referência de arquitetura) |
| 9 | Conhecimento geral do app mobile | — | layout do editor e barra de ferramentas; **confiança média**, confirmar com vídeos/conta própria |

## Core loop

Abrir uma foto, aplicar uma ou mais edições (principalmente IA: remover fundo/objeto, melhorar, efeitos) e exportar/compartilhar em menos de 1 minuto.

## Telas

| ID | tela | como chegar | propósito | componentes-chave | estados |
| --- | --- | --- | --- | --- | --- |
| S01 | Onboarding / login | 1º acesso | conta (e-mail, Google, Apple) | botões sociais, form | vazio, erro, carregando |
| S02 | Home / Criar | aba inicial | pontos de entrada: "Editar foto", atalhos de IA, recentes | grid de atalhos, carrossel de ferramentas, lista de projetos | vazio (sem projetos), preenchido |
| S03 | Seletor de mídia | botão "+" | escolher foto da galeria/câmera/stock | grid de fotos, abas (galeria/stock), permissão | permissão negada, vazio, carregando |
| S04 | Editor (canvas) | após escolher foto | área central de edição | canvas com zoom/pan, barra inferior de ferramentas, desfazer/refazer, "Salvar/Exportar" | carregando imagem, editado, erro |
| S05 | Ferramenta: Ajustes/Tools | S04 → Tools | cortar, girar, espelhar, redimensionar, perspectiva, curvas, ajustes (brilho, contraste, saturação, calor, nitidez) | sliders, presets de proporção | — |
| S06 | Ferramenta: Efeitos/Filtros | S04 → Efeitos | filtros prontos por categoria | carrossel de miniaturas, slider de intensidade, borracha | carregando miniaturas |
| S07 | Ferramenta: Remover fundo (Cutout) | S04 ou atalho | recorte automático por IA, refinar com pincel | toggle antes/depois, pincel apagar/restaurar, troca de fundo (cor, imagem, blur) | processando, falha, sem créditos |
| S08 | Ferramenta: Remover objeto | S04 | pintar o objeto e apagar (inpainting) | pincel com tamanho, botão "Remover" | processando, falha |
| S09 | Ferramenta: Melhorar (Enhance/upscale) | S04 | aumentar resolução e nitidez | comparação antes/depois, escala 2x/4x | processando, limite plano |
| S10 | Ferramenta: AI Replace / Expand | S04 | selecionar área + prompt de texto, ou expandir a imagem | pincel/seleção, campo de prompt, variações | processando, sem créditos |
| S11 | Ferramenta: Texto | S04 → Texto | adicionar texto | input, seletor de fonte, cor, contorno, sombra, alinhamento, opacidade | — |
| S12 | Ferramenta: Stickers / Adicionar foto | S04 | sobrepor elementos e outras fotos | busca, grid, camadas transformáveis | busca vazia |
| S13 | Ferramenta: Retoque | S04 | suavizar pele, olhos, dentes | sliders, detecção de rosto | nenhum rosto encontrado |
| S14 | Ferramenta: Desenhar / Pincéis / Bordas / Molduras | S04 | camadas criativas | pincel, paleta de cores | — |
| S15 | Camadas | S04 | ordenar, ocultar, opacidade, blend | lista de camadas arrastável | — |
| S16 | Exportar / Compartilhar | S04 → Salvar | salvar no aparelho, formato, qualidade, compartilhar | opções JPG/PNG, tamanho, botões de share | salvando, salvo, erro |
| S17 | Gerador de imagem IA | Home → atalho | texto → imagem | prompt, estilos, proporção, modelo, custo em créditos | gerando, falha (créditos devolvidos), resultados |
| S18 | Projetos / Meus arquivos | aba perfil | reabrir edições salvas (nuvem) | grid de projetos | vazio, preenchido |
| S19 | Paywall / Planos | ao usar recurso Pro ou sem créditos | assinatura | cards Free/Pro/Ultra, mensal/anual | trial, já assinante |
| S20 | Perfil / Configurações / Créditos | aba perfil | conta, saldo de créditos, assinatura | contador de créditos | — |

## Fluxos

```
F01 Remover o fundo de uma foto e salvar  (core)
    S02 -> S03 -> S04 -> S07 -> S16
    happy path: 5 toques (Criar, escolher foto, Remover fundo, Aplicar, Salvar PNG)
    edge: recorte ruim (refinar com pincel), foto enorme, sem créditos -> S19, falha da IA

F02 Editar foto com filtro + texto e compartilhar
    S02 -> S03 -> S04 -> S06 -> S11 -> S16
    happy path: ~8 toques
    edge: desfazer várias vezes, sair sem salvar (perguntar), fonte não carrega

F03 Apagar um objeto da foto
    S04 -> S08 -> S16
    happy path: 4 toques + pincelada
    edge: área grande demais, resultado ruim -> refazer

F04 Gerar imagem a partir de texto e editar
    S02 -> S17 -> S04 -> S16
    happy path: 4 toques + digitar prompt
    edge: prompt bloqueado (moderação), créditos insuficientes, geração falha (reembolso)

F05 Ajustar (cortar 1:1, brilho) para post
    S04 -> S05 -> S16
    happy path: 4 toques

F06 Reabrir um projeto salvo
    S20/S18 -> S04
    edge: projeto de outro aparelho, versão antiga

F07 Assinar / comprar créditos
    qualquer ferramenta Pro -> S19 -> checkout -> volta à ferramenta
```

Número a bater: **F01 em ≤ 5 toques e < 10 s de processamento.**

## Componentes

| componente | variantes | estados | usado em |
| --- | --- | --- | --- |
| Botão | primário, secundário, ghost, ícone, "Pro" (com coroa/selo) | default, pressionado, desabilitado, carregando | todas |
| Barra de ferramentas inferior | rolagem horizontal ícone+rótulo | ativo, bloqueado (Pro) | S04 |
| Header do editor | voltar, desfazer, refazer, camadas, salvar | desfazer desabilitado | S04–S15 |
| Slider | simples, bipolar (−100…+100) | arrastando, valor | S05, S06, S13 |
| Carrossel de miniaturas | filtros, fontes, stickers | selecionado, carregando | S06, S11, S12 |
| Canvas | zoom, pan, comparar antes/depois | carregando, processando (overlay) | S04+ |
| Pincel | apagar, restaurar, tamanho, dureza | — | S07, S08, S10, S14 |
| Camada transformável | texto, sticker, imagem | selecionada (alças girar/escala), travada | S11, S12, S15 |
| Bottom sheet / modal | confirmar sair, exportar, paywall | aberto/fechado | S16, S19 |
| Toast | sucesso, erro, sem créditos | — | todas |
| Overlay de processamento IA | progresso, cancelar | — | S07–S10, S17 |
| Grid de mídia | galeria, stock, projetos | vazio, carregando | S03, S18 |
| Contador de créditos | badge | baixo saldo | S17, S19, S20 |
| Campo de prompt | com estilos/sugestões | moderado/erro | S10, S17 |

## Modelo de dados inferido

```
User          id, email, name, avatar_url, plan (free|pro|ultra), created_at
              evidência: S01, S19, S20 · confiança: alta

CreditLedger  id, user_id, delta (+/-), reason (monthly_grant|weekly_free|generation|refund|top_up), tool, created_at
              evidência: artigo de créditos (fonte 4), "créditos devolvidos se falhar" (fonte 3) · confiança: alta (para saldo); estrutura é palpite

Subscription  id, user_id, plan, period (monthly|annual|weekly), status, renews_at, provider (stripe|apple|google)
              evidência: S19, preços BRL na App Store · confiança: alta

Asset         id, user_id, storage_path, width, height, mime, source (upload|camera|stock|generated), created_at
              evidência: S03, S17, cota de nuvem 100 MB/20 GB · confiança: alta

Project       id, user_id, title, base_asset_id, document (json: camadas + histórico), thumbnail_path, updated_at
              evidência: S18, "Meus arquivos" na nuvem · confiança: média (formato do json é palpite)

Layer (dentro de Project.document)
              id, type (image|text|sticker|drawing|adjustment), transform {x,y,scale,rotation}, opacity, blend_mode, props (json), z
              evidência: S11, S12, S15 · confiança: média

AiJob         id, user_id, tool (remove_bg|remove_object|enhance|replace|expand|generate), input_asset_id, mask_asset_id,
              prompt, model, cost_credits, status (queued|running|done|failed), output_asset_id, created_at
              evidência: S07–S10, S17, custo por modelo (fonte 5) · confiança: média

Export        id, project_id, format (jpg|png|pdf), width, height, asset_id, created_at
              evidência: S16, "PNG/PDF no Plus" (fonte 6) · confiança: média
```

Relações: User 1-n Asset, User 1-n Project, Project 1-n Layer (json), User 1-n AiJob, AiJob n-1 Asset (entrada/saída), User 1-n CreditLedger, User 1-1 Subscription.

## Feature matrix

Ver `features.csv`. Must: 15, should: 12, could: 9, skip: 7.

## Fora do escopo (não pode ou não deve ser clonado)

- Biblioteca de 60 milhões de stickers, fontes e templates do Picsart (conteúdo próprio/licenciado) → usar fontes Google Fonts, ícones/stickers open-source (ex.: OpenMoji, Twemoji com licença) ou gerados.
- Stock Getty Images (parceria licenciada) → usar API do Unsplash/Pexels se quiser stock.
- Comunidade, feed, desafios, "Picsart Spaces" (rede e usuários deles).
- Modelos de IA proprietários → usar APIs públicas (ex.: remove.bg, Replicate, fal.ai, OpenAI/Gemini image) ou modelos open-source (rembg/BiRefNet, LaMa para inpainting, Real-ESRGAN para upscale).
- Marca, nome, ícones, cores exatas, assistente "Aura", agentes de IA.
- Editor de vídeo, AI avatars, face swap (fora do recorte; face swap também tem risco de abuso).

## Tamanho

Telas 20 (≈14 no recorte), fluxos 7, entidades 7.
Partes difíceis:
1. **Motor de canvas** com camadas, transformações, histórico de desfazer/refazer e exportação em alta resolução (Konva.js ou Fabric.js ajudam muito).
2. **Pipeline de IA**: fila de jobs, upload de máscara, custo/reembolso de créditos, latência e custo das APIs.
3. **Performance no celular** (fotos de 12 MP no navegador, memória do canvas, PWA offline para edições básicas).

Tamanho: **M** (algumas semanas) para o recorte editor + 4 ferramentas de IA. O app completo seria XL.
