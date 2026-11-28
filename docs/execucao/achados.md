# Achados da migração de layout

Defeitos que apareceram ao reescrever as telas. A Fase 3 é só apresentação,
então **nada aqui foi consertado** a não ser o que está marcado como corrigido —
e o que foi corrigido é parsing e formatação, não regra de negócio.

Ordenado por risco.

---

## 1. Server Actions sem validação — o de maior risco

O `CLAUDE.md` diz: *"Server Action é **endpoint HTTP**: valide com `validar()` na
primeira linha e recalcule no servidor qualquer valor de dinheiro vindo do
cliente."* Medindo as 91 actions exportadas em `src/app`:

| Arquivo | Actions | Com `validar()` |
|---|---:|---:|
| `calculadora/actions.ts` | 9 | **0** |
| `revendedores/actions.ts` | 9 | **0** |
| `produtos/actions.ts` | 8 | **0** |
| `produtos/[id]/precos/actions.ts` | 8 | **0** |
| `configuracoes/actions.ts` | 7 | **0** |
| `estoque/actions.ts` | 4 | **0** |
| `financeiro/actions.ts` | 4 | **0** |
| `envios/novo/draftActions.ts` | 4 | **0** |
| `venda-direta/actions.ts` | 2 | **0** |
| `(auth)/register/actions.ts` | 1 | **0** |
| `conferencias/actions.ts` | 5 | 1 |
| `envios/actions.ts` | 5 | 1 |
| `pedidos/actions.ts` | 9 | 1 |
| `producao/actions.ts` | 5 | 5 |
| `producao/cardActions.ts` | 11 | 20 |

Só a esteira e o card — as telas mais novas — seguem a regra.

Exemplo conferido linha a linha: `salvarEquipamento` recebe `potencia_kw` e grava
`potencia_kw * 1000` sem nenhuma checagem. A tela chama essa action com
`parseFloat(campo)`, que devolve `NaN` para campo vazio.

## 2. Cinco cópias do cálculo financeiro do pedido

`src/modules/pedido/financeiro.ts` **foi criado para acabar com essa duplicação**,
e o cabeçalho dele diz isso. Hoje só `src/lib/queries/esteira.ts:226` o usa.

As cópias: `pedidos/actions.ts` (duas, em `buscarPedidos` e
`buscarDashboardPedidos`), `financeiro/actions.ts`, `PedidoModal.tsx` e
`PedidoDetalhe.tsx`. **Nenhuma aplica `arredondar`** — o mesmo pedido pode mostrar
totais diferentes na esteira e no modal.

## 3. Os dois motores de custo divergem

`CalculadoraView` × `CustoCalculadoraInline` (venda direta). Energia e depreciação
são idênticas. O resto:

- **Falhas, erro de 100×:** a configuração grava `pct_falhas / 100`, ou seja, o
  banco guarda **fração**. A calculadora usa direto; a venda direta **divide por
  100 de novo**. Com 5% configurado, uma aplica 0,05 e a outra 0,0005.
- **Material, erro de 1000×:** a calculadora converte kg→gramas e o usuário digita
  gramas; a venda direta não converte e o usuário digita kg.
- A venda direta **não tem custo extra**, não representa multi-placa, usa a
  quantidade *vendida* como divisor (em vez da *produzida*), ignora taxa de canal
  e arredonda com `toFixed`.

## 4. Dinheiro arredondado com `toFixed` ao gravar

`venda-direta/actions.ts:81,88,95` usa `Number(x.toFixed(2))` nos valores que vão
para o banco. `arredondar` de `@/lib/format` existe exatamente para o centavo que
o `toFixed` perde — o comentário na função documenta o caso `1.005`.

Mesmo padrão em `ConferenciasView` (um deles gravando) e em
`ConferenciaRevendedorForm:369`.

## 5. Rateio do recebimento perde centavo

`FinanceiroView.confirmarRecebimento` e `ConferenciasView` dividem o valor recebido
entre os acertos arredondando **cada parcela** e nunca reconciliam a soma com o
total. Em acerto com 3 ou mais envios, o gravado pode não fechar com o digitado.
`ratearValorManual` já existe em `@/modules/acerto/calcular` e trata a sobra.

Agravante: o rateio divide `valor_calculado` por `total_pendente`, que são somas de
origens diferentes; se divergirem, as proporções não fecham em 1.

## 6. Campo que não aparece mas é usado

No financeiro, o campo "Valor recebido" só é renderizado quando
`modelo_acerto === "VALOR_MINIMO"`, mas `confirmarRecebimento` **sempre** usa o
valor desse campo. No modelo de comissão o usuário confirma um número que não vê
nem consegue editar.

## 7. Regra de negócio dentro de componente React

Além das cópias do item 2:

- fórmula de comissão em `ConferenciaRevendedorForm`, `RevendedorModal` e
  `CadastroRevendedorForm` — três cópias do que `calcularAcertoComissao` faz;
- algoritmo **FIFO de alocação** (`distribuirQuantidades`) dentro do `.tsx`;
- `COMISSAO ? valor_liquido : valor_a_receber` em 5 arquivos, com 2 variantes
  diferentes — uma delas usa `??` em vez de olhar o `modelo_acerto`.

`RevendedorModal` e `CadastroRevendedorForm` são, além disso, o **mesmo formulário
duplicado**: schema, defaults, pré-visualização e submit quase idênticos.

## 8. Contas que comparam bases diferentes

- `revendedores/[id]` e `RevendedoresTable`: "Total enviado" soma todos os envios,
  mas "Total vendido" só soma `CONFERIDO`/`ENCERRADO` — o "Giro" compara bases
  diferentes.
- `PedidosDashboard`: "Total de pedidos" soma só os 5 canais mais usados
  (`slice(0, 5)`). Com 4 canais dá no mesmo; erra quando entrar o quinto.
- `GeralTab:46` recalcula `lucroTotal` embora a action já devolva `lucroPedidos`.

## 9. Entrada que grava errado ou apaga

- `ConfigCalculadoraView`, os três modais: continuam com
  `parseFloat(x.replace(",", "."))` e, com campo vazio, mandam **`NaN`** para
  actions que não validam (item 1). Não troquei por `parseNum` porque ali `NaN`
  viraria `0` e passaria a **gravar zero em vez de falhar** — é decisão sua.
- `ProdutosTable`: texto sem dígito na célula de preço **apaga** o valor.
- `PedidoModal:128`: `parseInt` em quantidade, placas e tempo — "1,5" vira `1`.
- `EstoqueView.confirmarBaixa`: `Number(qtd)` com vírgula vira `NaN`.

## 10. Interface

- **Status faltando:** a lista e o modal de pedido só oferecem 9 dos 12 status.
  Faltam `IDEIA`, `ORCAMENTO` e `MIDIA`, que a esteira usa — pedido nesses estados
  não é filtrável nem contável, e não dá para escolhê-los no modal.
- **Rótulo divergente da fonte única:** o modal diz "Em acabamento" onde
  `STATUS_LABEL` diz "Processo manual".
- **Coluna sem dados:** a tabela do passo 2 do envio novo tinha 8 cabeçalhos para
  7 células, com "Custo" sem nenhuma linha correspondente. O cabeçalho sobrando
  foi removido — **se o custo por linha deveria aparecer, é funcionalidade
  faltando.**
- **Alerta sem teto:** a visão geral busca envios ABERTO sem `limit`.
- **Caminho quebrado:** Configurações > Equipe manda o convidado criar conta em
  `/register`, mas `/login` não linka para lá.
- No card da esteira: título não pode ser apagado; Escape restaura o valor errado;
  o spinner de "Repetir pedido" responde a qualquer campo da barra lateral.
- `uid()` na venda direta usa `Date.now()+random`; a convenção é
  `crypto.randomUUID()`.
- `STATUS_COR` em `src/modules/pedido/status.ts` ficou **órfão** com a paleta
  antiga: nenhuma tela usa mais.
- `src/lib/utils/data.ts` é uma cópia reduzida de `fmtData`. Duas telas ainda o
  importam.

---

## O que foi corrigido nesta fase

Parsing e formatação — nada de regra de negócio.

| Correção | Onde |
|---|---|
| **"1.234,56" era lido como 1.234** (quem digitasse R$ 1.234,56 salvava R$ 1,23) | modal de pedido, tabela e modal de produto, registro de produção, faixas por revendedor, venda direta nova, energia da configuração, conferência |
| **Data em coluna DATE voltava um dia** (`new Date()` interpreta como UTC) | financeiro, visão geral, configurações, conferências, últimos envios, relatório copiado para a loja |
| **Data de hoje vinha um dia à frente depois das 21h** (`toISOString()` é UTC) | data da venda, data da produção, conferência, envio novo |
| **Cabeçalho desalinhado**: 6 cabeçalhos para 7 células | lista de venda direta |
| `Invalid Date` e `R$ NaN` visíveis ao usuário | conferência, venda direta, configuração da calculadora |
| Acentos faltando em texto de interface | estoque, venda direta |
