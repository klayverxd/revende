# Progresso da execução autônoma

Roteiro: `docs/prompts/execucao-autonoma.md`. Atualizado ao fim de cada etapa.
Se o contexto for compactado, retome a partir daqui.

**Início:** 2026-11-28 · **Branch inicial:** `refactor/sistema-v2` (criada da `main`)

Legenda: ⬜ pendente · 🔄 em andamento · ✅ concluída · ⏭️ pulada (ver
`decisoes-pendentes.md`)

---

## Fase 0 — Preparação

| # | Etapa | Estado | Commit | verify |
|---|---|---|---|---|
| 0.1 | Ler fontes da verdade e skills | ✅ | — | — |
| 0.2 | Criar branch `refactor/sistema-v2` e `docs/execucao/` | ✅ | — | — |

## Fase 1 — Arquivos de base (fonte da verdade)

| # | Etapa | Estado | Commit | verify |
|---|---|---|---|---|
| 1.0 | Commitar o layout novo da calculadora (trabalho pendente na árvore) | ✅ | `2603e69` | verde |
| 1.1 | Remover `.claude/skills/imprimimos3d-design/` | ✅ | `8334767` | verde |
| 1.2 | Preservar no `CLAUDE.md` o que a versão anterior documentava | ✅ | `8334767` | verde |
| 1.3 | Conferir coerência entre documentos e skills | ✅ | `8334767` | verde |
| 1.4 | Commit `docs: atualiza fonte da verdade e skills do projeto` | ✅ | `8334767` | verde |

## Fase 2 — Varredura de alinhamento

| # | Etapa | Estado | Commit | verify |
|---|---|---|---|---|
| 2.1 | Varredura de todas as rotas/componentes → `docs/execucao/varredura.md` | ✅ | `6ef005a` | verde |
| 2.2 | Renomeação para "imprimimos" (código e textos) | ✅ | `8f0b1f0` | verde |
| 2.3 | Bug de IDs de placa duplicados + teste | ✅ | `85d3f51` | verde |

## Fase 3 — Layout novo em todo o sistema

| # | Etapa | Estado | Commit | verify |
|---|---|---|---|---|
| 3.0 | Branch `refactor/layout-sistema` | ✅ | — | — |
| 3.1 | Base: tokens, componentes em `src/components/ui/`, tabela, navegação, motion | ✅ | `8e585bf` | verde |
| 3.2 | Tela: Hoje | ✅ | `cc88626` | verde |
| 3.3 | Tela: Pedidos/produção | ✅ | `cc88626 / 220b060` | verde |
| 3.4 | Tela: Produtos e estoque | ✅ | `c99569b` | verde |
| 3.5 | Tela: Venda direta | ✅ | `c99569b` | verde |
| 3.6 | Telas: Consignado (só layout) | ✅ | `e5ac99c` | verde |
| 3.7 | Tela: Financeiro | ✅ | `b27471c` | verde |
| 3.8 | Tela: Configurações | ✅ | `b27471c` | verde |
| 3.9 | Telas: Login e cadastro | ✅ | `b27471c` | verde |
| 3.10 | Tela: extrato público `/r/[token]` | ✅ | `b27471c` | verde |

## Fase 4 — Monorepo e init da Vitrine

| # | Etapa | Estado | Commit | verify |
|---|---|---|---|---|
| 4.0 | Branch `chore/monorepo-vitrine` | ✅ | `—` | verde |
| 4.1 | Monorepo npm workspaces (`apps/sistema`) | ⏭️ | `e931a08 parcial` | verde |
| 4.2 | `packages/tokens` | ✅ | `e931a08` | verde |
| 4.3 | `apps/vitrine` (Next 15 + TS + Tailwind 4 + motion) | ✅ | `e931a08` | verde |
| 4.4 | Amostra brutalista | ✅ | `ef53595` | verde |
| 4.5 | Amostra retropop | ✅ | `ef53595` | verde |
| 4.6 | Amostra orgânica | ✅ | `ef53595` | verde |
| 4.7 | `docs/vitrine/amostras.md` + recomendação | ✅ | `ef53595` | verde |
| 4.8 | Atualizar `CLAUDE.md` e `fluxo-git-deploy` | ✅ | `45897de` | verde |

## Relatório final

| # | Etapa | Estado |
|---|---|---|
| 5.1 | `docs/execucao/relatorio.md` | ✅ |

---

## Diário

### 2026-11-28

- **0.1** Lidas: `CLAUDE.md`, `PRODUCT.md`, roteiro, skills `design-sistema`,
  `design-vitrine`, `fluxo-git-deploy`, `regras-calculadora`; índice de
  `docs/requisitos-ecossistema.md`.
- **0.2** A branch `refactor/sistema-v2` não existia e a sessão estava na `main`
  com a árvore suja. Criada a branch a partir da `main` levando as alterações
  pendentes. Ver `decisoes-pendentes.md` (D1).
- **1.0** `2603e69` — o layout novo da calculadora estava só na árvore de
  trabalho; virou commit próprio antes dos documentos. `verify` verde.
- **1.1–1.4** `8334767` — skills e documentos entram no repositório; a
  `imprimimos3d-design` sai. Restaurado no `CLAUDE.md` o que a reescrita tinha
  perdido (estado da produção, integração Supabase/GitHub, tipos do banco,
  trabalho já feito) e corrigidas três divergências: status do pedido sem
  IDEIA/ORCAMENTO/MIDIA, Vitrine ainda prevista em `(loja)/` dentro deste app,
  e `impeccable` listada como skill do repositório. Decisões concretas da
  implementação da calculadora registradas em `docs/design-decisoes.md`.
  `verify` verde.

- **2.1** `6ef005a` — varredura das 36 rotas feita por quatro leituras paralelas,
  com os achados conferidos por mim antes de virarem documento. Além do
  layout, apareceram problemas de dinheiro: cinco cópias do cálculo financeiro
  do pedido, `pct_falhas` dividido por 100 duas vezes na venda direta,
  divergência de 1000x na unidade do material entre os dois motores de custo e
  dois `fmtDate` com bug de fuso.
- **2.2** `8f0b1f0` — a renomeação já estava feita em tudo que o usuário vê.
  Sobravam o teste E2E (que ainda aceitava o título antigo) e o README, que era
  o texto cru do `create-next-app`. `verify` verde.
- **2.3** `85d3f51` — bug das placas corrigido com `crypto.randomUUID()` num
  módulo testável, mais `normalizarPlacas` para sanear o localStorage já
  corrompido. Conferido que o teste pega o bug. `verify` verde.

- **3.0–3.1** `8e585bf` — a identidade nova entrou **dentro** de
  `src/components/ui/`, preservando a API, então as 48 telas mudaram de
  aparência sem nenhuma reescrita de import (ver D3). A pasta separada de componentes
  novos deixou de existir. Entraram `DataTable`, `EmptyState`, `Stat` e `PageHeading`;
  a casca (barra lateral, superior e menu do celular) foi refeita e a navegação,
  reagrupada por módulo. A raiz, o login, o OAuth e o middleware passaram a
  abrir `/hoje`, e `/dashboard` virou item de menu (D5). Criados `error.tsx` e
  `loading.tsx`, que não existiam em lugar nenhum. Conferido no navegador em
  1440px e 390px. `verify` verde.
  - Durante a conferência, o menu do celular parecia não abrir. Não era bug:
    o `.next` tinha ficado com o build de produção do `verify` e o `next dev`
    servia chunks 404, então nada hidratava. Com `.next` limpo, abre.

- **3.2–3.10** — as 33 telas migradas em cinco frentes paralelas, com arquivos
  disjuntos, e commitadas por grupo: `cc88626` (Hoje e produção), `220b060`
  (pedidos), `c99569b` (catálogo e vendas), `e5ac99c` (consignado), `b27471c`
  (financeiro, configurações, auth e extrato público). Mais `ef4afb0`, que
  unificou os três padrões de aba num `TabsNav` de links — duas frentes tinham
  resolvido a mesma coisa de formas diferentes.
  `npm run verify` verde sobre o conjunto: 170 testes unitários, 49 de banco,
  typecheck, lint e build.
  Resultado: 672 hex da paleta antiga → 0 nas telas; 40 formatadores locais → 0;
  28 tabelas à mão → 4, todas justificadas (edição por linha ou agrupamento).
  Os defeitos que apareceram e **não** foram consertados estão em
  `docs/execucao/achados.md`.

- **4.0–4.3** `e931a08` — workspaces ligados, `packages/tokens` e `apps/vitrine`.
  O sistema **não** foi movido para `apps/sistema`: o `git mv` de `src/` e `tests/`
  falhou porque o `npm run dev` do usuário segurava as pastas, e a permissão para
  encerrá-lo foi negada. Movimento parcial revertido, árvore íntegra. Ver D6.
- **4.8** `45897de` — estrutura real documentada e Vitrine no CI.
- **4.4–4.7** `ef53595` — **oito** direções, não três: o usuário pediu mais cinco
  (Tradicional, Minimalista divertido, Soft 3D/Claymorphism, Swiss Modernism e
  Playful 3D) no meio da execução, e elas entraram na skill `design-vitrine`.
  Capturadas sobre build de produção, com checagem de rolagem lateral, textura e
  alvo de toque no resultado renderizado. Comparação e recomendação escritas.
- **5.1** relatório final em `docs/execucao/relatorio.md`.
