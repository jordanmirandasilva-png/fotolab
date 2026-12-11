# Build log — fotolab

| tela | data | status | o que falta | o que foi mais difícil |
| --- | --- | --- | --- | --- |
| shell | 2026-12-11 | feito | — | camada de dados com dois modos (Supabase / demo) para testar sem acesso ao banco |
| S01 login | 2026-12-11 | parcial | Google precisa ser ativado no painel do Supabase | — |
| S02 home | 2026-12-11 | feito | atalhos “Apagar objeto”, “Nitidez” e “Criar com texto” são “em breve” | — |
| S03 escolher foto | 2026-12-11 | feito | stock de fotos | orientação EXIF e limite de 12 MP para o iOS |
| S04 editor | 2026-12-11 | parcial | zoom/pan, camadas, demais ferramentas | histórico + salvamento automático com trava de revisão |
| S07 tirar fundo | 2026-12-11 | feito | testar o modelo real no celular | IA roda em Web Worker; máscara pequena aplicada na foto em resolução cheia |
| S16 exportar | 2026-12-11 | feito | — | — |
| S18 projetos | 2026-12-11 | feito | renomear | — |
| S19 planos | 2026-12-11 | parcial | Stripe | — |
| S20 perfil/créditos | 2026-12-11 | feito | — | — |
| S17 gerar | — | stub | tudo | — |

Testes: fluxo F01 automatizado (Playwright, modo demo + IA falsa): foto com EXIF girado → tirar fundo → fundo branco → desfazer/refazer → pincel → PNG transparente 3000×4000 → projeto na lista → extrato com −1. Sem erros no console.
F01: 2 toques até o fundo removido (atalho + escolher foto), 4 até o PNG baixado. Meta era ≤ 5.

Achado na revisão: a primeira versão de `start_ai_job` aceitava o custo vindo do cliente; agora o custo é decidido dentro do banco.
