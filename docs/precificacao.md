# Como precificar — o manual da casa

Este documento explica **por que** a calculadora faz as contas do jeito que faz.
A implementação está em `src/modules/custo/` (`calcular.ts` e `preco.ts`); as
decisões de produto, na skill `regras-calculadora`. Aqui está o raciocínio, com
números.

O exemplo que atravessa o texto é um **chaveiro personalizado**: 11 peças numa
placa, 4h33 de impressora, 70 g de PLA.

---

## 1. Markup não é margem — e é aqui que a maioria perde dinheiro

São duas formas de olhar o mesmo lucro, e elas dão números diferentes.

- **Markup** é quanto você soma **sobre o custo**. "300% de lucro" é
  `preço = custo × 4`.
- **Margem** é quanto do **preço** sobra. Com 300% de markup, a margem é 75%.

| Custo | Markup | Preço | Lucro | Margem |
|---|---|---|---|---|
| R$ 1,73 | 50% | R$ 2,60 | R$ 0,87 | 33% |
| R$ 1,73 | 100% | R$ 3,46 | R$ 1,73 | 50% |
| R$ 1,73 | 300% | R$ 6,92 | R$ 5,19 | 75% |

O erro clássico: querer "30% de margem" e aplicar 30% de markup. Custo R$100
com markup de 30% dá preço R$130, e a margem é `30 ÷ 130 = 23%` — não 30%.
Para ter 30% de **margem** de verdade, o preço é `custo ÷ (1 − 0,30) = custo ×
1,43`, ou seja, markup de 43%.

**A calculadora sempre pede markup** e mostra a margem ao lado, como
referência. Pedir margem como entrada seria mais "natural" e seria pior:
margem de 100% é impossível, e margem de 90% é markup de 900% — a escala
engana.

---

## 2. A escada do custo: o que entra antes da margem

Esta é a parte que mais muda o preço final, e é onde o chaveiro ensina.

```
impressão ........ R$ 0,86   (filamento + energia + depreciação + falhas)
argola ........... R$ 0,35
embalagem ........ R$ 0,40
adesivo .......... R$ 0,12
                  ────────
custo da peça      R$ 1,73
```

A impressão é **metade** do custo. Se você precificar só pelo que sai da
impressora, com 300% de markup o preço sai `0,86 × 4 = R$ 3,44`. Daí você
ainda paga R$ 0,87 de componentes, e o que sobra é:

```
3,44 − 1,73 = R$ 1,71 por peça
markup real = 1,71 ÷ 1,73 = 99%
```

**Você pensa que está com 300% e está com 99%.** Não há desconto, não há erro
de digitação, não há cliente difícil — o dinheiro sumiu na hora de montar a
conta. É por isso que a calculadora tem o card **Componentes da peça**.

### Antes da margem × repasse

Nem todo custo entra no mesmo lugar:

| | Onde entra | Efeito no preço |
|---|---|---|
| **Componente da peça** | antes da margem | o markup multiplica: R$ 0,35 de argola sobem R$ 1,40 no preço a 300% |
| **Custo extra do lote** | repasse, depois da margem | sobe exatamente o que custou, e o lucro não muda |

A regra para decidir: **se você precisa comprar, guardar e montar, é custo da
peça.** Comprar argola, achar a argola na gaveta, abrir o alicate e prender uma
por uma é trabalho, e é a margem que paga trabalho. Se você só adianta um
dinheiro e cobra de volta — frete, uma arte encomendada para aquele pedido
específico —, é repasse.

Repassar um componente é o mesmo erro do item anterior, em outro disfarce: a
argola sobe R$ 0,35 no preço e você trabalha de graça para instalá-la.

### Por que o custo é somado no lote e dividido no fim

Todo custo é somado no lote inteiro e dividido pelas peças só no final. Dividir
antes e somar depois acumula erro de arredondamento e faz as parcelas não
fecharem com o total na tela. A **modelagem** é o único trabalho que é do lote
e não da peça: modelar uma vez serve para o lote inteiro — quem imprime 10 paga
dez vezes mais por peça do que quem imprime 100.

---

## 3. Preço mínimo: o freio que você instala antes de precisar

O piso é `custo × (1 + markup mínimo)`. Com 80%:

```
1,73 × 1,80 = R$ 3,11
```

Abaixo disso não se vende — nem em promoção, nem para amigo, nem para fechar o
mês. A tabela marca com um triângulo toda linha que fura o piso.

Ele existe porque **promoção e negociação são onde a margem escorre sem ninguém
ver**. A conta que prova:

> Um desconto de 30% sobre um markup de 40% deixa a peça saindo **abaixo do
> custo**. `custo × 1,40 × 0,70 = custo × 0,98`.

Ninguém decide vender no prejuízo. A pessoa decide "dar 30%", e o prejuízo vem
junto sem avisar. O piso é o aviso.

Como escolher o seu: o markup mínimo é **o ponto em que vale mais a pena não
vender**. Abaixo dele você ocupa a impressora, gasta filamento e some com o
tempo de acabamento para ganhar menos do que ganharia deixando a máquina
parada e fazendo outra coisa. Para peça pequena esse número costuma ser alto
(80%–100%), porque o tempo de atendimento é o mesmo de uma peça cara.

---

## 4. Atacado: é outro markup, não um desconto

Dar "20% de desconto" para quem leva 50 peças é raciocinar pelo lado errado.
Atacado é **outro markup**, e a conta é a mesma de sempre:

```
varejo   1,73 × 4,00 = R$ 6,92   lucro R$ 5,19 por peça
atacado  1,73 × 2,75 = R$ 4,76   lucro R$ 3,03 por peça
```

Por peça você ganha menos. Por venda, muito mais:

```
50 peças no atacado = R$ 151,50 de lucro, numa conversa só
50 peças no varejo  = R$ 259,50 de lucro, em 50 conversas
```

O que o atacado compra é **tempo de venda** — o custo que nenhuma planilha
mostra. Cinquenta atendimentos no WhatsApp, cinquenta embalagens separadas,
cinquenta envios. O desconto do atacado é o preço justo desse tempo que você
não vai gastar.

As faixas ficam em *Configurações → Preço* (`config_faixa_atacado`): a partir
de quantas peças, qual markup. A calculadora pega **a faixa de maior "a partir
de" que ainda couber**, e quem compra 3 peças não é atacado — sem faixa
aplicável, vale o markup de varejo.

---

## 5. Canal: somar a comissão ao preço está errado

Este é o erro que mais aparece em planilha de artesão.

A Shopee cobra **20% + R$ 4** até R$ 79,99. Você quer receber os mesmos
R$ 6,92 de líquido que receberia na venda direta. O instinto é somar 20%:

```
6,92 × 1,20 + 4 = R$ 12,30
```

Testando esse preço: a comissão é `12,30 × 20% + 4 = R$ 6,46`, e sobra
**R$ 5,84**. Faltou R$ 1,08 por peça — porque a comissão incide sobre o preço
final, não sobre o seu líquido.

A conta certa é inversa:

```
preço = (líquido + taxa fixa) ÷ (1 − comissão)
preço = (6,92 + 4) ÷ 0,80 = R$ 13,65
```

Conferindo: `13,65 × 20% + 4 = R$ 6,73` de taxa, sobra exatamente R$ 6,92. ✓

Por isso a tabela de preços mostra **o mesmo "Você ganha" em todos os canais** e
preços diferentes em cada um: o líquido é o que você decidiu, e o preço é
consequência da taxa de cada praça.

### Faixas por preço

Marketplace muda a taxa conforme o valor do anúncio — a Shopee cobra 20% + R$ 4
até R$ 79,99 e 14% + R$ 20 acima disso. A faixa depende do **próprio preço que
está sendo calculado**, então o sistema testa faixa por faixa e fica com a
primeira cujo resultado cai dentro dela. Sem isso, um preço calculado pela faixa
barata pode cair na faixa cara, e o líquido sai menor do que o pedido.

### Consignado

Consignado é um canal com comissão (30%, por exemplo) e nenhuma taxa fixa. Mas
a conversa real acontece ao contrário: a lojista diz *"aqui eu vendo a R$ 8"* e
a pergunta é se vale. Nesse sentido:

```
recebido = 8,00 − 30% = R$ 5,60
lucro    = 5,60 − 1,73 = R$ 3,87
markup real = 3,87 ÷ 1,73 = 224%
```

Vale. Se a peça custasse R$ 4,50, o recebido de R$ 5,60 daria markup de 24% —
abaixo do piso, e a resposta seria não.

---

## 6. O número que decide a fila: lucro por hora de impressora

Dois produtos com o mesmo lucro por peça rendem muito diferente quando um leva
40 minutos e o outro leva seis horas. A impressora é o recurso escasso, e é por
hora dela que a comparação faz sentido.

```
11 peças × R$ 5,19 de lucro = R$ 57,09
4h33 de impressora          = 4,55 h
                              ───────
                              R$ 12,55 por hora de impressora
```

Esse número responde perguntas que o preço sozinho não responde: qual produto
colocar na máquina quando há fila, se vale aceitar a encomenda grande que ocupa
a impressora dois dias, se aquele item de R$ 80 realmente paga mais do que
quarenta chaveiros.

---

## 7. Por onde começar a definir os seus números

1. **Preço mínimo primeiro.** É a decisão mais fácil e a que mais protege: o
   ponto em que você prefere não vender. Comece em 80% e suba se perceber que
   venda nesse nível te deixa irritado.
2. **Varejo depois.** 300% é o padrão da casa e é um bom lugar para peça
   pequena e personalizada, onde o atendimento pesa mais que o material.
3. **Atacado por último**, e só quando alguém pedir. Faixa de 50 peças a 175%
   é um começo razoável; ajuste quando souber quanto tempo uma venda grande
   realmente economiza.
4. **Revise o custo quando o filamento mudar de preço**, não quando o preço de
   venda parecer baixo. Preço que sobe sem custo que subiu é negociação, não
   precificação — e é uma decisão diferente.

---

## 8. Onde cada coisa mora no código

| Conceito | Arquivo |
|---|---|
| Custo do lote e da peça | `src/modules/custo/calcular.ts` |
| Preço por markup, margem de referência | `calcular.ts` → `precoPorPeca` |
| Piso, atacado, canais, consignado | `src/modules/custo/preco.ts` |
| Componentes da peça (argola, embalagem…) | `src/modules/calculadora/componentes.ts` |
| Orçamento pronto para o WhatsApp | `src/modules/custo/orcamento.ts` |
| Canais e markups configurados | `src/lib/queries/calculadora.ts` |

Nenhum desses arquivos conhece Supabase, React ou Next — recebem números e
devolvem números. É o que permite testar a conta contra casos de referência de
verdade, e o que impede a mesma fórmula de reaparecer numa terceira tela com um
resultado diferente.
