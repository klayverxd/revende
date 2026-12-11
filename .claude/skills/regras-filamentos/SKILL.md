---
name: regras-filamentos
description: Regras do controle de filamentos da Imprimimos 3D (rolos numerados, tipos, grupos de cor, marcas, gramas, limites de alerta, compras a caminho, rolos acabados, consumo por mês, importação da planilha base). Use sempre que mexer no módulo de Insumos > Filamentos, em compras de filamento ou na baixa de filamento pela produção.
---

# Controle de filamentos

**Implementado** em 2026-11-29, a partir da planilha
(`docs/referencias/filamentos-planilha-base.xlsx`) e do documento de especificação
do usuário. Onde esta skill e o código divergirem num detalhe, siga o código e
registre a divergência.

| Onde | O quê |
|---|---|
| `supabase/migrations/026_filamentos.sql` | estrutura + semente (3 tipos, 21 grupos, 40 tons, 15 marcas, limites) |
| `supabase/consultas/importar_filamentos.sql` | os dados da planilha — roda **uma vez** |
| `scripts/importar-filamentos.mjs` | gera o SQL acima lendo o .xlsx; sem dependência |
| `src/modules/filamento/estoque.ts` | domínio puro: situação, ordem, indicadores, consumo |
| `src/lib/queries/filamentos.ts` | leitura |
| `src/app/(app)/insumos/filamentos/` | as cinco telas |
| `tests/unit/filamento-estoque.test.ts` | 36 testes das regras |
| `tests/integration/filamentos.test.ts` | a importação inteira num Postgres real |

**A decisão que mudou a modelagem: um registro por rolo, do começo ao fim.** Na
planilha o rolo era copiado de aba em aba (Compras → Estoque → Acabados), três
linhas para a mesma coisa física, e por isso quatro registros ficaram sem data e
não dá para saber quanto um rolo durou. Aqui o rolo é uma linha com `status`
(ATIVO ou ACABADO) e as datas de cada passo; o Nº fica com ele a vida inteira.

**Novidades em relação à planilha:** `filamento_pesagem` (cada ajuste de peso vira
uma linha, que é o que mostra o ritmo de consumo e o que permite desfazer uma baixa),
`data_entrada` (de onde sai a duração média), `peso_carretel_g` por marca (pesar o
rolo inteiro e descontar) e data obrigatória na baixa.

**Cadastrar rolo avisa se há compra igual a caminho.** Mesmo tipo, tom e marca numa
compra pendente faz a tela oferecer "marcar a compra como recebida" — senão o mesmo
rolo entra duas vezes e a compra fica eternamente a caminho. É aviso, não trava: o
rolo pode ter vindo de fora da compra.

## Conceitos

- **Rolo:** cada carretel físico, com **Nº** sequencial (etiquetado no rolo, usado para
  conferir), **tipo**, **grupo de cor**, **cor/tom** (texto livre, ex.: "Vermelho bordô",
  "Laranja outlet"), **marca** e **gramas aproximadas**.
- **Tipos:** PLA, Silk, PETG (lista extensível; TPU no futuro).
- **Grupos de cor, nesta ordem:** Amarelo, Dourado, Bronze, Laranja, Vermelho, Rosa, Roxo,
  Azul, Verde, Multicolor, Pele, Bege, Marrom, Madeira, Branco, Transparente, Prata, Cinza,
  Granito, Preto, Não informado. Cada grupo tem uma cor de amostra para a interface.
- **Amostra de cor: até três cores, e o tom manda.** Grupo e tom têm `cor_hex`,
  `cor_hex2` e `cor_hex3`; com mais de uma, a bolinha vira degradê
  (`fundoDaCor()` em `modules/filamento/estoque.ts`). O tom sem cor própria herda a
  do grupo, que é o caso da maioria. Sem isto, dual color, troca de cor e arco-íris
  apareciam todos como a mesma bolinha rosa do grupo Multicolor — e na prateleira
  são rolos bem diferentes.
- **Natureza da cor (migration 039)** — `filamento_tom.natureza`, regras em
  `modules/filamento/natureza.ts`. **Nunca use "troca de cor" como nome**: a palavra
  queria dizer duas coisas opostas.
  - **Lisa:** uma cor, dá para comprar de novo. Uma segunda cor anotada só desenha
    efeito na bolinha (galáxia, translúcido).
  - **Outlet:** sobra que o fabricante vende quando troca a cor da máquina. O rolo é
    de **uma** cor, mas ela **não volta**. Fica **fora da conta de compra por cor**
    (bloco próprio "Cores que não voltam", que nunca pede compra) e **fora do site**.
    Compra de outlet entra **sem cor** (`filamento_compra.outlet`, `tom_id` nulo) e a
    cor é dita no recebimento — por padrão uma cor nova ("Laranja outlet 2").
  - **Bicolor:** duas ou três cores lado a lado no fio (três = "Tricolor"). Exige a
    segunda cor; a bolinha é de faixas com corte seco.
  - **Degradê:** a cor muda ao longo do rolo. Exige a segunda cor; transição suave.
  - Lisa não leva selo; as outras levam o selo no cartão do rolo e na lista de cores
    dos formulários. Quem pega o rolo para um pedido precisa saber.
- **Marcas:** lista editável (hoje: 3D Brothers, BambuLab, Cliever, Creality, Elegoo, eSUN,
  F3D, GTMax 3D, Masterprint, Multfila, Onyon 3D, PrintPulse, Sol 3D, Sunlu, Volt).
- **Situação do rolo**, pelos limites configuráveis (padrão da planilha):
  - **Acabando:** até **200 g** (vermelho)
  - **Médio:** até **500 g** (amarelo)
  - **OK:** acima de 500 g (verde)
- **Ordenação padrão:** tipo (PLA, Silk, PETG) → grupo de cor na ordem acima → tom do mais
  claro ao mais escuro.

## Compras a caminho

Uma compra tem: data, tipo, grupo de cor, cor/tom, marca, número de rolos, gramas por
rolo, total, loja, previsão de chegada, status (**Comprado → Enviado → Recebido**) e,
opcionalmente, valor pago (com frete) para o custo por kg da calculadora.
Enquanto não recebida, aparece como **"a caminho"** nos indicadores e não gera alerta de
reposição repetido. **"Marcar como recebido"** cria os rolos automaticamente, com os
próximos Nº disponíveis.

## Rolos acabados (histórico)

Quando um rolo acaba: registrar a **data** (obrigatória) e uma observação; o rolo vai a
**0 g**, sai do estoque ativo e aparece no histórico. Daí vem o **consumo por mês**
(rolos acabados por mês, total e por tipo) e a **duração média** (da entrada até acabar).
Rolos antigos sem data ficam como "data não registrada".

**Não existe "último peso registrado".** A planilha guardava o número que o estoque
mostrava na hora da baixa, e a primeira versão da tela o chamava de "sobrava". Está
errado nos dois sentidos: acabou é 0 g, e aquele número não era sobra — era o erro da
estimativa. Chamar de sobra fazia a tela dizer que se joga filamento fora.

Desfazer uma baixa devolve o peso a partir do **histórico de pesagens** (a última
leitura acima de zero), e não de uma coluna guardada para isso.

## Indicadores

- **Resumo por tipo:** nº de rolos, total em gramas, rolos acabando / médios / OK,
  rolos e gramas a caminho, rolos que já acabaram.
- **Por marca:** rolos, total em gramas, rolos por tipo, contagem por situação e alerta:
  verde = nenhum rolo acabando, amarelo = alguns acabando, vermelho = todos acabando;
  rolos e gramas a caminho; rolos acabados.
- **Consumo por mês** (gráfico) e previsão simples de reposição dos tipos/cores mais usados.

## Interface (interativa, não planilha)

- **Topo:** chips de resumo clicáveis (Acabando, Médio, OK, A caminho) que funcionam como filtro.
- **Filtro de cor é a cor, não o nome:** fileira de amostras clicáveis, **várias ao
  mesmo tempo** (entre cores vale OU) e mostrando **só as que existem na seleção
  atual** — escolher Silk reduz a fileira às cores que há em Silk. Cor já escolhida
  que ficou sem rolo continua visível, senão não haveria como desmarcar.
- **Demais filtros:** tipo, marca e situação; busca por Nº, cor ou marca.
- **Grade de cartões de rolo**, agrupada por tipo e grupo de cor: amostra de cor grande,
  Nº em destaque, cor/tom, marca, barra de gramas colorida pela situação.
- **Ações diretas no cartão: três, e só três** — `−100 g` (o ajuste do dia a dia, e o
  único botão cheio), o **próprio peso é o botão** de definir o valor exato, com o
  lápis colado no número, e `Acabou`, leve, porque acontece uma vez por rolo.
  Corrigir, duplicar e excluir ficam no menu `⋮` do canto. A primeira versão tinha
  seis botões em fila: o cartão não cabia quatro por linha e as ações raras
  disputavam espaço com a única que se usa toda hora.
- **Novo rolo** e **nova compra** em painéis laterais curtos, com marca e grupo de cor em
  seletores e os valores mais comuns pré-preenchidos (1000 g por rolo).
- **Compras:** lista de cartões com status e o botão "Marcar como recebido".
- Telas funcionam bem no celular (ajuste rápido de gramas ao lado da impressora).

## Integração com a produção e a calculadora

- Opcional: ao concluir uma mesa, escolher o rolo usado e dar **baixa estimada** das gramas
  do fatiamento. Os ajustes manuais continuam sendo a referência final.
- Custo por kg para a calculadora: custo médio das compras com valor pago do mesmo
  tipo/marca; sem valor registrado, usa o preço configurado do material.

## Dados

Tabelas sugeridas (com RLS por workspace): `filamento_tipo`, `filamento_grupo_cor`
(com ordem e cor de amostra), `filamento_marca`, `filamento_rolo` (Nº único por workspace,
gramas, status ativo/acabado, data_acabou, ultimo_peso), `filamento_compra`,
`filamento_config` (limites de acabando e médio).

**Importação inicial — já escrita, ainda não aplicada.**
`node scripts/importar-filamentos.mjs > supabase/consultas/importar_filamentos.sql`
regenera o SQL a partir da planilha; o arquivo versionado traz 109 rolos, 6 compras
e 4 acabados. Ele é protegido (não faz nada se já houver rolo) e é ensaiado inteiro
em `tests/integration/filamentos.test.ts`, contra as mesmas migrations — porque em
produção ele roda uma vez só e um nome de tom fora da lista o quebraria no meio.

Em produção: **primeiro a 026, depois a importação**, as duas à mão, e só quando o
usuário pedir.
