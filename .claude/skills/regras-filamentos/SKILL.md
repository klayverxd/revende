---
name: regras-filamentos
description: Regras do controle de filamentos da Imprimimos 3D (rolos numerados, tipos, grupos de cor, marcas, gramas, limites de alerta, compras a caminho, rolos acabados, consumo por mês, importação da planilha base). Use sempre que mexer no módulo de Insumos > Filamentos, em compras de filamento ou na baixa de filamento pela produção.
---

# Controle de filamentos

Baseado na planilha que o usuário usa hoje: `docs/referencias/filamentos-planilha-base.xlsx`
(abas Resumo, Marcas, Compras, Acabados, Estoque completo, PLA, Silk, PETG, Listas).
O sistema substitui a planilha com uma interface **interativa**, não com uma tabela editável.

## Conceitos

- **Rolo:** cada carretel físico, com **Nº** sequencial (etiquetado no rolo, usado para
  conferir), **tipo**, **grupo de cor**, **cor/tom** (texto livre, ex.: "Vermelho bordô",
  "Laranja, troca de cor"), **marca** e **gramas aproximadas**.
- **Tipos:** PLA, Silk, PETG (lista extensível; TPU no futuro).
- **Grupos de cor, nesta ordem:** Amarelo, Dourado, Bronze, Laranja, Vermelho, Rosa, Roxo,
  Azul, Verde, Multicolor, Pele, Bege, Marrom, Madeira, Branco, Transparente, Prata, Cinza,
  Granito, Preto, Não informado. Cada grupo tem uma cor de amostra para a interface.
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

Quando um rolo acaba: registrar a **data**, o **último peso registrado** e uma observação;
o rolo sai do estoque ativo e vai para o histórico. Daí vem o **consumo por mês**
(rolos acabados por mês, total e por tipo). Rolos antigos sem data ficam como
"data não registrada".

## Indicadores

- **Resumo por tipo:** nº de rolos, total em gramas, rolos acabando / médios / OK,
  rolos e gramas a caminho, rolos que já acabaram.
- **Por marca:** rolos, total em gramas, rolos por tipo, contagem por situação e alerta:
  verde = nenhum rolo acabando, amarelo = alguns acabando, vermelho = todos acabando;
  rolos e gramas a caminho; rolos acabados.
- **Consumo por mês** (gráfico) e previsão simples de reposição dos tipos/cores mais usados.

## Interface (interativa, não planilha)

- **Topo:** chips de resumo clicáveis (Acabando, Médio, OK, A caminho) que funcionam como filtro.
- **Filtros em chips:** tipo, grupo de cor, marca, situação; busca por Nº ou cor.
- **Grade de cartões de rolo**, agrupada por tipo e grupo de cor: amostra de cor grande,
  Nº em destaque, cor/tom, marca, barra de gramas colorida pela situação.
- **Ações diretas no cartão:** −50 g, −100 g, "definir peso" (campo ou controle deslizante),
  "acabou" (pede só a data, padrão hoje), "duplicar rolo" (para cadastrar rolos iguais).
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

**Importação inicial:** script único que lê a planilha base (aba "Estoque completo" para os
rolos, preservando o Nº; "Compras"; "Acabados"; "Marcas"; "Listas") e gera os dados
iniciais. Rodar primeiro no banco de testes; em produção, só quando o usuário pedir.
