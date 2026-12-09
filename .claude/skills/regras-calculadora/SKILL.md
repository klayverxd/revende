---
name: regras-calculadora
description: Regras de negócio do cálculo de custo e preço da Imprimimos 3D (motor único de custo, placas iguais e individuais, materiais, energia, depreciação, falhas, mão de obra, insumos, embalagem, markup, canais, atacado, consignado, arredondamento). Use sempre que mexer na calculadora, em src/modules/custo, em preços, margens, orçamentos, venda direta ou qualquer tela que mostre custo ou lucro.
---

# Regras da calculadora e do motor de custo

## Princípio

**Existe um único motor de custo:** `src/modules/custo/`. Calculadora, venda direta,
pedido, orçamento e produto usam o mesmo código. Nenhuma tela calcula custo por conta
própria. O módulo é puro (sem Supabase, React ou Next), recebe números e devolve
números, e é coberto por testes.

**Feito em 2026-11-29.** O motor existe em `src/modules/custo/`, com 34 testes, e as
duas telas o usam. O que ele resolveu, cada um era uma divergência real entre elas:

| Era | Virou |
|---|---|
| A calculadora pedia gramas e convertia; a venda direta pedia na unidade do material e **não convertia** | `normalizarQuantidade()`, uma convenção só: digita-se sempre em grama ou mililitro |
| A venda direta arredondava o preço sugerido com `.toFixed(2)` no meio da conta | só na apresentação |
| O snapshot do modo "placas iguais" gravava as parcelas de UMA placa e o total do LOTE | tudo do lote, nos dois modos |
| Custo extra entrava antes da margem: R$10 num lote de 10 viravam R$40 de preço | escolha explícita, `repassado` (padrão) ou `margem` |
| Falhas só sobre o material | sobre material + energia + depreciação (ver abaixo) |

## Processo obrigatório para a refatoração

1. **Testes de caracterização primeiro:** escreva testes com os casos de referência
   abaixo contra o comportamento atual, antes de mover código.
2. **Crie o motor** em `src/modules/custo/` e faça os mesmos testes passarem.
3. **Toda diferença de resultado precisa de explicação** (bug antigo ou regra nova
   aprovada pelo usuário). Nunca por acidente.
4. Só então troque as telas para usar o motor.

### Caso de referência (print da calculadora atual)

Entrada: Kobra X, PLA, placas iguais, 1 placa, 4h33min, 70 g, 11 unidades por placa.
Saída esperada: energia R$0,91 · matéria-prima R$7,35 · depreciação R$0,84 ·
falhas R$0,37 · total da placa R$9,47 · **R$0,86 por unidade**.

Valores de configuração implícitos (confirmar na tela de configurações antes de fixar
no teste): R$1,00/kWh, potência 200 W, PLA R$105/kg, depreciação ≈ R$0,185/h,
falhas 5% sobre o material.

### Base das falhas — decidido em 2026-11-29

Incide sobre **material + energia + depreciação**. Uma impressão que falha perde o
filamento, mas perde também as horas de máquina e a energia já gastas: o percentual
é a chance de perder o que está em risco, e o que está em risco é a produção inteira
da placa.

No caso de referência isso leva as falhas de R$0,37 para R$0,46 e a placa de R$9,47
para R$9,56 — cerca de 1%, e quanto mais longa a impressão, maior a diferença. Fica
em `BASE_FALHAS`, no `src/modules/custo/index.ts`: mudar isso move todo preço do
catálogo, então tem de ser num lugar só.

### Custo extra — resolvido em 2026-11-29

O campo tem dois sentidos, e agora quem escolhe é o usuário:

- **Repassado** (padrão): entra depois da margem. R$10 de custo extra sobem R$10 no
  preço do lote, e o lucro não muda. É despesa daquele lote — frete, compra avulsa.
- **Entra na margem**: entra antes, como qualquer custo. É insumo que faz parte da
  peça (argola, ímã, LED), que dá trabalho de comprar, guardar e montar.

~~Quando os insumos virarem campo próprio (requisitos 5.2), eles nascem em `margem`.~~
**Revogado pelo usuário em 2026-12-07** — ver abaixo.

### Componentes da peça — repassados pelo custo (2026-12-07)

Os componentes ("Componentes da peça" na calculadora: argola, ímã, embalagem, tag)
entram no **custo** da peça, mas **não no lucro**: vão para o preço pelo que custam,
como o custo extra repassado. O markup multiplica só o custo de impressão.

```
base_markup = custo_unitario − componentes − extra_repassado
preco       = base_markup × (1 + markup) + componentes + extra_repassado
lucro       = base_markup × markup
```

Antes, uma argola de R$0,35 a 300% subia R$1,40 no preço e R$1,05 de "lucro" que não
saiu da impressora. A parte repassada vem de `custoRepassado()` em
`src/modules/custo/calcular.ts`, e piso, `markupDoPreco`, `lucroNoConsignado` e
`precosDeCatalogo` usam a mesma base — se um deles multiplicar o custo inteiro, a
tabela marca a linha do markup mínimo como "abaixo do mínimo".

## ~~Bug: placas duplicadas~~ — corrigido

`newPlacaId()` usava um contador em variável de módulo (`_placaIdSeq`) que reinicia ao
recarregar a página. As placas restauradas do localStorage já têm `pl_1`, `pl_2`...;
a próxima placa criada recebe um ID repetido, e `updatePlaca(id)` passa a alterar duas
placas ao mesmo tempo (e o React recebe `key` duplicada).
**Correção:** `crypto.randomUUID()`. Inclua um teste que reproduza: restaurar placas
salvas, adicionar uma nova e editar, garantindo que só uma muda.

## Fórmulas (alvo)

Por **mesa/placa**:

```
energia      = potencia_kW × horas × tarifa_kWh
depreciacao  = depreciacao_por_hora × horas          (inclui manutenção por hora)
material     = Σ (gramas_do_material / 1000 × preco_por_kg_do_material)   ← cada material com o seu preço
falhas       = percentual sobre material + energia + depreciação
custo_placa  = material + energia + depreciacao + falhas
```

Por **unidade**:

```
custo_impressao_unit = Σ custo_placa ÷ unidades_totais
mao_de_obra_unit     = Σ (minutos_da_etapa / 60 × valor_hora_do_tipo)
insumos_unit         = Σ (qtd_por_unidade × custo_unitario_do_insumo)   (argola, corrente, ímã, switch...)
embalagem_unit       = embalagem padrão do canal
modelagem_unit       = (horas_modelagem × valor_hora_modelagem) ÷ unidades   (personalizados)
custo_unitario       = soma de tudo acima
```

- **Placas iguais:** uma placa × número de placas; unidades = unidades por placa × placas.
- **Placas individuais:** cada placa com tempo, gramas **e materiais próprios**; soma tudo.
- **Purga** entra nas gramas da placa (o fatiador já soma; importar o total da placa).
- **"Custo extra"** (campo único de hoje) deve ser substituído por insumos e embalagem
  com significado claro. Até lá, documentar: valor total do lote, somado uma vez.
- Configuração de mesa pertence a um **tipo de impressora** (o mesmo produto custa
  diferente numa máquina de 4 bicos).

## Preço

- **Convenção:** "lucro %" = **markup sobre o custo**. 300% → preço = custo × 4.
  A margem sobre o preço nunca é entrada, mas tem coluna própria na tabela.
- **Margem ideal: 65% no atacado e 75% no varejo** (usuário, 2026-12-10, revendo
  os 70% a 80% do mesmo dia). A faixa ideal é o que fica entre as duas: de 186% a
  300% de markup numa peça sem componentes. Fonte: `MARGEM_IDEAL` e
  `faixaDaMargem` em `@/modules/custo/preco`. A faixa é conferida linha a linha,
  porque o componente repassado pelo custo baixa a margem de um mesmo markup.
- **Padrões:** varejo 300% (faixa 250–400%), atacado 175% (faixa 150–200%),
  ajustáveis por categoria e produto.
- **Preço mínimo (piso):** custo + markup mínimo configurável; destaque visual e
  alerta quando promoção ou negociação ficarem abaixo dele.
- **Canais:** comissão %, taxa fixa por item e **faixas por preço** (a tabela da Shopee
  já existe no código; mover para configuração editável). Mostrar o preço necessário
  em cada canal para obter o mesmo lucro.
- **Uma única tabela** de markup com os canais em colunas (direto, Shopee, ML,
  consignado), em vez de três tabelas repetidas.
- **Atacado:** faixas de quantidade por produto, calculadas sobre a configuração de
  mesa cheia, com piso de negociação.
- **Consignado (modo preço → lucro):** informar o preço de prateleira (ex.: R$8) e a
  comissão; mostrar recebido, custo real (com argola/corrente/switch), lucro por unidade
  e markup real.
- **Kit mínimo para marketplace** com taxa fixa por item.
- **Arredondamento por canal:** consignado e feiras redondo; site, Instagram e
  marketplaces quebrado (,90).
- **Lucro por hora de impressora:** lucro ÷ horas de máquina, por produto.
- **Impostos:** percentual sobre o faturamento por regime, quando formalizados.

## Orçamento por WhatsApp

`src/modules/custo/orcamento.ts` monta o texto de um orçamento a partir do
MESMO resultado que alimenta a tabela da tela, e a calculadora só copia o que
sai dali. A razão de existir é não digitar preço de novo: a conversa "quanto
fica essa peça?" acabava com alguém relendo a tabela e redigitando os números
no WhatsApp, que é onde um 2 vira 3 sem ninguém descobrir.

- **Um canal só**, escolhido no modal (padrão: o de `slug = "direto"`, nunca
  "o primeiro da lista", que quebra ao reordenar o cadastro). A tabela mostra
  todos porque ali o assunto é comparar; numa mensagem de celular, cinco
  colunas não se lê.
- **Leva custo e ganho por peça.** É mensagem entre os dois donos, para
  decidir até onde dá para baixar numa negociação — não é o texto do cliente.
- **Preço arredondado em centavos ANTES de multiplicar pelo lote.** Quem lê
  multiplica o preço mostrado de cabeça: com a fração cheia o total saía
  quatro centavos acima, e a conta de cabeça é a certa, porque não se cobra
  fração de centavo por peça. A coluna de lote da tabela segue a mesma regra,
  e há teste prendendo as duas.
- **Só `*negrito*`** — o WhatsApp não tem markdown além disso, e `#` ou `|`
  numa mensagem aparecem literais. Nada de espaço para alinhar coluna: a
  fonte é proporcional. Nada de caractere invisível, que vira quadradinho.
- O `wa.me` vai **sem número**: abre o WhatsApp e deixa escolher a conversa.

## Entradas e conveniências

- Calculadora **pré-configurada** (impressora, material, energia, falhas, mão de obra);
  o uso normal é alterar peso, tempo e unidades.
- **Importação de `.3mf`/`.gcode`: fora de escopo** (decisão do usuário,
  2026-12-02). Não implemente, não sugira. O fatiador já mostra tempo e peso na
  tela; digitar dois números custa menos que achar o arquivo e escolher a placa,
  e manter um parser por slicer custaria para sempre.
- Ler números com `parseNum`/`parseTempo`; arredondar com `arredondar(v, 2)` apenas
  na apresentação e no snapshot, nunca no meio do cálculo.
- O snapshot salvo em `calculo_custo` guarda entradas e resultados para reproduzir
  o cálculo depois.

## Segurança

Valores de custo e preço recebidos do cliente em Server Actions **são recalculados no
servidor** com o mesmo motor antes de gravar.
