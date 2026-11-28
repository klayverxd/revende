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

Hoje existem dois motores divergentes (`src/app/(app)/calculadora/CalculadoraView.tsx`
e `src/app/(app)/venda-direta/nova/CustoCalculadoraInline.tsx`). Ambos devem passar a
usar o módulo.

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

## Bug conhecido: placas duplicadas

`newPlacaId()` usa um contador em variável de módulo (`_placaIdSeq`) que reinicia ao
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
falhas       = [DECIDIR] percentual sobre material  (hoje)
               ou sobre material + energia + depreciação (proposta)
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
  A margem real sobre o preço aparece só como referência.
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

## Entradas e conveniências

- Calculadora **pré-configurada** (impressora, material, energia, falhas, mão de obra);
  o uso normal é alterar peso, tempo e unidades.
- **Importação opcional** de `.3mf` fatiado (listar placas com miniatura, tempo e
  gramas por filamento; o usuário escolhe a placa) e de `.gcode` (cabeçalho). Leitura
  no navegador, sem enviar o arquivo ao servidor.
- Ler números com `parseNum`/`parseTempo`; arredondar com `arredondar(v, 2)` apenas
  na apresentação e no snapshot, nunca no meio do cálculo.
- O snapshot salvo em `calculo_custo` guarda entradas e resultados para reproduzir
  o cálculo depois.

## Segurança

Valores de custo e preço recebidos do cliente em Server Actions **são recalculados no
servidor** com o mesmo motor antes de gravar.
