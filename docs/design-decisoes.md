# Decisões de design

Registro das decisões visuais tomadas, para manter consistência entre sessões.
As regras completas estão em `.claude/skills/design-sistema/SKILL.md` (sistema) e `.claude/skills/design-vitrine/SKILL.md` (Vitrine).

| Data | Decisão | Motivo |
|---|---|---|
| 2026-11 | Base visual do sistema no estilo neutro do shadcn/ui (canvas `#f5f5f5`, cards brancos com borda `#e5e5e5`, raios 18/24px, Geist). | Referência escolhida pelo usuário: limpa, moderna, adequada a telas de dados. |
| 2026-11 | Azul `#1E56D6` como única cor de marca no sistema (botão principal, item ativo, foco, seleção). | Identidade azul e branco da Imprimimos 3D; contraste 6,25:1 com texto branco. |
| 2026-11 | Verde e laranja só em pontos/badges de status, sempre com texto; vermelho só em erro e ação destrutiva. | O sistema precisa de status (pago, pendente, atrasado) sem perder a base neutra. |
| 2026-11 | Barra lateral clara (`#fafafa`) com item ativo em azul suave, no lugar da barra azul-escura. | Alinhado à referência; mais leve e moderno. |
| 2026-11 | Rótulos em frase normal, sem CAIXA ALTA espaçada. | Evitar padrão genérico; mais legível. |
| 2026-11 | Sistema fluido com animações curtas (Motion), sempre com `prefers-reduced-motion`. | Pedido do usuário: sistema moderno e fluido sem atrasar o trabalho. |
| 2026-11 | ~~Site de vendas no mesmo app, com Bricolage Grotesque e amarelo.~~ Substituída pela decisão abaixo. | — |
| 2026-11 | Regras de design separadas: `design-sistema` e `design-vitrine`. A Vitrine terá template e layout próprios, com microinterações. | Sistema precisa de clareza; vitrine precisa encantar e vender. |
| 2026-11 | Vitrine em exploração: amostras de neo-brutalismo divertido, retropop e formas orgânicas antes de construir o site completo. Precisa ser coringa para todas as datas, com seções e capas divisórias (estilo Shopee). | Escolher a direção vendo amostras reais. |
| 2026-11 | A tela da calculadora é a implementação de referência do layout novo do sistema. | Já implementada e aprovada pelo usuário. |
| 2026-11 | Repositório em monorepo (npm workspaces): `apps/sistema`, `apps/vitrine`, `packages/tokens`. | Vitrine com deploy e template próprios, compartilhando banco e tokens. |
| 2026-11 | Filamentos com interface interativa (cartões, chips, ações diretas) em vez de tabela, baseada na planilha atual. | Manipulação frequente e rápida, inclusive no celular. |
| 2026-11 | Ferramenta de revisão visual: skill Impeccable (`/impeccable critique`, `audit`, `polish`, `animate`). | Diagnóstico e refinamento tela a tela. |
| 2026-11 | **Prioridade máxima da Vitrine: layout mobile.** Tudo é desenhado, construído e avaliado primeiro em 390px; desktop é adaptação. | A maioria dos clientes chega pelo Instagram e WhatsApp, no celular. |
| 2026-11-28 | **Direção da Vitrine escolhida: a junção de Minimalista divertido + Formas orgânicas + Playful 3D**, com a tese "a linha vira objeto" (fio → forma → volume). As oito amostras ficam em `/amostras` como registro. | Escolha do usuário entre as oito. As três juntas dizem a mesma coisa que uma peça impressa: uma linha, em curva, acumulando em objeto. |
| 2026-11-28 | Tipografia da Vitrine: **Fraunces** (variável, eixos SOFT/WONK) nos títulos e **Hanken Grotesk** no corpo. Listagem de produto usa a grotesca, não a serifa. | A serifa traz a mão do casal e veste data religiosa; numa grade de 26 cartões ela cansa e atrapalha a varredura. |
| 2026-11-28 | **A Vitrine não usa `motion`.** Microinterações em CSS (`transform`/`opacity`). | Medido nas amostras: a única que usou a biblioteca ficou 50 kB mais pesada que as outras sete, sem ganho visível. |
| 2026-11-28 | **Tema escuro vira o padrão do sistema** (ardósia azulada, `canvas #232b3c`), com o claro disponível no botão da barra superior e guardado no navegador. A impressão força o claro. | Pedido do usuário: "o sistema está muito branco, faltou a cor principal azul; um tema mais dark, mas sem tom muito escuro — um meio termo". |
| 2026-11-28 | **A barra lateral ganhou token próprio (`--color-rail`)**, azul-marinho no escuro e azul claro no tema claro; o item ativo virou azul preenchido com texto branco. | É o maior bloco de cor da tela: é dela que depende a presença do azul, e era o que faltava. |
| 2026-11-28 | **Dois tokens de azul: `--color-primary` (preenchimento) e `--color-accent` (texto e ícone).** Os 51 usos de `text-primary` viraram `text-accent`. | As exigências de contraste puxam para lados opostos: branco sobre azul pede azul escuro, azul sobre o fundo pede azul claro. No tema claro dava para disfarçar; no escuro é a diferença entre legível e ilegível. |
| 2026-11-28 | **A paleta antiga (`marca-50`…`marca-900`) saiu do `globals.css`**, com os últimos três componentes migrados para tokens. | Dois conjuntos de tokens convivendo é o jeito mais rápido de uma tela voltar a destoar — e nenhum deles sobreviveria ao tema escuro. |
| 2026-11-28 | **Disponibilidade com três estados** (pronta entrega, em produção, sob encomenda) com selo no cartão, e **sem "esgotado"**. | Numa oficina sob demanda o que acabou volta a ser feito: muda o prazo, não a existência do produto. "Quando chega?" é a primeira pergunta de quem compra peça impressa. |
| 2026-11-30 | **A display da Vitrine passa a ser a KANIT**, a fonte do logotipo da Imprimimos, nos títulos, na assinatura, no nome do produto e no preço. Hanken Grotesk fica no corpo. **A Fraunces sai** (continua só na amostra `/amostras/organica`). | Pedido do usuário: trazer a tipografia da marca e um ar mais premium. A Fraunces, com SOFT e WONK abertos, era a coisa mais mole da página e puxava para o lado oposto — e, ao lado da Kanit, seria uma terceira família num site que carrega no 4G. |
| 2026-11-30 | **O pingo sobre o I maiúsculo é desenhado em CSS** (`.lj-pingo::after`), não em SVG, com as proporções medidas na arte: 34,5% da altura de caixa alta, a 5% dela acima do I. | Nenhuma fonte tem variante "I com pingo". SVG resolveria e custaria o texto: nada de selecionar, de achar pela busca do navegador, de refluir enquanto a fonte não chega. |
| 2026-11-30 | **A escala de cantos apertou: 12/18/24/32px → 6/8/12/14/20px**, e a cápsula (999px) passa a valer só para disco ou barra. O que carrega texto usa a escala. | Pedido do usuário ("arredondar menos as bordas", "um ar mais premium"). Cartão de 24px e botão em cápsula leem como brinquedo, e a moldura macia disputava maciez com a peça, que é o assunto. O orgânico continua na curva das capas e no fio, que é onde ele sempre esteve. |
| 2026-12-01 | **O custo de um item livre vem da calculadora, nos dois sentidos**: do card para a calculadora (`?item=`) e da calculadora para um pedido novo ou existente. O snapshot é gravado com `salvo_em_modelo_id = NULL` e o item aponta para ele. | O financeiro sempre contou item livre; o que faltava era de onde vinha o custo. E o preço do orçamento e o do pedido passam a ser o mesmo número por construção — é no redigitar que o registro financeiro começa a mentir. |
| 2026-12-01 | **Item livre NÃO vira produto do catálogo.** A opção de "promover" foi recusada. | Catálogo poluído estraga a busca, a esteira e o preço de todo mundo, e não dá para despoluir depois. Uma venda de 20 chaveiros de bola não é um produto; é uma venda. |
| 2026-11-30 | **Sombra mais curta e contorno mais forte** (`--lj-contorno` de 6% para 9%). | Num cartão branco sobre a bancada bege, a borda nítida é o que diz "objeto"; a sombra larga só diz "flutuando". |
| 2026-11-30 | **O nome do produto no cartão reserva duas linhas** (`min-height: 2.6em`) e o invólucro do carrossel vira `display: grid`. | Era o "cartões de tamanhos diferentes": no trilho o invólucro esticava mas o cartão não, e um nome de uma linha deixava o cartão 20px mais baixo que o vizinho, em todos os carrosséis do site. |

## Ajustes concretos feitos na implementação

Decisões tomadas ao construir a calculadora, que **se afastam da letra da skill**.
Valem para todas as telas; a skill continua sendo a referência no resto.

| Data | Decisão | Motivo |
|---|---|---|
| 2026-11-28 | **Foco de botão com contorno azul sólido** de 2px afastado 2px, em vez do anel translúcido `--color-primary-ring`. Os campos de texto mantêm o anel da skill. | O anel a 35% de opacidade fica em 1,8:1 sobre o branco — abaixo dos 3:1 que um indicador de foco precisa. No campo de texto o fundo muda e o cursor aparece, então ali o anel basta. |
| 2026-11-28 | **Texto secundário sobre `canvas` usa `ink` a 60–65%**, não `mid-gray`. Sobre branco, `mid-gray` continua valendo. | `#737373` sobre `#f5f5f5` dá 4,35:1, abaixo do mínimo de 4,5:1. Sobre branco dá 4,74:1 e passa. |
| 2026-11-28 | **Campos com 16px no celular** e 14px a partir de 640px. | Abaixo de 16px o Safari do iPhone dá zoom na página ao focar o campo. |
| 2026-11-28 | **Lista de opções do `<select>` estilizada com `appearance: base-select`** (Chrome/Edge 135+), mantendo o `<select>` nativo. Firefox e Safari seguem com a lista do sistema. | A lista nativa é desenhada pelo navegador e ignorava CSS: ficava quadrada ao lado do Combobox arredondado. O select nativo preserva teclado, formulário e leitor de tela de graça. CSS em `.campo-select`, no `globals.css`, porque o Tailwind não tem utilitário para `::picker(select)`. |
| 2026-11-28 | **Uma tabela "Preço por canal"** (linha = lucro, coluna = canal) no lugar de três tabelas repetidas, com o ganho por peça mostrado uma vez só. | É a regra da skill `regras-calculadora` ("uma única tabela de markup com os canais em colunas"). O ganho é igual em todos os canais por construção — a taxa e a comissão são somadas ao preço — e há teste que prova a invariante. |
| 2026-11-28 | Componentes novos em **`src/components/oficina/`**, convivendo com `src/components/ui/`. Serão unificados em `src/components/ui/` na refatoração do sistema. | Permite migrar tela a tela sem quebrar as 30+ telas que ainda usam a paleta antiga. |
