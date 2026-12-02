---
name: design-sistema
description: Regras de design e layout do SISTEMA INTERNO da Imprimimos 3D (apps/sistema): telas de gestão, produção, consignado, insumos, financeiro, geradores, portal do consignatário e documentos (romaneio, relatórios, etiquetas). Use sempre que criar, refatorar ou revisar qualquer tela, componente ou estilo do sistema, mesmo que o pedido não mencione design. NÃO use para o site de vendas (Vitrine): para ele, use a skill design-vitrine.
---

# Design do sistema – Imprimimos 3D

A Imprimimos 3D é um negócio de impressão 3D FDM: miniaturas, geek, decoração, letreiros e lembrancinhas personalizados, chaveiros, carimbos e cortadores de doce.

**Base visual:** estilo de sistema neutro e preciso, inspirado no shadcn/ui (superfícies brancas e cinza-claro, bordas finas, cantos bem arredondados, tipografia Geist), com **o azul da Imprimimos como única cor de marca**. Tudo é neutro; o azul indica ação, seleção e foco.

Esta skill vale para o sistema interno, o portal do consignatário e os documentos. O site de vendas tem **regras próprias** na skill `design-vitrine`; os dois compartilham apenas o azul da marca e o nome.

## Implementação de referência

A **tela da calculadora** (`src/app/(app)/calculadora/`) já foi refeita no layout novo e é a **implementação viva** deste design. Ao refatorar outras telas:
- reutilize os componentes e padrões dela (extraia para `src/components/ui/` o que ainda estiver local à calculadora);
- se a calculadora divergir desta skill em algum detalhe concreto, **siga a calculadora** e registre a divergência em `docs/design-decisoes.md` para revisão do usuário.

## Dois temas, um conjunto de nomes

O sistema tem **tema escuro (padrão)** e tema claro, trocados por
`data-tema="escuro|claro"` no `<html>` e guardados no `localStorage`. Um script
inline no `layout.tsx` aplica o tema salvo **antes da primeira pintura**; sem
ele, quem escolheu o claro veria a tela escura piscar.

**Nenhum componente sabe qual tema está no ar.** Todos leem os mesmos nomes de
token; o que muda é o valor. Se você se pegar escrevendo muitos `escuro:`,
falta um token — a variante existe para a exceção (hoje, um anel interno no
botão principal), não para a regra.

A impressão força o tema claro (`@media print`): romaneio, etiqueta e relatório
saem em papel branco.

## Tokens de cor

### Neutros (a maior parte da interface)

Os cinzas puros saíram: todo neutro tem uma gota do azul da marca dentro. É
pouco de perto e evidente numa tela cheia — foi o pedido do usuário ("o sistema
está muito branco, faltou o azul").

| Token | Escuro (padrão) | Claro | Uso |
|---|---|---|---|
| `--color-rail` | `#1b2541` | `#e9f0fd` | **barra lateral** — o maior bloco de cor da tela, e onde o azul aparece |
| `--color-canvas` | `#232b3c` | `#f3f6fc` | fundo da página, preenchimento de inputs, botões secundários |
| `--color-surface-alt` | `#2a3348` | `#eaeff9` | hover de botão de contorno, variante sutil de card |
| `--color-paper` | `#2e3850` | `#ffffff` | cards, popovers, modais, tabelas |
| `--color-ink` | `#f1f4fa` | `#0d1424` | texto principal, títulos, ícones |
| `--color-ink-soft` | `#dde4f0` | `#1b2436` | texto secundário forte, badge sólido neutro |
| `--color-mid-gray` | `#9fadc4` | `#5c6780` | texto auxiliar, placeholders, rótulos, ícones em repouso |
| `--color-hairline` | `#3f4a63` | `#dde4f1` | bordas, divisórias, contorno de cards e badges |

A ordem de profundidade é a mesma nos dois temas: **barra lateral → canvas →
card**, do mais fundo ao mais alto. No escuro os degraus são sutis (1,2:1) e
quem separa o card é o `--shadow-card`, que ali ganha um anel branco a 7%.

### Marca (azul Imprimimos)

**São dois azuis, e confundi-los é o erro mais caro do tema escuro.**
`primary` é **preenchimento** (sempre com texto branco por cima); `accent` é o
mesmo azul como **texto e ícone**. As duas exigências puxam para lados opostos:
branco sobre azul pede azul escuro; azul sobre o fundo pede azul claro.

| Token | Escuro | Claro | Uso |
|---|---|---|---|
| `--color-primary` | `#3569e8` | `#1E56D6` | fundo do botão principal, item ativo do menu, ponto de gráfico |
| `--color-accent` | `#8db2ff` | `#1a4fc4` | **texto e ícone** em azul: link, valor em destaque, ícone ativo |
| `--color-primary-hover` | `#4a7bf5` | `#1847B3` | hover e pressionado do botão principal |
| `--color-primary-soft` | `#2b3b63` | `#e3ecff` | fundo de linha selecionada, badge da marca, aba ativa |
| `--color-primary-ring` | `rgb(90 140 255 / .45)` | `rgb(30 86 214 / .35)` | anel de foco de inputs |

Contraste conferido (WCAG AA). Claro: branco sobre `primary` 6,25:1; `accent`
sobre branco 7,1:1; `accent` sobre canvas 6,6:1. Escuro: branco sobre `primary`
4,8:1; `accent` sobre canvas 6,7:1; `accent` sobre card 5,5:1; `accent` sobre
`primary-soft` 5,2:1.

No escuro o `primary` fica em 2,9:1 contra o canvas — abaixo dos 3:1 que o
limite de um controle exige. Por isso o botão principal leva
`escuro:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18)]`: um anel interno claro
que desenha a borda. **Não troque o azul por um mais claro para resolver isso**
— aí o texto branco é que cai abaixo de 4,5:1.

### Estados (uso restrito)

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--color-danger` | `#e7000b` | `#ff6b6b` | **preenchimento**: ponto, borda, fundo a 10% |
| `--color-danger-ink` | `#c70009` | `#ff8c8c` | o vermelho como **texto e ícone** |
| `--color-warning` | `#d97706` | `#fbbf24` | **preenchimento**: ponto, borda, fundo a 10% |
| `--color-warning-ink` | `#b45309` | `#fbbf24` | o âmbar como **texto e ícone** |
| `--color-success` | `#16a34a` | `#4ade80` | somente em pontos e badges de status (pago, quitado, concluído) |

**Vermelho e âmbar têm par, pelo mesmo motivo dos dois azuis:** um valor não
serve para preencher e para escrever. `--color-danger` em `text-xs` dá 4,21:1
sobre o cartão no escuro, e `--color-warning` dá 3,19:1 sobre o branco no claro
— os dois abaixo do mínimo. Com os pares: 5,22 / 6,12 no vermelho e 7,00 / 5,02
no âmbar. **Em `text-*` use sempre a versão `-ink`.**

**Verde não tem par de propósito:** verde não vira texto, é ponto. Boa notícia
se destaca por posição (um cartão no topo que some quando a fila zera), não por
cor.

Regras:
- O vermelho nunca decora. Verde e laranja aparecem só como **ponto ou badge pequeno**, sempre acompanhados de texto ("Pago", "Atrasado"); nunca como fundo de áreas grandes.
- Sem degradês, sem sombras coloridas, sem outras cores de destaque no sistema.
- Gráficos: série principal em azul, demais séries em tons de cinza (`#a3a3a3`, `#d4d4d4`); verde e vermelho só quando o dado for literalmente "positivo/negativo" (lucro x prejuízo).

## Tipografia

- **Geist** em toda a interface (o projeto já carrega `--font-geist-sans` via `next/font`). Geist Mono para códigos, SKUs e valores alinhados quando ajudar.
- Números em tabelas, preços e totais: `font-variant-numeric: tabular-nums`.

| Papel | Tamanho | Peso | Altura de linha | Espaçamento |
|---|---|---|---|---|
| legenda | 12px | 500 | 1.33 | 0 |
| corpo | 14px | 400 | 1.43 | 0 |
| corpo grande | 16px | 400 | 1.5 | 0 |
| subtítulo | 18px | 500 | 1.56 | 0 |
| título pequeno | 24px | 600 | 1.33 | -0.025em |
| título | 30px | 600 | 1.2 | -0.025em |
| título grande | 36px | 600 | 1.11 | -0.025em |
| display | 48px | 600 | 1.1 | -0.05em |

- Corpo nunca abaixo de 14px (exceto legendas de 12px).
- Rótulos em **frase normal** ("Valor a receber"), não em CAIXA ALTA espaçada.

## Forma, espaço e elevação

- **Unidade base:** 4px. Escala: 4, 8, 12, 16, 20, 24, 48. Densidade **compacta**.
- **Raio:**
  - botões, inputs, badges e chips: **18px** (formato pílula);
  - cards, painéis e modais: **24px**;
  - elementos aninhados dentro de cards (ex.: bloco de resumo, item de lista destacado): **10px**;
  - elementos pequenos (checkbox, tooltip): **6px**.
- **Card:** fundo `#ffffff`, borda `1px solid #e5e5e5`, padding 20px, sombra discreta:
  `0 0 0 1px rgb(23 23 23 / 0.05), 0 1px 3px rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)`.
  A borda fina é obrigatória; a sombra sozinha não define o card.
- **Botões sem sombra:** o contraste de cor basta.
- **Largura máxima de conteúdo:** 1280px nas telas de leitura; tabelas e kanban podem usar a largura toda.

## Componentes

- **Botão principal:** fundo `--color-primary`, texto branco, raio 18px, altura 36px (40px em telas de toque), padding horizontal 12–16px, Geist 14px peso 500. Hover `--color-primary-hover`. Um por área de ação.
- **Botão secundário:** fundo `#f5f5f5`, texto `#0a0a0a`, mesmo formato.
- **Botão de contorno:** fundo transparente, borda `1px solid #e5e5e5`, texto `#0a0a0a`. Preferido dentro de cards.
- **Botão destrutivo:** texto ou fundo `--color-danger`, sempre com confirmação.
- **Input:** fundo `#f5f5f5` em repouso, sem borda; no foco, fundo branco + borda `#e5e5e5` + anel `--color-primary-ring`. Raio 18px, padding 8px 10px, 14px. Rótulo acima, em 14px peso 500.
- **Badge:** pílula 18px, padding 2px 8px, 12px peso 500. Variantes: neutra suave (`#f5f5f5`), contorno (`#e5e5e5`), marca (`#EAF1FF` com texto `#1E56D6`), status (ponto colorido + texto).
- **Barra lateral:** fundo `#fafafa`, sem linha divisória. Item ativo com fundo `#EAF1FF`, texto e ícone `#1E56D6`. Itens em repouso com ícone `#737373`.
- **Busca global:** gatilho estilo campo (`#f5f5f5`, raio 18px, texto `#737373`) com o atalho **Ctrl K** à direita; abre uma paleta de comandos (buscar SKU, cliente, pedido, loja e executar ações como "Novo orçamento").
- **Bloco de número (indicador):** rótulo 13–14px `#737373`, valor 30–36px peso 600 `#0a0a0a`, comparação em 14px `#737373`. Pode ficar dentro de um card ou solto, conforme a tela.
- **Tabelas:** fundo branco dentro de card, cabeçalho em 12–13px peso 500 `#737373`, linhas separadas por `#e5e5e5`, hover de linha `#fafafa`, linha selecionada `#EAF1FF`. Números à direita com `tabular-nums`.
- **Breadcrumb:** só tipografia; separadores e níveis anteriores em `#737373`, nível atual em `#0a0a0a`.
- **Ícones:** Lucide, traço 1.5–2px, em `#0a0a0a` ou `#737373`; azul apenas em itens ativos.

Use **shadcn/ui** (Radix + Tailwind) como base dos componentes, ajustando os tokens acima. Kanban com dnd-kit; gráficos com os charts do shadcn (Recharts).

---

## Template Oficina (sistema interno)

**Objetivo:** fazer o trabalho do dia com o mínimo de cliques. Clareza vale mais que decoração.

**Estrutura:**
- **Barra lateral** clara (`#fafafa`) separada **por módulos**, nesta ordem:
  - **Hoje** (tela inicial)
  - **Produção:** Orçamentos, Pedidos (quadro), Calendário
  - **Catálogo:** Produtos (cadastro para a vitrine), Estoque de produtos, Calculadora
  - **Geradores:** Geradores, Ferramentas (SVG, QR code)
  - **Insumos:** Filamentos, Outros insumos, Compras
  - **Consignado:** Lojas, Conferências, Acertos
  - **Financeiro:** Painel, Lançamentos, Relatórios
  - **Configurações**
  Rotas que ainda não existem não aparecem no menu (sem itens "em breve").
- **Barra superior** com breadcrumb, busca global (Ctrl K) e ações rápidas: "Novo orçamento", "Venda rápida", "Calculadora".
- **Tela inicial "Hoje":** entregas do dia, pedidos em risco, impressoras ocupadas, visitas de consignado vencendo e alertas de estoque e margem.

**Hierarquia:**
- Prefira **tabelas** e **listas densas** para dados. Cards são para o kanban, indicadores e agrupamentos de formulário, não para tudo.
- Números importantes (lucro, valor do acerto, custo unitário) grandes e alinhados à direita nas tabelas.

**Celular:** cinco telas precisam ser ótimas no celular: contagem do consignado (foto do modelo + botões +/− grandes), mover card no kanban, venda rápida, registro de compra e ajuste rápido de filamento. Nelas, botões com 40–44px de altura.

**Controles interativos em vez de planilha:** quando o dado é manipulado com frequência (filamentos, contagem, quantidades), prefira cartões com ações diretas (botões +/−, "usar X g", "acabou", "recebido"), filtros em chips e indicadores no topo, em vez de tabela editável. Tabela continua sendo a escolha para listas longas só de consulta.

**Movimento:** o sistema deve parecer **fluido e moderno**, mas o movimento nunca atrasa o trabalho. Use Motion (motion.dev):
- **Transições de página e de painel** suaves (fade + leve deslizamento, 180–250 ms).
- **Listas e tabelas:** itens que entram, saem ou mudam de posição se movem com animação de layout (card mudando de coluna no kanban, linha removida).
- **Feedback de ação:** botão que confirma, toast que entra, contador da contagem do consignado que "pula" no +/−, valores da calculadora que transicionam ao mudar.
- **Números importantes** podem animar a contagem quando mudam.
- **Arrastar e soltar** com o card levemente erguido (sombra e escala) enquanto é arrastado.
- Nada de animação em loop, nem entrada automática de cada seção ao rolar. Curvas ease-out; nada acima de 300 ms em interações.
- Respeite `prefers-reduced-motion`: troque movimentos por mudanças instantâneas ou fades curtos.

**Documentos** (romaneio, relatório de acerto, etiquetas): cabeçalho com o nome Imprimimos 3D e uma faixa fina azul, corpo branco, tabelas com linhas `#e5e5e5`, total em destaque e espaço para aceite. Precisam ficar bons impressos em preto e branco.

---

## Tokens para o Tailwind v4 (`globals.css`)

Não há `tailwind.config`. A forma real, resumida — a fonte da verdade é
`src/app/globals.css`, que também traz o tema de impressão:

```css
@import "tailwindcss";

/* Para a exceção que só o escuro precisa. Use pouco. */
@custom-variant escuro (html[data-tema="escuro"] &);

/* @theme = tema CLARO. Define os nomes e o fallback. */
@theme {
  --font-sans: var(--font-geist), ui-sans-serif, system-ui, sans-serif;

  --color-canvas: #f3f6fc;      --color-surface-alt: #eaeff9;
  --color-paper: #ffffff;       --color-rail: #e9f0fd;
  --color-ink: #0d1424;         --color-ink-soft: #1b2436;
  --color-mid-gray: #5c6780;    --color-hairline: #dde4f1;

  --color-primary: #1e56d6;     --color-accent: #1a4fc4;
  --color-primary-hover: #1847b3;
  --color-primary-soft: #e3ecff;
  --color-primary-ring: rgb(30 86 214 / 0.35);

  --color-danger: #e7000b; --color-success: #16a34a; --color-warning: #d97706;
  --color-danger-ink: #c70009; --color-warning-ink: #b45309;

  --radius-sm: 6px; --radius-nested: 10px;
  --radius-control: 18px; --radius-card: 24px;
  --shadow-card: 0 0 0 1px rgb(23 23 23 / .05), 0 1px 3px rgb(0 0 0 / .1),
                 0 1px 2px -1px rgb(0 0 0 / .1);
}

/* O ESCURO é o padrão: redefine os mesmos nomes em `:root`. */
:root,
html[data-tema="escuro"] {
  color-scheme: dark;
  --color-canvas: #232b3c;      --color-surface-alt: #2a3348;
  --color-paper: #2e3850;       --color-rail: #1b2541;
  --color-ink: #f1f4fa;         --color-ink-soft: #dde4f0;
  --color-mid-gray: #9fadc4;    --color-hairline: #3f4a63;
  --color-primary: #3569e8;     --color-accent: #8db2ff;
  --color-primary-hover: #4a7bf5;
  --color-primary-soft: #2b3b63;
  --color-primary-ring: rgb(90 140 255 / 0.45);
  --color-danger: #ff6b6b; --color-success: #4ade80; --color-warning: #fbbf24;
  --color-danger-ink: #ff8c8c; --color-warning-ink: #fbbf24;
  --shadow-card: 0 0 0 1px rgb(255 255 255 / .07), 0 2px 6px rgb(0 0 0 / .3),
                 0 1px 2px rgb(0 0 0 / .2);
}

/* O claro volta quando o usuário escolhe. */
html[data-tema="claro"] { color-scheme: light; /* os valores do @theme */ }

body {
  background: var(--color-canvas);
  color: var(--color-ink);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.43;
}
```

**Por que `:root` e não só `[data-tema="escuro"]`:** o bloco do escuro vem
depois do `@theme`, que também escreve em `:root`. Empatando a especificidade,
o último vence — então o escuro é o padrão mesmo antes de qualquer atributo, e
o servidor não precisa adivinhar nada. O claro ganha por ser mais específico
(`html[data-tema="claro"]`).

Ao adotar o shadcn/ui, mapeie as variáveis dele (`--primary`, `--background`, `--card`, `--border`, `--ring`, `--destructive`, `--radius`) para estes tokens, em vez de manter duas paletas.

## Escrita na interface

- Português do Brasil, tom simples e direto, verbos no imperativo nos botões.
- O botão diz o que acontece, e a confirmação repete o verbo: "Salvar produto" → "Produto salvo"; "Registrar acerto" → "Acerto registrado".
- Use os nomes do negócio: mesa, carretel, conferência, acerto, romaneio, consignatário, sinal.
- Estado vazio convida a agir: "Nenhum produto nesta loja ainda. Registre o primeiro envio."
- Erro explica o que houve e como resolver: "Este rolo já está marcado como acabado. Cadastre um rolo novo para registrar peso."

## Evite

- Cores além do azul (e dos estados restritos); degradês; sombras coloridas.
- Raios fora da escala (6, 10, 18, 24); cantos retos em controles.
- Card sem a borda fina.
- Rótulos em CAIXA ALTA espaçada; destacar uma palavra do título com outra cor; numeração decorativa (01/02/03).
- Tudo em cards iguais; seta "→" em todos os links.
- Vermelho fora de erro ou ação destrutiva.

## Qualidade mínima (sempre)

Responsivo até 360px, foco de teclado visível (anel azul), contraste WCAG AA, `prefers-reduced-motion` respeitado, rótulos em todos os campos.

## Processo de trabalho

1. **Planeje antes de codar:** objetivo da tela, hierarquia de informação e wireframe em ASCII. Revise contra esta skill.
2. **Construa** com os tokens e componentes daqui.
3. **Critique com imagens:** screenshots em desktop e celular (Playwright ou o comando `shot` do Impeccable), compare com esta skill e ajuste.
4. **Registre decisões** novas em `docs/design-decisoes.md`.
