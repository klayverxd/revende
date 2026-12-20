# Varredura de alinhamento — sistema

Levantamento de 2026-11-28 (execução autônoma, `docs/prompts/execucao-autonoma.md`).
Só leitura: nada foi alterado para produzir este documento.

**Referência do layout novo:** `src/app/(app)/calculadora/` + os componentes novos (hoje em `src/components/ui/`)
(tokens `bg-paper`, `text-ink`, `border-hairline`, `text-mid-gray`, `bg-primary`,
`rounded-card`, `rounded-control`; ícones `lucide-react`).
**Layout antigo:** hex literais (`#0C447C`, `#185FA5`, `#378ADD`, `#B5D4F4`,
`#E6F1FB`, `#F4F8FD`) ou classes `marca-*`, componentes de `@/components/ui`.

Convenções conferidas em cada arquivo (fonte: `CLAUDE.md`, "Fontes únicas"):
cálculo de negócio dentro do componente · `parseFloat` com `replace` em vez de
`parseNum` · `toFixed` para dinheiro em vez de `arredondar` · formatação de moeda
local em vez de `fmtBRL` · hex solto no JSX · `<table>` montada à mão · ID por
contador de módulo · texto "Revendê" · componente acima de ~400 linhas.

---

## Módulo: Consignado

32 arquivos, 7.390 linhas. **Nenhuma tela migrada:** zero imports de
a pasta de componentes novos e de `lucide-react`, zero tokens novos, 159 hex da paleta
antiga em 14 arquivos. Nenhum ID por contador. Nenhum texto "Revendê" — as
ocorrências de `revendedor` são vocabulário do negócio e **não** devem ser
renomeadas.

| Rota / arquivo | Layout | Linhas | Prioridade | Esforço |
|---|---|---:|---|---|
| `/revendedores` · `page.tsx` | antigo | 89 | média | P |
| `/revendedores` · `RevendedoresTable.tsx` | antigo | 403 | **alta** | M |
| `/revendedores` · `RevendedorModal.tsx` | antigo | 359 | **alta** | M |
| `/revendedores/[id]` · `layout.tsx` | antigo | 50 | média | P |
| `/revendedores/[id]` · `RevendedorTabs.tsx` | antigo | 43 | média | P |
| `/revendedores/[id]` · `page.tsx` | antigo | 251 | **alta** | M |
| `/revendedores/[id]` · `CopiarLinkExtrato.tsx` | antigo | 96 | baixa | P |
| `/revendedores/[id]/cadastro` · `CadastroRevendedorForm.tsx` | antigo | 272 | **alta** | M |
| `/revendedores/[id]/historico` · `page.tsx` | antigo | 483 | **alta** | **G** |
| `/revendedores/[id]/precos` · `PrecosPorRevendedorView.tsx` | antigo | 217 | média | M |
| `/envios` · `page.tsx` | antigo | 84 | média | P |
| `/envios` · `EnviosTable.tsx` | antigo | 165 | **alta** | M |
| `/envios/novo` · `NovoEnvioStepper.tsx` | antigo | **790** | **alta** | **G** |
| `/envios/[id]` · `page.tsx` | antigo | 387 | **alta** | M |
| `/envios/[id]` · `EditarEnvioButton.tsx` | antigo | 124 | média | P |
| `/envios/[id]` · `TrocarRevendedorButton.tsx` | antigo | 89 | média | P |
| `/envios/[id]/devolucao` · `DevolucaoForm.tsx` | antigo | 169 | **alta** | M |
| `/conferencias` · `page.tsx` | antigo | 182 | média | M |
| `/conferencias` · `ConferenciasView.tsx` | antigo | **546** | **alta** | **G** |
| `/conferencias/revendedor/[id]` · `page.tsx` | neutro | 163 | média | M |
| `/conferencias/revendedor/[id]` · `ConferenciaRevendedorForm.tsx` | antigo | **873** | **alta** | **G** |
| `/acertos` · `page.tsx` | redirect p/ `/financeiro` | 5 | — | — |

`actions.ts` de cada pasta não tem layout; ver "ponto positivo" abaixo.

### Desvios por arquivo

**`/revendedores`**
- `page.tsx:29-66` — agrega `enviado`/`vendido`/`pendente` à mão, com a regra
  `modelo_acerto === "COMISSAO" ? valor_liquido : valor_a_receber` (`:60-64`).
- `RevendedoresTable.tsx` — 403 linhas · `fmtBRL` local `:37-39` · `giro()` `:41-44`
  (duplicado em `revendedores/[id]/page.tsx:92-93`) · `<table>` `:181` ·
  hex em 157, 180, 183, 233, 246.
- `RevendedorModal.tsx` — `parseFloat`+`replace` em 87, 88, 129, 140, 145 ·
  `fmtBRL` local `:47-49` · comissão recalculada `:85-90` (existe
  `calcularAcertoComissao`) · conversão %↔decimal à mão `:101-103` e `:145` ·
  hex em 257, 263, 264, 274, 275, 303, 326, 327.

**`/revendedores/[id]`**
- `layout.tsx:36` — `text-green-700`/`text-red-600` crus.
- `RevendedorTabs.tsx:21,33` — hex; é um `SegmentedControl` feito à mão.
- `page.tsx` — `fmtBRL` local `:11-13`, `fmtDate` local `:15-17` · KPIs calculados
  na page `:62-93`, repetindo a regra do acerto `:84-87` · `<table>` `:179` ·
  hex em 145, 167, 174, 178, 181, 214.

**`/revendedores/[id]/cadastro`**
- `CadastroRevendedorForm.tsx` — **duplicação quase literal do `RevendedorModal`**;
  unificar antes de repintar · `parseFloat`+`replace` em 73, 74, 96, 108, 112 ·
  `fmtBRL` local `:36-38` · comissão `:72-76` · hex em 168, 174, 175, 185, 186,
  214, 235, 236, 260.

**`/revendedores/[id]/historico`**
- `page.tsx` — 483 linhas, uma *page* server agregando e renderizando 4 tabelas ·
  `fmtBRL` local `:11-14` · importa `fmtData` de `@/lib/utils/data` `:5` enquanto
  `@/lib/format` exporta outra `fmtData` (**duas libs concorrentes**) ·
  cálculo de negócio `:88-150`: `pct()` `:17-20`, `itemRestante()` `:90-92`
  (reimplementa `qtdRestanteItem`), métricas `:101-114`, ranking `:121-134`,
  **aritmética de datas crua** `:137-149` (existe `diasEntre`) ·
  `<table>` em 190, 240, 276, 391 · 18 hex.

**`/revendedores/[id]/precos`**
- `PrecosPorRevendedorView.tsx` — `parseFloat`+`replace` `:54` · `fmtBRL` local
  `:23-26` · `<table>` `:101` · hex em 100, 103, 144.

**`/envios`**
- `page.tsx:38-50` — `totalRestante` inline; `qtdComRevendedor` e
  `totalComRevendedor` (`src/modules/envio/fechamento.ts:23,31`) **não são usados**.
- `EnviosTable.tsx` — `fmtDate` local `:23-25` · `<table>` `:100` · hex em 65, 74,
  75, 82, 95, 99, 102, 121; o bloco `:65-85` é outro segmented control artesanal.

**`/envios/novo`**
- `NovoEnvioStepper.tsx` — **790 linhas** · `parseFloat` cru em campo de dinheiro
  `:557` · `fmtCurrency` local `:56-58` (8 usos), `fmtDate` local `:60-62` ·
  totais do envio calculados no cliente `:184-196` · `<table>` `:448` com
  `min-w-[760px]` (**estoura no celular**) · 19 hex · stepper artesanal `:351-375`.

**`/envios/[id]`**
- `page.tsx` — `fmtDate` `:11-13` e `fmtCurrency` `:15-17` locais · valor de venda
  reconstruído dentro do JSX `:281-286` · quantidades calculadas na page `:83-108`
  sem usar `modules/envio/fechamento` · `<table>` `:169` com `<tfoot>` manual
  `:242-261` · 13 hex.
- `EditarEnvioButton.tsx:114` — hex. `TrocarRevendedorButton.tsx` — só troca de
  componentes.

**`/envios/[id]/devolucao`**
- `DevolucaoForm.tsx:37-43,48-55` — `clamp` reimplementado duas vezes (existe em
  `@/lib/format`) · hex em 92, 120, 124 · **tela de contagem física** com alvos de
  toque pequenos.

**`/conferencias`**
- `page.tsx:146` — `.toFixed(2)` em dinheiro · cálculo de negócio `:52-58`,
  `:102-139` (regra do acerto de novo, `:106-109`) e `:152-166` (cascata
  `valor_repassado ?? valor_a_receber ?? valor_liquido ?? 0`).
- `ConferenciasView.tsx` — **546 linhas** · três formatadores locais `:53-55`,
  `:57-60`, `:62-65` · `.toFixed(2)` em 74, 182 e **`:201`, que grava no banco** ·
  `parseFloat`+`replace` `:189` · cálculo pesado: `:69-100` subtotais, `:102-136`
  relatório com percentual de comissão recalculado no cliente `:123`, e
  **`:186-215` rateio do recebimento feito no cliente**, embora
  `ratearValorManual` exista e já seja usada em `actions.ts:199` ·
  `<table>` `:427` · 22 hex.

**`/conferencias/revendedor/[id]`**
- `page.tsx:55-62` — `valor = (valor_liquido ?? valor_a_receber) ?? 0`: **quinta
  variante** da mesma regra, e inconsistente com as outras.
- `ConferenciaRevendedorForm.tsx` — **873 linhas, o arquivo mais crítico**; é a
  tela de contagem usada em pé, na loja, no celular, e tem **1 breakpoint só**
  (`:548`) · `clamp` local `:75-77` · `parseFloat`+`replace` `:70-73` ·
  `fmtDate` `:62-64` e `fmtCurrency` `:66-68` locais · `.toFixed(2)` `:369`
  **gravando no banco** · regra de negócio dentro do `.tsx`: `qtdRestante`
  `:79-81`, `computeMergedItems` `:84-108`, **algoritmo FIFO de alocação**
  `:110+`, `resumoGlobal` `:254-317` com **a fórmula de comissão duplicada**
  `:299-303` — a mesma conta roda aqui e em `actions.ts:234`, e podem divergir ·
  `buildEnviosInput` `:328-377` · **42 hex**, recorde do módulo.

### Ponto positivo a preservar

`src/app/(app)/conferencias/actions.ts` (488 linhas) é o **único arquivo do módulo
que segue as convenções**: usa `arredondar`/`clamp` de `@/lib/format` e
`calcularAcertoComissao`/`calcularAcertoValorMinimo`/`ratearValorManual` de
`@/modules/acerto/calcular`. Serve de modelo — e mostra que os componentes
reimplementam o que ele já expõe.

### O que o layout novo vai exigir do consignado

1. **`DataTable` reutilizável**: são 11 `<table>` à mão, com `<tfoot>` de totais,
   ordenação e ações por linha. Sem o componente, a migração vira 11 reescritas.
2. **Telas de contagem desenhadas para o celular**: `ConferenciaRevendedorForm`
   (873 linhas, 1 breakpoint) e `DevolucaoForm` são usadas na loja. Precisam de
   stepper de quantidade com alvo grande, teclado numérico, total fixo no topo e
   nada de tabela de 760px.
3. **Consolidar o motor de acerto em `src/modules/`** antes de repintar: a fórmula
   de comissão vive em 3 lugares além do módulo correto; o rateio em 2; e
   `COMISSAO ? valor_liquido : valor_a_receber` aparece em 5 arquivos com 2
   variantes. Repintar sem consolidar propaga a divergência.
4. **Levar `@/lib/format` para dentro das telas**: 11 formatadores de moeda locais,
   5 de data, 5 `.toFixed(2)` em dinheiro (3 gravando no banco) e 15
   `parseFloat(...).replace(",", ".")`. Decidir também entre `@/lib/utils/data` e
   `@/lib/format`, que exportam a mesma `fmtData`.
5. **Um `SegmentedControl`/`Tabs` cobre 4 reimplementações**: `RevendedorTabs:21-33`,
   `EnviosTable:65-85`, `ConferenciasView:224-250`, `NovoEnvioStepper:351-375`.
6. **Quebrar os arquivos acima de 400 linhas antes de pintar** (873, 790, 546, 483,
   403). Começar por `ConferenciaRevendedorForm.tsx`.

---

## Módulo: Catálogo e vendas

27 arquivos. Nenhuma rota migrada; zero tokens novos, zero `marca-*` (aqui o antigo
é hex puro), 80+ hex. Nenhum arquivo importa `@/lib/format`.

| Rota / arquivo | Layout | Linhas | Prioridade | Esforço |
|---|---|---:|---|---|
| `/produtos` · `page.tsx` | antigo | 64 | baixa | P |
| `/produtos` · `ProdutosTable.tsx` | antigo | **576** | **alta** | **G** |
| `/produtos` · `ProdutoModal.tsx` | antigo | 246 | média | M |
| `/produtos` · `actions.ts` | server | 249 | média | M |
| `/produtos/[id]` · `ProdutoTabs.tsx` | antigo | 46 | baixa | P |
| `/produtos/[id]` · `ProdutoDadosGerais.tsx` | antigo | 299 | média | M |
| `/produtos/[id]/precos` · `FaixasRevendedorTab.tsx` | antigo | 196 | média | P |
| `/estoque` · `page.tsx` | antigo | 138 | baixa | P |
| `/estoque` · `EstoqueView.tsx` | antigo | **602** | **alta** | **G** |
| `/estoque` · `ProducaoModal.tsx` | antigo | 259 | média | M |
| `/venda-direta` · `VendaDiretaTable.tsx` | antigo | 194 | média | M |
| `/venda-direta` · `actions.ts` | server | 134 | **alta** | P |
| `/venda-direta/[id]` · `page.tsx` | antigo | 201 | média | M |
| `/venda-direta/nova` · `NovaVendaDiretaForm.tsx` | antigo | **594** | **alta** | **G** |
| `/venda-direta/nova` · `CustoCalculadoraInline.tsx` | antigo | 246 | **alta** | M |
| `/calculadora/config` · `ConfigCalculadoraView.tsx` | antigo | **632** | **alta** | **G** |

### Desvios por arquivo

- `produtos/page.tsx:29-38` — regra de preço varejo/atacado no Server Component,
  duplicada em `[id]/page.tsx:23-28` e em `@/lib/utils/preco`.
- `ProdutosTable.tsx` — 576 linhas · `parseMonetary` `:22-26` quebra em "1.234,56" ·
  `.toFixed` em 40 e 104 · moeda inline em 85 e 176 · `<table>` `:373` · 11 hex ·
  `<input>` cru em 68, 135, 147, 353.
- `ProdutoModal.tsx` — `parseFloat`+`replace` em 19, 105, 111, 114 · hex em 182, 206, 207.
- `produtos/actions.ts` — regra de preço espalhada em `:41-60`, `:85-104`, `:135-156`,
  `:176-182`. **Risco de dados:** `atualizarProduto` apaga todos os `modelo_preco`
  do modelo (`:83`) antes de reinserir, perdendo faixas não editadas.
- `ProdutoDadosGerais.tsx` — `fmt` local `:48-51` · data à mão `:193-202` ·
  `.toFixed` em percentual `:204` · `<table>` `:254` · 8 hex · IIFE de 105 linhas
  dentro do JSX `:188-293`.
- `EstoqueView.tsx` — 602 linhas · `fmtDate` local `:56-58` com `new Date` (o bug de
  fuso que `fmtData` evita) · `<table>` em 268 e 370 · saldo consignado recalculado
  `:191-194` em vez de usar `modules/estoque` · 13 hex · abas à mão `:225-250`.
- `ProducaoModal.tsx` — `hojeISO` local `:50` · `parseFloat`+`replace` `:124` · 3 hex.
- `VendaDiretaTable.tsx` — `fmtData`/`fmtCurrency` locais `:23-29` · `isNoPeriodo`
  `:47-55` faz aritmética de data crua e **não exclui datas futuras** · soma de
  dinheiro no JSX `:188` · `<table>` `:111` · 6 hex.
- **`venda-direta/actions.ts:81,88,95`** — `Number(x.toFixed(2))` **nos valores que
  vão para o banco**; o certo é `arredondar`. Regra da venda (subtotal, desconto,
  total) inline em `:62-95`.
- `NovaVendaDiretaForm.tsx` — 594 linhas · **o arquivo inteiro está sem indentação** ·
  `parseNum` local `:47-50` (não trata milhar) · `fmtCurrency` local `:43-45` ·
  `todayISO` local `:52-54` com `toISOString()`, que **erra a data depois das 21h**
  no fuso de Brasília · total calculado no componente `:95-100` com arredondamento
  diferente do de `actions.ts` — **a tela pode mostrar centavos a mais que o gravado** ·
  ~20 hex.
- `ConfigCalculadoraView.tsx` — 632 linhas · `parseFloat`+`replace` 8× · **fórmula de
  depreciação dentro do JSX** `:437-443`, repetida no servidor em
  `calculadora/actions.ts:101-104` · moeda à mão 5× · 3 `<table>` · conversão
  W↔kW ida e volta sem função única (`:197` e `actions.ts:106`).

### Os dois motores de custo (confirmado)

`CalculadoraView.tsx:312-373` (**A**) × `CustoCalculadoraInline.tsx:76-99` (**B**).
Energia e depreciação são **idênticas**. O resto diverge:

| Parcela | A — Calculadora | B — Venda direta | Efeito |
|---|---|---|---|
| Material: nº | um material do lote | lista somada | B mais flexível |
| Material: unidade | converte kg/litro → `/1000`; usuário digita **g/ml** | **sem conversão**; usuário digita **kg/l** | **divergência de 1000×** |
| Falhas: valor | usa a fração do banco direto (`falhas = pctFalhasPadrao`) | lê a mesma fração e **divide por 100 de novo** (`:90`) | **bug de 100×** |
| Custo extra | existe, somado ao lote | **não existe** | B subestima |
| Lote | placas iguais / placas diferentes | lote único | B não representa multi-placa |
| Divisor | peças **produzidas** | peças **vendidas no item** | muda o custo ao mudar a venda |
| Preço | markup × canais com taxa (`modules/preco/canais`) | markup bruto, 5 botões | B ignora taxa de canal |
| Arredondamento | `arredondar(x, 4)` | `Number(x.toFixed(2))` | B perde meio centavo |
| Persistência | snapshot em `calculo_custo` | nada | custo da venda sem rastro |

**Conferido por mim:** `salvarPctFalhas` grava `pctFalhas / 100`
(`calculadora/actions.ts:64`), ou seja o banco guarda **fração**; A faz
`const falhas = pctFalhasPadrao` (`:315`), B faz `parseFloat(pctFalhas) / 100`
(`:90`) sobre o mesmo valor. Com 5% configurado, **A aplica 0,05 e B aplica
0,0005**. É bug ativo, não teoria.

**Também conferido:** `venda-direta/nova/page.tsx:40` ordena `config_energia` por
`atualizado_em`, enquanto `calculadora/page.tsx:23` e `config/page.tsx:18` ordenam
por `updated_at`. As duas colunas **existem** na tabela, então não há erro — mas as
duas telas podem ler **linhas de configuração diferentes**.

---

## Módulo: Produção, pedidos e financeiro

~8.300 linhas. Nenhum arquivo é "novo". `producao/` e `hoje/` estão em **meio
caminho**: já usam tokens `marca-*`, `@/lib/format` e `@/modules/pedido/*`, mas
ainda importam `@/components/ui` e não têm ícones.

| Rota / arquivo | Layout | Linhas | Prioridade | Esforço |
|---|---|---:|---|---|
| `/` · `page.tsx` | redirect | 5 | **alta** | **P** |
| `/producao` · `page.tsx` | tokens `marca-*` | 66 | média | P |
| `/producao` · `Esteira.tsx` | tokens `marca-*` | 272 | média | M |
| `/producao` · `CardEsteira.tsx` | tokens `marca-*` | 253 | média | M |
| `/producao/lista` · `page.tsx` | tokens `marca-*` | 45 | média | P |
| `/producao/[id]` · `CardDetalhe.tsx` | tokens `marca-*` | **682** | **alta** | **G** |
| `/producao/[id]` · `Checklists.tsx` | tokens `marca-*` | 251 | baixa | M |
| `/pedidos` · `PedidoModal.tsx` | antigo (hex) | **814** | **alta** | **G** |
| `/pedidos` · `PedidosList.tsx` | antigo (hex) | **530** | **alta** | **G** |
| `/pedidos` · `PedidosDashboard.tsx` | antigo (hex) | 120 | média | P |
| `/pedidos` · `actions.ts` | server | 501 | **alta** | M |
| `/pedidos/[id]` · `PedidoDetalhe.tsx` | antigo (hex) | **623** | **alta** | **G** |
| `/hoje` · `page.tsx` | tokens `marca-*` | 286 | **alta** | M |
| `/dashboard` · `page.tsx` | antigo (hex) | **435** | **alta** | **G** |
| `/financeiro` · `FinanceiroView.tsx` | antigo (hex) | 362 | **alta** | **G** |
| `/financeiro` · `GeralTab.tsx` | antigo (hex) | 146 | **alta** | M |
| `/financeiro` · `PedidosTab.tsx` | antigo (hex) | 149 | **alta** | M |
| `/financeiro` · `FinanceiroTabNav.tsx` | antigo (hex) | 81 | média | P |
| `/financeiro` · `actions.ts` | server | 340 | **alta** | M |
| `/configuracoes` · `ConfiguracoesView.tsx` | antigo (hex) | **633** | média | **G** |

### O achado mais caro: cinco cópias do cálculo financeiro do pedido

`src/modules/pedido/financeiro.ts` **foi criado para matar essa duplicação** e o
cabeçalho dele diz isso. Hoje só `src/lib/queries/esteira.ts:226` o usa. As cópias:

1. `pedidos/actions.ts:376-400` (em `buscarPedidos`)
2. `pedidos/actions.ts:477+` (em `buscarDashboardPedidos`)
3. `financeiro/actions.ts:54-60` (`calcReceitaCusto`)
4. `pedidos/PedidoModal.tsx:230-249`
5. `pedidos/[id]/PedidoDetalhe.tsx:424-438`

Nenhuma aplica `arredondar`. **Consequência real:** o mesmo pedido pode mostrar
totais diferentes na esteira e no modal. Unificar é a correção de maior retorno da
varredura e **independe do layout**.

### Outros desvios

- **`src/app/page.tsx:4`** — `redirect('/dashboard')`, e `/dashboard` **não está no
  menu**: a raiz joga o usuário numa tela que ele não reencontra. Alvo: `/hoje`.
- `/pedidos` é só `redirect("/producao")`, mas a **pasta** `pedidos/` hospeda quatro
  componentes pesados que outras rotas consomem: `/producao/lista` importa
  `PedidosList` e `PedidosDashboard`, e `/pedidos/[id]` continua navegável, linkada
  de `producao/[id]/CardDetalhe.tsx:290`. **Não é legado descartável.**
- `PedidoModal.tsx` — 814 linhas · `parseFloat`+`replace` `:118` numa função local
  chamada, ironicamente, `parseNum` · moeda inline 10× · 16 hex.
- `PedidosDashboard.tsx:23-25` — **função local chamada `fmtBRL`**, com o mesmo nome
  da canônica mas sem tratar nulo: quem ler o código espera `"—"` e recebe `"R$ NaN"`.
  Mesmo caso em `GeralTab.tsx:3-5` e `PedidosTab.tsx:23-25`.
- `PedidoDetalhe.tsx` — `fmt` local `:100` · alias `const fmtDate = fmtData` `:104` ·
  soma repetida inline `:522` em vez da variável já calculada `:436` · `<table>` `:349` ·
  17 hex.
- `FinanceiroView.tsx` — `parseFloat`+`replace` `:53` · `.toFixed` em 46 e 66 ·
  **rateio do recebimento entre acertos dentro do componente** `:62-68`, arredondando
  cada parcela sem reconciliar com o total (centavo perdido em acerto com 3+ envios) ·
  `fmtDate` local `:20-23` com `new Date().toLocaleDateString` sobre coluna DATE —
  **bug de fuso ativo**, mesmo caso em `ConfiguracoesView.tsx:46-49` · 17 hex.
- `GeralTab.tsx:46` — recalcula `lucroTotal` embora a action já devolva `lucroPedidos`.
- `KpiCard` é byte a byte idêntico em `GeralTab.tsx:21-38` e `PedidosTab.tsx:38-54`.
- `dashboard/page.tsx` — `fmtCurrency` `:16` e `fmtDate` `:20` locais · agregação de
  negócio na página `:150-245`, incluindo a regra do acerto `:153-161` · número mágico
  `dias > 7` `:181-187` · `<table>` `:380` · 15 hex.
- `cardActions.ts:246-253` — paleta de etiquetas em hex no servidor, com `#185FA5`
  (azul **antigo**) incluso; se a marca mudar, as etiquetas já criadas ficam órfãs.
- **Três cópias do seletor de abas** (`FinanceiroTabNav.tsx:43`,
  `FinanceiroView.tsx:83`, `dashboard/page.tsx:278`) que o `SegmentedControl` resolve.

### Ponto positivo

`producao/Esteira.tsx:14,132` é **o único componente de tela da varredura inteira
que importa `somarFinanceiro` de `@/modules/pedido/financeiro`**. É o modelo a seguir.
`/hoje` tem a melhor separação de camadas: tudo vem de `@/lib/queries/hoje`, zero
regra de negócio no componente — só falta a pele.

---

## Base, componentes e navegação

### Adoção da identidade nova

| | |
|---|---|
| Arquivos que importam a pasta de componentes novos | **3** (todos da calculadora) |
| Arquivos que importam `@/components/ui` | **48** |
| Hex antigos em `src/` | **672 ocorrências** |
| Classes `marca-*` em `src/` | **116 ocorrências** |

Maior concentração de hex: `pedidos` (56), `conferencias/revendedor` (56),
**`components/ui` (54)**, `financeiro` (54), `venda-direta/nova` (48).

### `src/components/ui/` — o que tem par na identidade nova

| Componente | Hex? | Linhas | Par novo | Prioridade |
|---|---|---:|---|---|
| `Button.tsx` | sim (16, 18, 19, 71) | 87 | `Button` | **P0** |
| `Input.tsx` | sim (42, 70) | 84 | `Input` | **P0** |
| `Select.tsx` | sim (44) | 82 | `Select` | **P0** |
| `SearchableSelect.tsx` | sim (6×) | 253 | `Combobox` | P1 |
| `Badge.tsx` | sim (13) | 35 | **não existe** | P1 |
| `Toast.tsx` | sim (30) | 136 | **não existe** | P1 |
| `Modal.tsx` | sim (53, 79) | 86 | **não existe** | P1 |
| `BulkActionBar.tsx` | sim (4×) | 61 | montável com `Button` | P2 |
| `RowActionsMenu.tsx` | sim (4×) | 114 | **não existe** | P2 |
| `FotoUpload.tsx` | sim (99, 137) | 184 | **não existe** | P2 |
| `EditorMarkdown.tsx` | usa `marca-*` | 121 | **não existe** | P2 |
| `Markdown.tsx` | via `.markdown` no CSS | 47 | **não existe** | P3 |

**Armadilhas da troca 1-por-1** (ler antes de trocar imports):

- **`secondary` muda de significado.** No antigo é branco com borda e texto azul;
  na identidade nova isso é **`outline`**, e `secondary` é cinza (`bg-canvas`).
  Trocar o import sem remapear deixa botão cinza onde era contornado.
- **`size="lg"` não existe** na identidade nova — decidir entre criar ou rebaixar.
- **`tooltip` do `Input` não existe** no novo (que tem `suffix` e `hint`).
- **O asterisco de obrigatório some:** o `Input`/`Select` antigos desenham `*` a
  partir de `required`; os novos não.
- **`Combobox` exige `label`** e **não tem `dropUp`**, usada pelo `SearchableSelect`
  dentro de tabela. Portar antes de trocar.
- o `Button` e o `Card` novos **não são `"use client"`** — servem direto em
  Server Component; os antigos são todos client.

### `src/components/layout/`

| Arquivo | Hex | Linhas | Prioridade |
|---|---|---:|---|
| `AppShell.tsx` | `:18` `bg-[#F4F8FD]` — **o fundo de todas as telas** | 33 | **P0 (1 linha)** |
| `Topbar.tsx` | `:14`, `:15` | 19 | **P0** |
| `Sidebar.tsx` | 9 hex | 103 | **P0** |
| `BottomNav.tsx` | 6 hex | 171 | P1 |
| `nav-config.ts`, `PageHeader.tsx`, `page-header-context.tsx` | nenhum | — | — |

Fora de `layout/`: `src/app/not-found.tsx:13,15,29` e **`theme_color: "#0C447C"`**
em `src/app/layout.tsx:19` e `public/manifest.json:8` — a marca nova é `#1e56d6`.

**`src/app/error.tsx` e `loading.tsx` não existem** (só `not-found.tsx`): não há
boundary de erro nem estado de carregamento de rota em lugar nenhum.

### Qualidade da base: `src/lib` e `src/modules` estão limpos

O problema é que `src/app` **não os usa**. O cabeçalho de `src/lib/format.ts` diz que
veio substituir "as 24 definições de `fmtCurrency`, 13 de `fmtDate` e 5 de `clamp`" —
**a substituição nunca foi concluída**:

- **40 funções locais de formatação** em `src/app`; só 14 arquivos de tela importam
  `@/lib/format`.
- **~28 `parseFloat(...).replace(",", ".")`**, todas quebrando com separador de milhar.
- **14 `Number(x.toFixed(2))` em dinheiro**, três deles gravando no banco
  (`venda-direta/actions.ts:81,88,95`).
- **`src/lib/utils/data.ts:1`** é uma cópia reduzida de `fmtData` (sem a guarda de
  tamanho). Dois importadores. O arquivo inteiro deve sumir.
- **Um único ID por contador** no projeto: `CalculadoraView.tsx:141-143` — corrigido
  nesta execução.

### Navegação (`nav-config.ts`)

Grupos atuais: **TRABALHO** (Hoje, Produção) · **CATÁLOGO** (Produtos, Calculadora,
Estoque) · **CONSIGNADO** (Revendedores, Envios, Conferências) · **FINANCEIRO**
(Financeiro, Venda direta) · **CONFIG** (Configurações).
Barra inferior: Hoje, Produção, Produtos, Conferir, Financeiro.

**Nenhum href aponta para rota inexistente.** O problema é o inverso:

| Rota existente | No menu? | Observação |
|---|---|---|
| `/dashboard` | **não** | **É o destino do login, da raiz e do middleware.** O usuário cai numa tela que o menu não tem, e nenhum item acende. |
| `/pedidos/[id]` | **não** | Linkada de dentro do card da esteira; viva. |
| `/producao/lista` | não (sub-rota) | Alternativa em lista ao kanban. |
| `/acertos`, `/financeiro/fluxo` | não | Redirects de compatibilidade; o E2E espera que continuem redirecionando. |

A ordem de grupos da skill `design-sistema` (Hoje · Produção · Catálogo · Geradores ·
Insumos · Consignado · Financeiro · Configurações) **ainda não foi aplicada**, e
Geradores e Insumos não existem — logo não entram no menu.

### Renomeação para "imprimimos" — praticamente feita

Conferido arquivo a arquivo: `package.json` (`"name": "imprimimos"`),
`public/manifest.json`, `src/app/layout.tsx`, `Sidebar.tsx`, `login/page.tsx`,
`register/page.tsx`, `nav-config.ts` (`APP_NOME`) e `supabase/config.toml` **já estão
renomeados**. Busca por `revend[eê]` fora do termo de negócio em todo o repositório:

| arquivo:linha | é o nome do projeto? | ação |
|---|---|---|
| `tests/e2e/dashboard.spec.ts:10` | **sim** | corrigir |
| `CLAUDE.md:12` | sim, mas documenta a própria renomeação | manter |
| `supabase/migrations/001_initial_schema.sql:2` | sim, comentário | **não editar** — migration já aplicada em produção |
| `.claude/settings.local.json:21` | não, é caminho de pasta | — |
| `git remote` e pasta local | sim | fora do código: GitHub e disco |

**`revendedor`/`revenda` é vocabulário do negócio em ~75 arquivos e não se renomeia.**

Pendências de nome que a busca não acha:
1. **"Imprimimos" × "Imprimimos 3D":** a marca é *Imprimimos 3D*, o app mostra
   *Imprimimos* em 10 pontos, incluindo o extrato que o consignatário vê
   (`(public)/r/[token]/page.tsx:159`). Decidir o nome de exibição e aplicar de uma vez.
2. **`README.md` é o boilerplate cru do `create-next-app`** — sem nome, sem descrição,
   sem `npm run verify`.
3. **`theme_color` desalinhado** com a marca nova.

---

## Panorama e ordem sugerida

Três frentes independentes, atacáveis em paralelo:

**1. Correções de dinheiro (independem do layout, maior retorno)**
- Unificar as 5 cópias de `calcularFinanceiroPedido` no módulo que já existe.
- Corrigir o **bug de 100%** no `pct_falhas` da venda direta e a **divergência de
  unidade (1000×)** do material entre os dois motores de custo.
- `venda-direta/actions.ts:81,88,95` → `arredondar`.
- Mover o rateio de `FinanceiroView.tsx:62-68` para `@/modules/acerto/calcular`.
- Os dois `fmtDate` com `new Date().toLocaleDateString` sobre coluna DATE
  (`FinanceiroView.tsx:20`, `ConfiguracoesView.tsx:46`) são bug de fuso ativo.
- Consolidar a regra `COMISSAO ? valor_liquido : valor_a_receber`, hoje em 5 arquivos
  com 2 variantes.

**2. Migração de layout**, por visibilidade: a casca (`AppShell` 1 linha, `Topbar`,
`Sidebar`) → `/hoje` → `/producao` + `CardDetalhe` → `pedidos/*` (arrasta
`/producao/lista`) → consignado → `/financeiro` → `/configuracoes`. `/dashboard` por
último, ou nem acontece: se está fora do menu, decidir se deve existir antes de
investir 435 linhas nela.

**3. Quebra dos arquivos acima de 400 linhas:** `ConferenciaRevendedorForm` (873),
`PedidoModal` (814), `NovoEnvioStepper` (790), `CardDetalhe` (682),
`ConfiguracoesView` (633), `ConfigCalculadoraView` (632), `PedidoDetalhe` (623),
`EstoqueView` (602), `NovaVendaDiretaForm` (594), `ProdutosTable` (576),
`ConferenciasView` (546), `PedidosList` (530), `historico/page` (483),
`dashboard/page` (435), `RevendedoresTable` (403) — e `CalculadoraView` (949), que é
a referência e também precisa ser fatiada.

Em `PedidoModal` e `PedidoDetalhe`, fatiar fica muito mais fácil **depois** da frente
1: boa parte do volume é a conta duplicada e as 20 chamadas de `toLocaleString`.
