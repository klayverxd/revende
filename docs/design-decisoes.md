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
| 2026-11-28 | **Disponibilidade com três estados** (pronta entrega, em produção, sob encomenda) com selo no cartão, e **sem "esgotado"**. | Numa produção sob demanda o que acabou volta a ser feito: muda o prazo, não a existência do produto. "Quando chega?" é a primeira pergunta de quem compra peça impressa. |
| 2026-11-30 | **A display da Vitrine passa a ser a KANIT**, a fonte do logotipo da Imprimimos, nos títulos, na assinatura, no nome do produto e no preço. Hanken Grotesk fica no corpo. **A Fraunces sai** (continua só na amostra `/amostras/organica`). | Pedido do usuário: trazer a tipografia da marca e um ar mais premium. A Fraunces, com SOFT e WONK abertos, era a coisa mais mole da página e puxava para o lado oposto — e, ao lado da Kanit, seria uma terceira família num site que carrega no 4G. |
| 2026-11-30 | **O pingo sobre o I maiúsculo é desenhado em CSS** (`.lj-pingo::after`), não em SVG, com as proporções medidas na arte: 34,5% da altura de caixa alta, a 5% dela acima do I. | Nenhuma fonte tem variante "I com pingo". SVG resolveria e custaria o texto: nada de selecionar, de achar pela busca do navegador, de refluir enquanto a fonte não chega. |
| 2026-11-30 | **A escala de cantos apertou: 12/18/24/32px → 6/8/12/14/20px**, e a cápsula (999px) passa a valer só para disco ou barra. O que carrega texto usa a escala. | Pedido do usuário ("arredondar menos as bordas", "um ar mais premium"). Cartão de 24px e botão em cápsula leem como brinquedo, e a moldura macia disputava maciez com a peça, que é o assunto. O orgânico continua na curva das capas e no fio, que é onde ele sempre esteve. |
| 2026-12-01 | **O custo de um item livre vem da calculadora, nos dois sentidos**: do card para a calculadora (`?item=`) e da calculadora para um pedido novo ou existente. O snapshot é gravado com `salvo_em_modelo_id = NULL` e o item aponta para ele. | O financeiro sempre contou item livre; o que faltava era de onde vinha o custo. E o preço do orçamento e o do pedido passam a ser o mesmo número por construção — é no redigitar que o registro financeiro começa a mentir. |
| 2026-12-01 | **Item livre NÃO vira produto do catálogo.** A opção de "promover" foi recusada. | Catálogo poluído estraga a busca, a esteira e o preço de todo mundo, e não dá para despoluir depois. Uma venda de 20 chaveiros de bola não é um produto; é uma venda. |
| 2026-11-30 | **Sombra mais curta e contorno mais forte** (`--lj-contorno` de 6% para 9%). | Num cartão branco sobre a bancada bege, a borda nítida é o que diz "objeto"; a sombra larga só diz "flutuando". |
| 2026-11-30 | **O nome do produto no cartão reserva duas linhas** (`min-height: 2.6em`) e o invólucro do carrossel vira `display: grid`. | Era o "cartões de tamanhos diferentes": no trilho o invólucro esticava mas o cartão não, e um nome de uma linha deixava o cartão 20px mais baixo que o vizinho, em todos os carrosséis do site. |
| 2026-12-02 | **Quantidade, peso e tempo numa linha só da mensagem**, antes do custo, com o peso na unidade de quem pesa (g, ml) e "no lote" apenas quando há lote. | São a impressão em três números, e respondem o que se pergunta logo depois do preço: cabe no rolo que sobrou, e quando a impressora fica livre. "11 peças · 70 g" sem o rótulo se lê como 70 g *cada* — dez vezes o rolo. Em kg ("0,07 kg") o número não é reconhecível ao lado da balança. |
| 2026-12-02 | **O degrau de 50% saiu da escada de markup**, que agora vai de 100% a 300%. | Com o markup mínimo em 80% (o padrão), a linha de 50% nascia marcada "abaixo do mínimo" em todo cálculo. Degrau que existe só para ser proibido é ruído — e na mensagem de WhatsApp é a primeira linha que o cliente lê. |
| 2026-12-02 | **O produto novo nasce com varejo, atacado e quantidade mínima preenchidos**, dos markups da configuração; ao primeiro toque num campo de preço o sistema para de sugerir. | A conta que preenche os dois campos é sempre a mesma, feita de cabeça, toda vez — e preço errado no catálogo não dá erro em lugar nenhum, só sai barato. Parar de sugerir ao primeiro toque é a regra inversa: nada que o usuário digitou pode ser sobrescrito por uma conta. Sem custo não sugere nada: chute preenchido pelo sistema é pior do que campo vazio, porque parece conta. |
| 2026-12-02 | **Os atalhos de peso do rolo viram régua: de 100 em 100, do menor para o maior.** Eram 1000, 800, 600, 400, 200, 100, 50. | Fila de números que desce se lê como engano, e degrau que muda de tamanho no meio obriga a ler cada rótulo. Subindo em passo constante, a *posição* do botão já diz quanto é: achar 600 g vira mirar, não ler. |
| 2026-12-02 | **O editor de Markdown ganha foco ao aparecer**, com o cursor no fim do texto. | Ele nunca está na tela por conta própria: só existe depois de um clique. Sem foco, o clique abria o campo e não o ativava — escrever custava dois cliques. O cursor no fim porque editar uma descrição é quase sempre continuar. |
| 2026-12-02 | **O canal saiu do card da coluna** (ficava em quatro letras: "Inst", "What"). | Não decide nada na esteira: a coluna é o que fazer agora, e de onde veio o pedido só importa ao cobrar e ao entregar — que é onde o card aberto mostra, por extenso. |
| 2026-12-02 | **Menu ⋯ no canto do card da coluna** com entrega, prioridade, responsável e arquivar. O painel abre **centralizado**, como o `RowActionsMenu`, não ancorado no botão. | As decisões que se tomam olhando a esteira exigiam abrir o card, decidir e voltar — numa coluna de doze cards, doze idas e voltas para marcar prazo, que é justamente o que se faz em lote. Centralizado porque o quadro rola de lado, inclusive sozinho enquanto se arrasta: painel preso a um botão que anda sai de lugar no meio do gesto. |
| 2026-12-02 | **Ordenar a coluna pela entrega grava a `ordem_esteira`**, em vez de ser um modo de exibição. Sem prazo vai para o fim; empate preserva a ordem manual. | Dois modos de ordem — manual e por data — brigariam a cada arrasto, e o arrasto é a interação principal do quadro. O que não tem data não pode passar na frente do que vence amanhã. |
| 2026-12-02 | **No desktop a coluna da esteira vai da barra superior ao rodapé da janela** (`md:h-[calc(100dvh-10.5rem)]` no trilho); quem rola por dentro é a lista de cards, que ganha o que sobra. Antes a coluna tinha a altura do seu conteúdo e a lista um teto próprio. | Coluna com dois cards virava um retalho curto no alto de uma tela vazia, e a área de soltar o card era só aquele pedaço — mover um card para uma coluna vazia exigia mirar numa faixa de 60px. Colunas do mesmo tamanho também são o que faz o quadro ser lido como quadro. No celular nada muda: lá a coluna cresce e quem rola é a página. |
| 2026-12-02 | **O histórico do card é escrito por GATILHO no banco**, não por chamada dentro de cada Server Action. | São quinze lugares que escrevem no pedido hoje — esteira, card, menu rápido, venda direta, itens, anexos — e haverá mais. Registro que depende de alguém lembrar de chamá-lo nasce com buraco, e buraco no histórico é pior que não ter histórico, porque parece completo. No banco, até um UPDATE feito à mão no SQL Editor passa pelo mesmo lugar. O preço é que o gatilho falha calado (ele engole o erro para nunca derrubar o card), e por isso há teste de banco provando que ele escreve. |
| 2026-12-02 | **Comentário e fato na MESMA lista, do mais recente para o mais antigo.** O bloco "Comentários" virou "Atividade", com filtro "só comentários" quando há os dois. Inverte a ordem que o bloco de comentários usava. | "Moveu para Imprimindo" e "a primeira placa descolou" contam a mesma história; em dois blocos, entender a semana exige cruzar horários com o olho. A ordem virou porque a pergunta é sempre "o que aconteceu agora": com trinta linhas, o mais novo não pode ficar no fim. O fato é uma linha sem moldura — ele é carimbo, não conteúdo, e com a caixa do comentário trinta carimbos afogariam os três comentários que importam. |
| 2026-12-02 | **O que o histórico NÃO registra:** `ordem_esteira`, o texto da descrição e dos comentários, e marcar item de checklist. | Ordenar uma coluna de doze cards pela entrega escreveria doze linhas que não dizem nada. O texto o card já mostra — guardar cópia a cada edição faria o histórico crescer mais que o próprio card. Checklist é dezenas de toques e nenhum deles vira discussão depois. |
| 2026-12-02 | **`pedido_atividade` não tem política de UPDATE nem de DELETE** (e nem `updated_at` nem `deleted_at`). É a única tabela do sistema assim. | O que não tem política não passa: nem o dono do workspace reescreve o próprio histórico pela API. Histórico editável não serve para resolver discussão, que é a única razão de ele existir. |
| 2026-12-02 | **O alerta de compra é por COR, não por rolo** — `limite_compra` (1,5 kg de padrão) soma os rolos de um tipo + grupo de cor. Os limites de rolo (200 g / 500 g) continuam intactos. | São perguntas diferentes: "qual rolo está no fim" é de quem está na impressora, "qual cor eu preciso pedir" é de quem está na loja, e uma não cobre a outra. Três rolos de 400 g de PLA vermelho não acendem nada e mesmo assim o vermelho acabou; um rolo de 150 g ao lado de dois cheios acende vermelho e não precisa de compra nenhuma. |
| 2026-12-02 | **Tipo entra no agrupamento junto com a cor.** PLA vermelho e PETG vermelho são duas linhas. Marca, de propósito, **não** agrupa. | Somar os dois tipos mostraria 2 kg de "vermelho" para quem está sem nenhum dos dois — eles não se substituem na impressora. Marca não entra porque, na hora de repor a cor, qualquer marca serve: ela é detalhe da linha, não eixo dela. |
| 2026-12-02 | **Quem decide se FALTA é a prateleira; quem decide se já foi RESOLVIDO é o que vem a caminho.** 1,4 kg na mão com 2 kg vindo é "já pedido", não "OK". Cor zerada com compra a caminho continua na lista. | Entrega atrasa. Esconder a cor porque o pedido já foi feito é esconder justamente a que vai faltar se o prazo escorregar — e a cor que zerou é a mais urgente de todas, não a menos. |
| 2026-12-02 | **Tabela, não grade de cartões**, e por isso uma tela separada do Estoque. | No estoque se procura **um rolo** para pôr na impressora, e o cartão com as ações do rolo é o formato certo. Aqui se comparam **cores entre si**, e comparar é o que a tabela faz. A tela existe porque a decisão de compra era a soma de duas abas abertas lado a lado. |
| 2026-12-02 | **No celular a tabela dobra para dentro**: tipo e situação descem para baixo do nome da cor, e "a caminho" vira uma linha sob o número da prateleira. Sobram quatro colunas. | Seis colunas a 375px jogavam a tabela para 544px e cortavam a coluna "A caminho" — que é a metade da conta que motivou a tela. Dobrar a informação para dentro da célula mantém tudo visível sem rolar de lado. A situação desce como **badge**, não como cor do número: a cor sozinha nunca carrega a informação. |

| 2026-12-02 | **O que falta num produto tem TRÊS níveis, não um**: `IMPEDE` (sem preço, foto ou categoria), `PREJUDICA` (sem descrição, ocasião, medidas ou prazo) e `INTERNO` (sem custo). A regra é pura, em `@/modules/vitrine/completude`. | A diferença entre os níveis não é de intensidade, é de quem sofre: o primeiro some do site, o segundo aparece e vende menos, o terceiro o cliente nem vê — quem vê é quem não sabe a margem. Um nível só obrigaria a tratar "sem foto" e "sem medidas" como a mesma urgência, e a carga em lote produz dezenas das duas. |
| 2026-12-02 | **Produto completo e DESLIGADO é um estado próprio** ("Pronto para ligar"), separado de "completo e no site". Ele vem **antes** da checagem de lista vazia no cálculo da urgência. | É o caso que mais some: não tem nada de errado para chamar atenção e fica parado sem ninguém notar. O filtro antigo só olhava produto `vitrine_visivel`, então justamente o que a carga em lote produz — produto fora do site esperando foto — era o único que nunca aparecia em "a completar". |
| 2026-12-02 | **`--color-danger-ink` e `--color-warning-ink`**: o vermelho e o âmbar ganham um par só para TEXTO, como os dois azuis já tinham. `--color-danger` e `--color-warning` continuam sendo preenchimento (ponto, borda, fundo a 10%). | Mesmo problema dos dois azuis, e pelo mesmo motivo: um valor não serve para as duas coisas. `#ff6b6b` como texto de 12px dá **4,21:1** sobre o cartão no escuro, e `#d97706` dá **3,19:1** sobre o branco no claro — os dois abaixo do mínimo. Com os pares: 5,22 e 6,12 no vermelho, 7,00 e 5,02 no âmbar. Era defeito **antigo** — `text-xs text-danger` já existia em quatro telas. |
| 2026-12-02 | **Verde não ganhou par de texto.** O chip "pronto para ligar" é neutro, e quem destaca o caso é um cartão no topo que some sozinho quando a fila zera. | A skill já diz que verde e laranja só valem como ponto ou badge. "Pronto para ligar" é boa notícia e não precisa de cor de alerta — precisa de posição. O cartão no topo dá posição; a cor daria só mais um verde para o olho descontar. |
| 2026-12-02 | **`Chip` saiu de `ComprarView` para `src/components/ui/`**, com 32px de altura mínima (eram 24px). | Segundo uso em duas semanas. A altura subiu porque 24px é alvo pequeno demais no celular, e o chip agora é filtro de duas telas. |
| 2026-12-02 | **Filtro em chips no lugar do `SegmentedControl`** quando passa de quatro opções. | `SegmentedControl` é `inline-flex` com `flex-1` e `truncate`: a 375px, cinco opções viram "Produ…" e o controle deixa de dizer o que filtra. O chip embrulha em vez de truncar. |
| 2026-12-03 | **Clicar no anexo do card abre a imagem em tamanho grande** (`VisualizadorImagem`), com setas entre as imagens, Esc para fechar e "abrir em outra aba" para quem quer salvar. PDF não entra no visualizador: abre direto noutra aba. | A miniatura é 4:3 e corta a foto no meio — e a referência que o cliente mandou ("quero assim") é justamente o que precisa ser olhado antes de imprimir. Ver a imagem inteira exigia abrir a URL assinada noutra aba, que devolve uma página só com a foto: sem nome, sem a de antes nem a de depois, e sem o card. Mostrar a primeira página de um PDF dentro de um modal não é ver o arquivo. |
| 2026-12-04 | **O "+" de anotar card vive no CABEÇALHO da coluna, e abre uma janela** com o título já em foco e a data de entrega ao lado — não mais um campo no fim da lista. A coluna vazia vira um segundo botão, em vez de dizer "Vazio". | O campo inline ficava depois do último card: numa coluna cheia, anotar exigia rolar até o fim da coluna, e o cabeçalho é a única parte que não rola. E a entrega chega na mesma frase em que o cliente faz o pedido ("preciso até sexta"); marcá-la custava abrir o card e voltar. O campo antigo não fechava ao salvar justamente porque reabri-lo era caro — com o botão no topo isso deixou de ser verdade, e a janela pode fechar como qualquer outra. |
| 2026-12-04 | **São DUAS mensagens de WhatsApp, não uma com interruptor**: o orçamento da calculadora (custo, ganho, piso — entre os dois donos) e os valores do pedido (itens, unitário, total — para o cliente). A do cliente é **editável** antes de mandar; a do orçamento continua num `<pre>` de leitura. | Um só texto com "mostrar custo: sim/não" é um clique entre a margem e a conversa do cliente. Separando, `@/modules/pedido/mensagem` **nem recebe** custo: não há o que vazar, e há teste que falha se as palavras custo, lucro, margem ou markup aparecerem. Editável porque esta vai para uma pessoa e cada pedido tem o seu jeito de ser dito — um "oi, Ana!" na frente, um recado no fim; a do orçamento vai para quem já sabe o que está lendo. |
| 2026-12-07 | **Na calculadora, em "Placas diferentes", cada placa tem o seu seletor de matéria-prima**, e o seletor geral do topo some nesse modo. A placa nova vem com o material da **última** placa, não com o padrão. No celular o seletor desce para uma segunda linha, embaixo dos números; a partir de `@xl` fica ao lado do peso. Em "Placas iguais" nada muda. | Um seletor geral ao lado dos por placa seria um segundo lugar para a mesma resposta — mudá-lo e ver nada acontecer. Herdar da última placa porque quem acrescenta placa está montando o mesmo projeto: num projeto todo em PETG, voltar ao PLA a cada placa obrigava a trocar uma por uma, e a que fica errada é a que ninguém olha. Segunda linha no celular porque quatro campos e um seletor numa linha só cortam o nome do material em "PL…", justamente o que se precisa ler. |
| 2026-12-07 | **Componentes da peça entram no preço pelo custo, sem lucro em cima** (decisão do usuário). Revoga a regra anterior, que os punha na base do markup. A linha do card diz "entra no preço pelo custo, sem lucro em cima". | Com 300%, uma argola de R$0,35 virava R$1,40 no preço e R$1,05 de lucro que não saiu da impressora. O lucro é o da impressão. Piso, preço de catálogo e o caminho inverso usam a mesma base (`custoRepassado`), para a tabela não marcar a própria linha do markup mínimo como "abaixo do mínimo". |

## Ajustes concretos feitos na implementação

Decisões tomadas ao construir a calculadora, que **se afastam da letra da skill**.
Valem para todas as telas; a skill continua sendo a referência no resto.

| Data | Decisão | Motivo |
|---|---|---|
| 2026-12-03 | **O visualizador de imagem é escuro nos dois temas**, com controles em branco fixo (`bg-white/10`, `text-white`) em vez de tokens. | É a única peça do sistema em que o assunto é a foto, e não a interface. No tema claro, um véu claro por trás da imagem brilha mais que ela; no escuro, `--color-ink` é quase branco e um controle de `text-ink` sumiria sobre o preto. Token que muda com o tema não serve numa superfície que não muda. |
| 2026-11-28 | **Foco de botão com contorno azul sólido** de 2px afastado 2px, em vez do anel translúcido `--color-primary-ring`. Os campos de texto mantêm o anel da skill. | O anel a 35% de opacidade fica em 1,8:1 sobre o branco — abaixo dos 3:1 que um indicador de foco precisa. No campo de texto o fundo muda e o cursor aparece, então ali o anel basta. |
| 2026-11-28 | **Texto secundário sobre `canvas` usa `ink` a 60–65%**, não `mid-gray`. Sobre branco, `mid-gray` continua valendo. | `#737373` sobre `#f5f5f5` dá 4,35:1, abaixo do mínimo de 4,5:1. Sobre branco dá 4,74:1 e passa. |
| 2026-11-28 | **Campos com 16px no celular** e 14px a partir de 640px. | Abaixo de 16px o Safari do iPhone dá zoom na página ao focar o campo. |
| 2026-11-28 | **Lista de opções do `<select>` estilizada com `appearance: base-select`** (Chrome/Edge 135+), mantendo o `<select>` nativo. Firefox e Safari seguem com a lista do sistema. | A lista nativa é desenhada pelo navegador e ignorava CSS: ficava quadrada ao lado do Combobox arredondado. O select nativo preserva teclado, formulário e leitor de tela de graça. CSS em `.campo-select`, no `globals.css`, porque o Tailwind não tem utilitário para `::picker(select)`. |
| 2026-11-28 | **Uma tabela "Preço por canal"** (linha = lucro, coluna = canal) no lugar de três tabelas repetidas, com o ganho por peça mostrado uma vez só. | É a regra da skill `regras-calculadora` ("uma única tabela de markup com os canais em colunas"). O ganho é igual em todos os canais por construção — a taxa e a comissão são somadas ao preço — e há teste que prova a invariante. |
| 2026-11-28 | Componentes novos numa **pasta própria**, convivendo com `src/components/ui/`. Serão unificados em `src/components/ui/` na refatoração do sistema. | Permite migrar tela a tela sem quebrar as 30+ telas que ainda usam a paleta antiga. |
| 2026-12-02 | **O card da coluna inteiro se tinge pela prioridade**: `bg-prioridade-alta` com borda `warning`, `bg-prioridade-urgente` com borda `danger`. A skill `design-sistema` diz o contrário — laranja e vermelho só em ponto ou badge pequeno, "nunca como fundo de áreas grandes". **Divergência pedida pelo usuário**, para revisão. | O ponto de 8px só fala com quem já está lendo aquele card; varrendo a coluna de longe, ele não existe. A tinta é tinta, não preenchimento: no escuro ela tem a MESMA luminância do `paper` (#463c2e e #4a3340 contra #2e3850), porque o `mid-gray` sobre o papel já está em 4,8:1 e não há folga — clarear o fundo derrubaria o texto auxiliar justamente nos cards que gritam mais alto. A cor cheia fica na borda, que tem 1px e não carrega texto. O ponto continua lá, com o `title`: a cor sozinha nunca carrega a informação. |

## Vitrine: a paleta virou azul-meia-noite, e o fundo deixou de ser liso (2026-12-06)

**Decisão do usuário**, a partir de seis referências que ele mandou (Cardume,
Kvarto, Padel Fuel, Ravlo, Fotaro, Repalo) e de três combinações comparadas:
`#002941` + branco vela `#f4efe6` + coral `#ff5c35`, com a página clara e o
navy em faixas — não o site escuro inteiro.

Por que branco vela e não fog/stone: cinza frio ao lado do navy lê como
produto de tecnologia (é o que Kvarto e Ravlo são), e aqui se vende presente.
Peça impressa é plástico colorido: fundo quente favorece o PLA branco e bege,
fundo cinza-frio deixa os dois encardidos.

Por que coral e não vermelho lagosta: o lagosta é o único acento que aceita
texto branco, e é justamente por isso que ele lê como erro — além de colidir
com o vermelho de promoção que já existia.

**A regra que saiu disso: o coral preenche, o navy escreve.** Coral não
alcança 4,5:1 com branco (2,9:1) nem 3:1 como traço sobre a bancada (2,6:1).
Mesmo par que o sistema já tinha com o âmbar, e o erro aqui é mais fácil de
cometer porque coral sobre creme *parece* legível num monitor bom.

Consequências que não eram óbvias:

- **O selo de promoção virou navy** (era `#b42318`). Com o coral na ação, o
  cartão teria duas coisas quentes brigando, nos dois cantos.
- **O bloco branco dentro de uma faixa navy virou vidro translúcido.** Não é
  preferência: as regras de cor da faixa pintam todo texto de creme, e um
  cartão branco lá dentro ficaria com texto creme sobre branco. Cada metade
  está certa sozinha, que é como esse defeito passa pela revisão.
- **A pele neutra da loja é redefinida com a classe repetida**
  (`.loja.loja[data-tema="neutro"]`). O `globals.css` é compartilhado com as
  oito amostras congeladas de `/amostras`; repetir a classe ganha
  especificidade sem depender da ordem em que o Next junta as folhas. Faltou
  a variante descendente na primeira tentativa, e as capas de seção neutras
  continuaram no azul antigo.
- **O padrão é do site, não da seção.** A grade de pontos mora no `.loja`:
  antes disso cada bloco pedia a sua textura, e as páginas internas ficavam
  sem nenhuma.
- **O herói perdeu o quadrado** (recusado pelo usuário) e ganhou o palco em
  arco com notas em volta. No arco o semicírculo exige os dois raios do
  `border-radius`, porque `999px` sozinho faz o navegador encolher o canto de
  baixo junto.
- **Em dezembro o site está verde**, e isso é o esperado: a época continua
  sendo pele (`--tema-capa`), e o rodapé e as capas a vestem. `?tema=neutro`
  mostra a cara do ano todo.

## 2026-12-06 — Vitrine: aviso do trilho, troca de tela, fim do jargão e o Instagram

Uma leva vinda de ver o site rodando, quase toda ela do usuário.

**O selo de desconto voltou ao coral**, revertendo a decisão de quatro dias
antes. O argumento original (duas cores quentes brigando no cartão) era
plausível no papel e errado na tela: num cartão que escreve tudo em navy, o
selo navy some. A lição é a de sempre — contraste de cor se decide olhando, não
raciocinando. A tinta por cima virou `--lj-promo-tinta`, porque creme sobre
coral dá 2,9:1.

**O foco deixou de ser sazonal.** `globals.css` desenhava `:focus-visible` com
`--tema-destaque`, a cor da época — em dezembro o campo de busca acendia verde.
Foi um defeito desde sempre e ninguém tinha visto porque o site passou a maior
parte do tempo no tema neutro. Agora é `--lj-foco`, navy, e vela dentro de
superfície cheia (um anel navy sobre o cabeçalho navy seria invisível).

**O menu do topo troca o bloco pelo fio.** Com 44px de alvo numa faixa de 44px,
o retângulo de hover ocupava a altura inteira. Sublinhado coral que cresce — e
coral sobre navy dá 5:1, um dos poucos lugares em que o coral desenha em vez de
preencher.

**As formas flutuantes encolhem no celular em vez de sumirem.** A primeira
versão escondia toda peça marcada `longe`, e o efeito foi que metade da página
voltava a ser lisa justamente onde vem quase todo o tráfego. Agora vão a 62%, e
`longe` ficou só para as poucas que atravessam a coluna de texto. Mais dois
arranjos (`secaoA`/`secaoB`, espelhados) porque com um só a terceira fileira de
produto denunciava a cópia.

**O site parou de falar de filamento, PLA e plástico** (decisão do usuário). Não
é só vocabulário: nomear a matéria-prima pelo termo técnico ativa a objeção que
a impressão 3D já carrega — "isso é de plástico, deve quebrar". A informação de
cuidado ficou; o que mudou foi a ordem, com a confiança na frente. Os três
passos de "como a peça é feita" foram reescritos de fio/camada/mão para
desenho/impressão/mão.

**A chamada do Instagram** entrou como faixa navy com os Reels em 9:16, a partir
de uma referência que o usuário trouxe (lag3d.com.br). Duas divergências dela,
as duas deliberadas: as capas são **nossas** (nada de widget de terceiro, que
custaria mais JavaScript do que o site inteiro tem) e a fileira **não anda
sozinha** (são links, e alvo que se move escapa do dedo). Enquanto o feed não
estiver configurado, o bloco vira a versão curta em vez de sumir.


---

### 2026-12-07 — Duas peças de fundo nunca se encostam, e isso virou teste

O usuário mandou um print com um borrão no encontro de duas seções: não era
uma figura do vocabulário, era **duas se fundindo**. As peças são chapadas e
quase todas saem da mesma família de areia, então sobrepostas elas não leem
como duas peças — leem como defeito de renderização.

O par exato: o **arco de `secaoA`** (`bottom: -4px`, `right: 22%`) com a
**cápsula de `secaoB`** (`top: -20px`, `right: 24%`). Seções adjacentes, mesma
cor, quase a mesma posição horizontal. `calma` tinha o mesmo conflito com
`secaoB`.

**A regra que saiu disso:** em seção que se repete, a peça só vaza **pelos
lados**. Do lado da seção não existe nada; em cima e embaixo existe a outra
seção. Continuam podendo vazar na vertical `heroi`, `navy` e `rodape`
(`PODE_VAZAR_NA_VERTICAL`): as duas últimas têm fundo pintado próprio, onde a
peça cortada na borda lê como recorte de propósito, e o herói é o primeiro
bloco da página.

**Por que virou módulo e teste.** Os dados saíram de `formas.tsx` para
`formas-arranjos.ts`, que é puro, e `formas-arranjos.test.ts` confere as duas
regras em **três alturas de seção** — 320, 520 e 820px. A mesma lista de
percentuais se comporta diferente numa seção curta e numa longa, e ninguém
enxerga isso lendo a lista. A conta usa a **caixa envolvente da peça girada**:
uma cápsula de 126px deitada a 22° ocupa bem mais altura que os 43px dela, e é
essa altura a mais que encosta na peça de cima. O teste foi sabotado com os
valores antigos antes de valer — falhou em `secaoA` e `secaoB`, que é a prova
de que pega o defeito real.

**Pegadinha ao conferir na tela:** `overflow: clip` corta a peça na borda da
seção, mas `getBoundingClientRect()` devolve o retângulo inteiro. Sem
intersectar com o retângulo da seção, a peça do `navy` que vaza 96px aparece
como colisão com a seção de baixo, e não é — ela está cortada 96px antes.

---

### 2026-12-07 — As formas atravessam a emenda, e o ponteiro as atrai

Três pedidos do usuário no mesmo assunto: movimento nas formas do fundo,
continuidade entre uma seção e outra ("nesse encontro eles ficam cortados") e
uma gravidade do mouse com volta elástica.

**A continuidade.** `.lj-com-formas` passou de `overflow: clip` para
`overflow-x: clip` + `overflow-y: visible`. O corte horizontal continua
obrigatório — sem ele a peça posicionada para fora da margem vira rolagem
horizontal. O vertical saiu: a emenda de duas seções não é borda da página, é
o meio dela, e a peça cortada ali vira meia-lua encostada numa linha
invisível. O par `clip` + `visible` é legal e **não vira `auto`** (a regra que
promove `visible` a `auto` abre exceção para `clip`); com `hidden` no lugar de
`clip`, cada seção ganharia barra de rolagem interna.

**Atravessa quem desce, e só quem desce.** Uma seção pinta depois da anterior:
o que vaza para baixo passa por baixo do conteúdo da seguinte, e o que vazasse
para cima apareceria por cima do texto de quem está acima. A regra escrita no
dia anterior ("só vaza pelos lados") virou assimétrica: `bottom` negativo
pode, `top` negativo não.

**O teste mudou junto** e ganhou a emenda: duas seções empilhadas de verdade,
a de baixo desenhada a partir do fim da de cima, em três alturas e duas
larguras. Ele pegou dois defeitos antes de chegarem à tela — a cápsula da
`leitura` a 16px da cápsula da `secaoB` em 768px, e a repetição abaixo.

**`secaoB` aparecia duas vezes seguidas.** A chamada de revendedores usava o
mesmo arranjo das dúvidas, logo abaixo dela: a mesma cápsula no mesmo lugar,
duas vezes, com o anel que atravessa caindo bem em cima. Só apareceu porque
`<Formas>` passou a marcar `data-arranjo` no DOM e a sequência da home pôde
ser **medida no navegador** em vez de lida no JSX. A chamada virou `leitura`.

**As três propriedades de movimento.** `rotate` para o giro, `translate` para
o ímã, `transform` para a deriva da rolagem. Separadas porque o navegador
compõe as três; juntas em `transform`, a última apagaria as outras — que era
exatamente o que já acontecia sem ninguém ver: a deriva zerava o giro, e o
arco de 90° da `secaoB` e o da `leitura` ficavam deitados ao entrar na tela.
Animação vence `style`, e não acusa erro nenhum.

**O ímã, sem biblioteca.** É o caso em que a skill manda considerar Motion ou
GSAP — gesto e mola interrompível. Só que o que eles trazem aqui são quarenta
linhas, e a medição anterior foi dura: `motion/react` custou 53 kB de primeira
carga em todas as páginas. `ima.tsx` tem menos de 2 kB, não roda sem cursor
(`pointer: fine`), não roda com `prefers-reduced-motion` e dorme quando tudo
está em repouso.

A força é **fração do deslocamento**, não passo de tamanho fixo na direção do
cursor. Com passo fixo o efeito ficava bruto bem no centro da peça (relato do
usuário): ali a distância tende a zero, a direção vira do avesso a cada tremor
do mouse, e a força era máxima justamente ali. Com fração, a atração morre
sozinha no centro — com o cursor em cima da peça não há para onde puxar.

### 2026-12-07 — As formas giram e flutuam de verdade, e as seções dividem o respiro

**A primeira flutuação não aparecia.** Andava 7px e inclinava 4°, e o usuário
olhou a página e disse que a animação estava faltando — duas vezes, porque o
primeiro aumento (14px) também não bastou. Ficou em **22px** de raio, num
caminho de quatro pontos sorteados em volta do lugar da peça, ciclo de 10 a
16 s. No celular, 70%, junto com a peça.

**O giro é um arranque, não uma roda.** Pedido do usuário: "a cruz dar um giro
acelerado bem rápido e depois desacelerar, e depois de um pequeno tempo faz de
novo". Uma volta com `cubic-bezier(0.4, 0, 0, 1)` nos primeiros 24% do ciclo
(chega a ~800°/s e freia ao longo de 1,3 s), e o resto do ciclo parada na
pose. Medido no navegador.

**O ímã gira também.** No desktop a velocidade de giro sobe com o cubo da
proximidade do cursor (0 a 260px, 87°/s a 140px, 433°/s a 40px) e, quando o
cursor sai, a peça freia por atrito em vez de parar seco. No celular, um
toque na peça dá perto de duas voltas que freiam sozinhas — `click`, não
`pointerdown`, para rolar com o dedo em cima não contar.

**Duas camadas por peça.** O navegador compõe `translate → rotate →
transform`, cada um dentro do sistema do anterior. Numa camada só, a
flutuação aconteceria depois do giro e o caminho inteiro rodaria junto com a
cruz. Fora ficam o ímã e a flutuação; dentro, os dois giros, que somam.

**Só a cruz e a cápsula giram, e o arco saiu** (pedido do usuário): círculo
girando é círculo parado, e o meio círculo girava torto em volta de um centro
que não é o dele. O arco da `secaoA` que atravessava a emenda virou cápsula,
para a seção não perder a continuidade pedida antes.

**O preço foi pago no arranjo, não no teste.** Girando, a peça ocupa o
círculo que varre (`VARRE`: a cápsula varre o próprio comprimento, a cruz
1,03× o lado — a diagonal da caixa superestimaria as duas). Com 22px de voo,
duas peças precisam de 60px entre si e da borda 30px: metade das peças foi de
5% para 7% da lateral, e uma dúzia mudou de lugar. O teste ganhou um limite
novo: nenhuma peça passa mais de 40px do topo da própria seção girando e
voando — menos que o menor respiro de seção.

**Duas seções transparentes seguidas dividem o respiro.** Relato do usuário:
"da segunda até a penúltima os espaços ficam grandes". Cada `.lj-secao` tem
respiro em cima e embaixo, e empilhadas elas somavam 88 + 88 = 176px entre
duas fileiras de produto. Agora `.lj-secao + .lj-secao` zera o de cima, e a
faixa pintada (`.lj-navy`) fica de fora nos dois sentidos. Medido na home:
88px entre todo par de seções em 1280px. Saíram dez `pt-0` postos à mão — e
um deles era defeito: "Os que mais saem" encostava na faixa do Instagram,
porque o `pt-0` era de quando a seção de cima era transparente.

### 2026-12-07 — O herói imprime as peças, e as fotos entraram

**O herói virou carrossel, mas não de quadrados.** O usuário pediu "algo mais
orgânico, com animações seguindo o padrão da proposta, talvez interativo". A
resposta foi tocar a tese em vez de ilustrá-la: um fio contorna o arco e é o
relógio da troca; a foto nova é impressa de baixo para cima em camadas, com a
linha do bico na borda; pronta, ela assenta. Na primeira vez a foto imprime
por cima do desenho de traço que já morava ali. As outras peças flutuam em
volta, em disco, arco, cápsula e gota, e tocar numa delas a imprime no arco.

**O coral apareceu fora de botão, uma vez.** A linha do bico é `--lj-acao`,
porque é o filamento quente saindo. É o único lugar em que a cor de ação não é
um botão, e dura 1,2 s.

**Duas formas decorativas saíram do herói** (o anel coral de 180px e a cápsula
de areia): caíam por cima das fotos flutuantes e as emolduravam por acaso.
Forma vazia ao lado de forma com peça dentro só diz "enfeite".

**As fotos chegaram como dado, não como convenção de nome.** `fotos` e `video`
são campos do produto em `produtos.json`, porque é o caminho que o banco vai
guardar. Sem foto, o produto continua desenhado. As fotos temporárias foram
convertidas para WebP de até 1200px: as duas maiores tinham 20 MB cada em PNG
de 9000 × 12000; somadas, as quatorze ficaram em 440 kB.

**O logotipo entrou como selo, com o nome ao lado.** O arquivo do usuário é um
selo circular; a 40px, o "IMPRIMIMOS" dentro dele tem letras de 6px, que
identificam mas não se leem. O selo substitui o fio que abria a assinatura, e
o nome continua em texto. O favicon é o "I3D" do usuário sobre a placa navy do
logotipo: branco sobre transparente, ele sumia na barra de abas clara.
**Trocado em 2026-12-19, a pedido do usuário:** o favicon é o logo redondo,
redondo também na aba, e cada app tem o seu para as abas não se confundirem.
Na Vitrine, o logo azul-escuro num disco branco, com o anel do logo como
contorno. No sistema, o inverso, como o ícone do app: o logo branco num
disco azul, a 86% do disco — com o logo inteiro, o anel branco encostava na
borda e se misturava com a barra de abas clara. A 16px as letras não se
leem; o anel e o bico dão a forma da marca.

**A chamada do Instagram saiu da home**, até a integração ser retomada.

### 2026-12-07 — O herói virou líquido

**O arco e a impressão saíram no mesmo dia em que entraram.** O usuário gostou
da ideia do carrossel, mas não da "forma de portal" nem da troca impressa, e
mandou uma foto de ferrofluido: esferas pretas brilhantes ligadas por pontes
de líquido. Ficou assim: a foto em destaque num retângulo vertical de cantos
arredondados, as outras em gotas (discos e quadrados arredondados), tudo com
um aro azul-marinho — e a troca é o líquido se encontrando. A gota vai até a
foto e encosta, a ponte se forma, ela é sugada, a foto nova se espalha a
partir do ponto de contato, e a antiga sai numa gota ainda grudada que se
solta e volta para o lugar.

**O filtro só existe enquanto alguma coisa se encontra.** É o filtro SVG
clássico de gosma (desfoque e um corte duro na transparência), aplicado só na
camada azul de baixo — as fotos ficam numa camada de cima, nítidas. Ligado o
tempo todo, com as gotas flutuando, ele seria recalculado a cada quadro no
celular. O preço dessa economia está no desenho: as gotas guardam distância
entre si e da foto, porque perto demais a ponte apareceria no instante em que
o filtro liga, sem nada ter se movido.

**A gota primeiro encosta, e só depois é sugada.** A primeira versão ia direto
para dentro da foto, acelerando, e a ponte — que é o efeito inteiro — durava
um quadro. Agora a trajetória passa por um ponto de contato medido na tela
(a gota avança até a borda mais próxima e passa dela um quinto do raio), e
volta pelo mesmo ponto na saída.

**A régua de "só `transform` e `opacity`" ganhou uma exceção com prazo.** O
filtro e o `clip-path` da foto que se espalha repintam a cada quadro, mas por
1,6 s, num elemento, só na troca. Está escrito na skill para não virar
precedente.

**O disco azul-marinho decorativo saiu do herói.** Ao lado das gotas ele
parecia uma gota que não responde ao toque, e com o herói mais baixo ele
passou a morar atrás do botão "Ver os produtos". No celular as formas do
herói somem: a faixa de baixo é das gotas.

### 2026-12-07 — O herói, segunda rodada: o relógio virou a gota

Uma leva de pedidos do usuário, depois de ver a primeira versão no
celular dele.

**No celular o herói inteiro cabe na primeira dobra.** As gotas ficavam
cortadas embaixo. Saiu o olho "Impresso aqui, uma peça por vez", a
explicação virou uma frase no celular (a longa continua do `sm` para cima),
os botões ficaram lado a lado, e as gotas saíram de baixo da foto para duas
colunas ao lado dela. A foto mede o menor entre a coluna e a altura que sobra
na dobra (`100svh - 380px`), com piso de 200px para a gota não ficar abaixo
de 44px de alvo.

**Só círculos.** Os dois quadrados arredondados viraram gotas redondas.

**A pausa saiu, e o relógio virou a gota atraída.** O usuário pediu para
tirar o botão de pausa com o anel do tempo e para o movimento nunca parar —
nem com o ponteiro em cima. A próxima gota agora descansa e vai sendo puxada
pela foto, acelerando como metal perto de um ímã, e a troca começa quando ela
encosta: o tempo se lê no próprio líquido. 3,4 s por peça, 4/7 dos 6 s de
antes. **Fica registrado:** sem pausa nenhuma, o carrossel não atende o WCAG
2.2.2; o movimento reduzido continua desligando tudo.

**As bordas paravam de mudar no meio da troca.** A causa era o filtro ligando
e desligando: o aro era desenhado pelo líquido, e o corte do filtro
arredonda canto e afina gota pequena. Agora o aro nítido mora na camada das
fotos e o líquido embaixo é 1px menor, sempre escondido — ligado ou não, o
filtro não muda borda nenhuma, só faz a ponte. Por isso ele pôde ficar
sempre ligado, que era o que a gota atraída e o ímã precisavam para a ponte
nascer fora da troca.

**Ímã nas gotas e inclinação 3D na foto.** As gotas entraram no `ima.tsx`, com
o deslocamento escrito nas duas camadas no mesmo quadro. E o ímã passou a
enxergar o que monta depois dele (um `MutationObserver`): ele mora no layout,
que não remonta ao trocar de página, e até aqui as formas de uma página
aberta por link nunca entravam na conta. A foto grande inclina na direção do
mouse, por `rotate` — o `transform` dela é do balanço da troca.

**"Carinho" ganhou identidade.** Vira uma placa de filamento coral com linhas
de camada, impressa de baixo para cima na entrada. A cor vai no fundo: coral
como cor de letra sobre o papel não passa do contraste mínimo.

**As formas do fundo viram vidro no escuro.** Na faixa navy e no rodapé o
texto não tem fundo, e uma cruz clara aparecia nítida no meio do bloco "Sob
encomenda". Ali as formas ficam translúcidas, com o que está atrás
desfocado, e o bloco de vidro passou a desfocar de verdade o que passa por
trás dele.

**Na aba da home, só "Imprimimos 3D".** O lema já é a manchete; na aba ele só
empurrava o nome para fora. O cartão de compartilhamento continua com o lema.

### 2026-12-07 — Botões, categorias e cartões entram no padrão do herói

O usuário sentiu os botões do herói, a seção "O que você procura?" e os
cartões de produto "fora do padrão" depois do herói líquido, e disse não
saber o que pôr nos espaços de foto de cada categoria.

**Duas marcas do herói viraram regra: o aro marinho e a gota.** O aro é o fio
que fecha a forma (5px no herói, 4 na ficha, 3 no cartão, 2 no botão); a
gota é um disco marinho encostado no aro por dentro, e é onde mora o ícone.

**Botões:** coral com as linhas de camada do "Carinho", aro de 2px e a seta
numa gota na ponta. No herói, a gota do "Tenho uma ideia" fica na ponta de
dentro, de frente para a seta do vizinho — no celular as duas se olham no
meio do par. Em 360px a gota encolhe para 32px para o texto caber em 15px.

**Categorias:** viraram cápsulas com o ícone numa gota, em duas fileiras no
trilho do celular e numa grade de 5×2 no desktop. O disco grande com o nome
embaixo é o desenho de avatar, e por isso parecia um espaço de foto vazio.
Agora não há foto para escolher, e cabem quatro ou cinco categorias na tela.

**Cartões:** saiu a caixa branca. A foto ganhou o aro, o `+` virou uma gota
que escorre do canto, e nome e preço ficam soltos embaixo, com um halo da
cor do papel para as formas do fundo não cortarem o preço. A foto grande da
ficha também ganhou o aro, e a seta do trilho virou gota.

**Bug pego no caminho:** a primeira versão posicionava a gota com
`:first-child`, que não enxerga texto solto. Em "Ver as condições" a gota era
o único elemento do botão, casava com as duas pontas e caía em cima da
palavra. Virou a classe `.lj-btn-gota-antes`.

### 2026-12-07 — A pele de Natal, o aviso de rolagem e o cartão volta a ser caixa

**Natal.** O site vai ao ar vestido de Natal, e o visual de hoje vira o
padrão do resto do ano. A pele troca a paleta (navy → verde pinheiro, coral →
vermelho, dourado nos detalhes), pendura uma guirlanda sob o cabeçalho, põe
azevinho no "Carinho" e transforma as formas do fundo: cruz em floco, disco
em estrela, anel em guirlanda, cápsula em bengala. Cai uma neve leve — 30
flocos pequenos e lentos, 16 no celular. Entra sozinha de 1º de novembro a
25 de dezembro (`JANELAS`, em `src/dados/tema.ts`) e se vê fora de época com
`?tema=natal`. **Não há componente novo de tema:** cada pele é token, enfeite
e troca de figura, em CSS; ver "Como uma pele é feita" na skill.

Dois cuidados de contraste que a pele trouxe: a estrela dourada opaca
cobria o título da faixa escura (no escuro, os enfeites ficam translúcidos),
e o bico vermelho da régua sobre o verde dava 2,1:1 (virou dourado).

**Aviso de rolagem no celular.** Uma gota com a seta para baixo, no canto,
2,4 s depois da entrada, só enquanto a página está no topo e o carrinho
vazio. O topo do celular foi desenhado para caber inteiro na primeira tela —
e foi justamente isso que escondeu que havia mais página embaixo.

**O cartão voltou a ser caixa.** A versão sem caixa da manhã deixava nome e
preço soltos, e as formas do fundo passavam atrás do preço; o halo da cor do
papel disfarçava, não resolvia. Agora é papel branco, aro de 2px e a foto
6px para dentro.

**Botões do herói:** a gota passou de 34px encostada no aro para 30px com
9px de folga. **"Carinho"** ficou com a letra branca, sobre um coral mais
fundo (4:1).

**Ícones próprios:** o usuário vai mandar o WhatsApp, o Instagram e o
logotipo horizontal. Os desenhados no código ficam até lá; onde cada arquivo
entra está em `apps/vitrine/public/marca/LEIA-ME.md`.

### 2026-12-07 — Peça de cor nunca passa por trás de texto

O usuário mandou o print do topo do catálogo no Natal: a guirlanda
verde-escura atrás de "Filtre por categoria, ocasião…", e a frase sumindo.
"Ainda tem elementos que atrapalham a visibilidade quando passam por baixo de
textos."

**Medido antes de mexer.** No tema padrão, no celular, as peças que passavam
atrás de texto eram todas areia ou palco — marca-d'água, com o texto acima de
4,5:1. A pele do Natal tinha quebrado isso ao desenhar toda guirlanda escura e
toda estrela dourada, ignorando que a peça era de fundo. No desktop apareceram
outras três: cruzes coral e navy a menos de 15px de uma frase, perto o bastante
para a flutuação as levar para baixo das letras.

**Duas regras:**

1. **O tom da peça vale na pele.** Peça de fundo vira enfeite claro no Natal
   (guirlanda verde-clara, floco e estrela pálidos), todos medidos para o
   texto mais claro seguir acima de 4,5:1.
2. **Peça de acento nunca chega perto de texto.** Como a posição é
   porcentagem e a peça anda, a garantia é medida na página
   (`GuardaDasFormas`): o lugar da peça, crescido do voo e do puxão do
   ponteiro, contra as linhas de texto. Se encostar, ela troca para o tom de
   fundo naquela largura — não some, e a composição do arranjo fica.

Por que não simplesmente esconder a peça perto do texto (como o `longe` faz no
celular): o `longe` é decidido à mão, em porcentagem, e falhou justamente nos
casos que ninguém previu. A medida pega qualquer largura e qualquer texto
novo.

### 2026-12-07 — A régua de promessas virou o caminho da peça

O usuário não achava que a faixa de promessas correndo embaixo do herói
fazia parte da identidade, e pediu ideias. Três problemas: letreiro correndo
é o recurso de qualquer tema de loja pronta; repetia a fita de avisos do topo,
que já reveza as mesmas frases; e texto andando é o que menos se lê no
celular. Foram propostos três caminhos — o fio com três paradas, três gotas
paradas, ou tirar e não pôr nada — e o usuário escolheu o primeiro.

**O que entrou:** o fio da tese ("a linha vira objeto") pendurado entre três
gotas marinho, as mesmas do herói. *Você escolhe → Imprimimos → Chega até
você*, com o fato que a faixa já dizia embaixo da primeira e da última
(nome, cor e tamanho; em todo o Brasil). Nada de promessa nova. A parada do
meio era "A gente imprime" e quebrava em duas linhas no celular; virou o nome
da marca, que já é o verbo. No mesmo dia o usuário cortou mais dois pedaços,
"depois do seu pedido" e "com rastreio": a do meio ficou só com o título.

**O vão de baixo imita o de cima.** O caminho não é `.lj-secao`, então as
categorias abriam com o respiro inteiro de seção (88px no desktop) somado aos
24 do caminho — 112px, o dobro do vão entre o herói e o fio. O usuário viu.
`.lj-caminho + .lj-secao` reduz o topo para 24px (32 do 640 em diante): o fio
fica a 56px do herói e a 56px das categorias, uma costura e não uma seção.
O aviso de rolagem, que é fixo na tela, saiu do meio dos dois no HTML.

**Movimento:** o fio se desenha uma vez, em velocidade constante — o bico
empurrando filamento —, e cada gota estoura quando a ponta chega nela. Só
dispara com 85% do caminho à vista, senão no celular terminava antes de
alguém rolar até ele. O site ficou com um loop a menos.

**Falha pega no caminho:** com `non-scaling-stroke` num SVG esticado, o
Chrome mede o tracejado em pixels de tela, e no desktop o fio parava a dois
terços. Como a altura é fixa, o traço fica em 2px sem esse recurso.

A seção "Do carrinho até a sua casa", mais abaixo na home, continua contando
o mesmo caminho em quatro passos, com detalhe. O fio é o resumo, ela é a
explicação.

## "O que você procura?" virou os nichos, com foto (2026-12-07)

O usuário perguntou se devia manter a seção. Ela fica: no celular é o primeiro
atalho para o catálogo depois do herói. O que mudou foi o formato e o
conteúdo.

**Formato.** Dez cápsulas com ícone liam como menu e não mostravam nada à
venda (e antes delas o disco com ícone foi lido como espaço de foto vazio). O
cartão de nicho é o cartão de produto sem preço nem botão, com a foto de uma
peça do nicho. A foto é escolhida sozinha por `capaDoNicho`
(`src/dados/nichos.ts`, com testes), então ninguém precisa decidir a imagem
de cada nicho. `Categoria.capa` fixa uma quando a automática passa a mensagem
errada: em Festa e lembrancinhas ela pegou o letreiro de mesa, cuja foto é um
"Deus é fiel", e o nicho lia como Religioso. Está fixada a lembrancinha da
turma.

**Conteúdo.** A Vitrine ainda tinha as dez categorias por tipo de objeto, e a
taxonomia do sistema é por nicho desde 2026-12-02. `produtos.json` passou a
usar os sete nichos (Decoração, Geek, Pet, Confeitaria, Festa e
lembrancinhas, Religioso, Brindes), com ids gerados pela mesma regra do
`paraSlug` do sistema, e cada produto foi para o nicho de quem compra. O tema
"Geek" saiu: os três produtos dele já estavam no nicho Geek, e o filtro
mostrava "Geek" duas vezes. **O seed da `025` no banco ainda cria as dez
categorias antigas e o tema Geek**; isso é do sistema e fica para quando a
Vitrine ligar no banco.

## Sem seção de pronta entrega (2026-12-07)

A home tinha "Sai hoje — Está impresso, conferido e embalado. É só escolher a
cor." O usuário não gostou das frases e, em seguida, tirou a seção inteira:
"quando eu tiver fazendo as vendas não quero ficar dando baixa aqui pra
vitrine". Uma seção que promete o que está na prateleira só é verdade se
alguém mantiver o estoque do site em dia, e ninguém vai. A frase também se
contradizia: peça já impressa já tem cor.

## O logotipo e os ícones de verdade (2026-12-07)

O usuário mandou o logotipo horizontal e os ícones do WhatsApp e do
Instagram. O horizontal é só a palavra "IMPRIMIMOS" com os três pingos, em
`#0700DD`, de uma cor só. Ele substituiu a imitação da palavra (Kanit com o
pingo em CSS, a decisão de 2026-11-30 na tabela acima, que fica revogada);
o selo redondo e o "3D" em texto continuam ao lado.

O desenho entra no HTML em vez de `<img>` para pintar com a cor de cada
superfície, e um teste compara o código com o arquivo. Os ícones do WhatsApp e
do Instagram são cheios, diferentes do traço de 2px do resto: são marcas de
outras empresas, e se reconhecem pelo desenho delas.

**No mesmo dia, o usuário simplificou a assinatura:** só o logotipo
horizontal no cabeçalho e no rodapé, sem o selo redondo e sem o "3D". E
mandou uma variação empilhada (`logo-m2`: o bico soltando o fio sobre
IMPRI/MIMOS), que fecha o rodapé ao lado da última linha, no lugar do ícone
do bico. Ela vai por máscara CSS, lida direto do arquivo, porque fica no fim
da página e não precisa estar no HTML para não piscar.

**E logo depois, o rodapé mudou de novo:** abre com o logo redondo
(`logo.svg`) no lugar do horizontal, e fecha só com a última frase,
centralizada, sem o `logo-m2`. O redondo vai por máscara, o que deixa as
listras do bico vazadas de verdade (o `logo-claro.svg` as trazia pintadas de
navy), e tem um disco da cor do rodapé atrás, porque a guirlanda do fundo
passava por dentro dele.

## Revenda em construção no lançamento (2026-12-07)

O usuário não vai abrir a revenda (atacado e consignação) no lançamento.
Tudo o que é dela fica no site, no estado "em construção", atrás de uma
constante só, `REVENDA_ABERTA` em `apps/vitrine/src/dados/revenda.ts`:

- menu e rodapé mantêm o link, com o selo **em breve** (âmbar sobre papel,
  vidro claro sobre a cor cheia);
- a chamada da home vira aviso, sem botão;
- `/revendedores` vira um aviso curto com saída para o catálogo, `noindex` e
  fora do mapa do site. A página completa continua escrita no mesmo arquivo;
- sai o que **prometia** revenda: a linha "temos preço de atacado" da ficha,
  o cartão "Quero revender" do contato e a resposta das dúvidas que
  mandava para a página de revendedores.

A primeira versão do aviso usava a metáfora "Ainda na impressora", com o
desenho do bico; o usuário recusou no mesmo dia. O aviso diz o que é.
Para abrir, troque a constante para `true`.

## Como funciona: o fio do carrinho até a casa, no herói (2026-12-07)

O herói do "Como funciona" passou por três versões no mesmo dia. O desenho do
bico imprimindo um domo foi recusado ("não gostei dessa"). A foto da caixa de
figurinhas que entrou no lugar também ("não quero foto, quero algo montado por
você"). O que ficou é `RotaAteCasa`: o próprio título da página, "Do carrinho
até a sua casa", desenhado.

- **Um fio, quatro paradas:** carrinho → WhatsApp → impressão → sua casa. Cada
  parada é uma gota com ícone e um rótulo em pílula de papel. Os ícones são os
  do site (a sacola, o WhatsApp, o bico e a `Casa`, nova, no mesmo traço).
- **A chegada é a única gota na cor de ação** e é 1,2× maior. É o fim da frase
  e o que o cliente quer.
- **O fio é um caminho SVG 100×100 esticado** (`preserveAspectRatio="none"`)
  com traço escalado de 0,6. As gotas são HTML posicionadas nas mesmas
  porcentagens, então não deformam com o palco. As tangentes são contínuas em
  cada parada, para o fio passar *pela* gota e não dobrar nela.
  `non-scaling-stroke` não serve aqui: no Chrome ele quebra o tracejado com
  `pathLength`, e é esse tracejado que desenha o fio na entrada.
- **A entrada copia o "caminho da peça" da home:** o fio se desenha em 1100ms e
  cada gota acende quando o fio chega nela. Acontece uma vez só. Com
  `prefers-reduced-motion`, aparece pronto.
- `role="img"` com a frase inteira no `aria-label`. Para o leitor de tela, o
  desenho é a frase.

O desenho do domo (`ArteHeroi`) saiu do código da loja: não tinha outro uso.

## Nossas cores: o leque de amostras, ao vivo do sistema (2026-12-07)

O usuário queria mostrar todas as cores cadastradas para produção, "não de
uma forma bem simples", e que funcionasse no celular, onde não existe hover.
Ele escolheu três coisas: uma seção na home, os dados vindos do sistema e um
leque de amostras.

- **Ao vivo, não à mão.** A view `cores_publicas` (migration `036`) lista os
  tons que têm **pelo menos um rolo ATIVO**. O rolo acaba e a cor sai sozinha
  do site, sem ninguém editar nada (é a regra de `vitrine-sem-baixa-manual`).
  Ela segue o padrão das views da `025`: só aparece com a loja publicada e só
  entrega campos de cliente (nome, grupo, cor da amostra). Sem marca, gramas,
  número de rolo ou preço.
- **O leque é a interação toda.** Arrasta para os lados, toca numa cartela, ou
  usa as setas e o teclado. A posição é contínua durante o arrasto, então as
  cartelas giram com o dedo, e o React só renderiza quando a cor escolhida
  muda. O embalo do arrasto tem teto de 6 cartelas, porque sem ele um gesto
  rápido jogava o leque na última cor. `touch-action: pan-y` deixa a página
  rolar na vertical por cima do leque.
- **Sem nome de material.** A primeira versão mostrava PLA, PETG e Silk em
  chips, e o usuário cortou: "cliente não sabe o que é PLA, PETG nem Silk".
  Agora as etiquetas falam do que se vê: "Com brilho" (só Silk), "Também com
  brilho" (Silk entre outros tipos), "Translúcida" e "Mais de uma cor". O tipo
  continua chegando da view, mas só serve para decidir o brilho. Um teste
  garante que nenhuma etiqueta diz o nome do material.
- **A amostra se parece com o filamento:** cor chapada; degradê quando o tom
  tem mais de uma cor; xadrez por trás quando é translúcida; reflexo quando tem
  brilho. A amostra grande ganha linhas de camada e se "imprime" de baixo para
  cima ao trocar de cor.
- **Sem botão de pedido.** A primeira versão tinha "Quero nessa cor" abrindo
  o WhatsApp com o nome da cor, e o usuário tirou. A seção mostra as cores,
  não vende. Saiu também a frase "As 39 cores que temos aqui agora…" embaixo
  do título: "Nossas cores" vai direto para o leque.
- **A seção é `relative`.** As peças decorativas do fim da seção de cima
  descem de propósito até a seguinte, para passar *por baixo* dela. Esta era
  a única seção sem posicionamento, então pintava antes, e a cápsula (com
  listras de bengala no Natal) aparecia *por cima* do "Nossas cores".
- **O leque isola a própria pilha** (`isolation: isolate`). As cartelas usam
  `z-index` de até 100, e o rebite usa 200, para a do meio ficar por cima.
  Fora de um contexto próprio, esses números disputavam com o 30 do cabeçalho
  fixo, e o leque passava por cima dele ao rolar (2026-12-08).
- **Falhou, some.** Sem as variáveis de ambiente, sem a migration ou sem
  resposta em 5s, a seção não aparece. O resto da home fica igual. Em
  `next dev` sem variáveis, entra uma amostra tirada da planilha
  (`cores-desenvolvimento.json`). A lista é renovada a cada 10 minutos.

## O cartão do link no WhatsApp: o logo (2026-12-07)

O link da loja colado no WhatsApp chegava sem figura, porque o site não tinha
imagem de compartilhamento. O usuário pediu o logo. Entrou
`app/opengraph-image.tsx`, com 1200×630: o logo redondo em creme sobre o navy,
o mesmo par do rodapé, lido do mesmo `public/marca/logo.svg`.

- **Centralizado.** O WhatsApp mostra o cartão pequeno recortado no quadrado
  do meio, e o logo precisa caber inteiro no grande e no pequeno.
- **Sem texto.** O logo já diz "IMPRIMIMOS", e o título e a descrição vêm
  escritos embaixo da imagem.
- **Gerado no build**, uma vez. Não custa nada por acesso.
- **A ficha do produto repassa a imagem à mão.** O `openGraph` dela, com nome
  e preço, substitui o do layout inteiro, e sem a linha `images` o link do
  produto continuava sem figura. Uma foto do produto no cartão seria melhor,
  mas as fotos são `.webp`, que o WhatsApp não mostra com garantia.
- **O WhatsApp guarda a prévia de cada endereço.** Um link que já foi colado
  antes pode continuar sem figura por um tempo. Um link novo, ou com `?v=1`
  no fim, mostra na hora.
- De passagem: o título dizia "carinho impresso em 3d". Agora só a primeira
  letra do lema vira minúscula.

## O selo de desconto encaixa no canto da foto (2026-12-07)

O selo era uma etiqueta com 6px de raio, solta a 8px de um canto de 28px. O
usuário notou: "os arredondamentos não se conversam, é como se fosse 2 estilos
de layout diferentes". Agora ele encosta por dentro do aro, e o canto de cima
é o mesmo arco da janela da foto: concêntrico, o raio de fora menos o aro. As
duas bordas que tocam o aro ficam retas, e só a ponta solta arredonda.

- **Ficha:** moldura de 28px com aro de 4px, então o canto do selo é de 24px.
  O selo é maior que o do cartão, para não sumir numa foto de 600px.
- **Cartão:** a foto é uma janela de 8px (14px do cartão menos 6px de
  respiro), e o selo usa os mesmos 8px.
- Quem tem selo declara `--selo-dentro` (o aro) e `--selo-canto` (o raio). Um
  lugar novo com selo só precisa dizer essas duas medidas.
- O selo perdeu a sombra. Encaixado, ele é parte da moldura, e sombra o faria
  flutuar de novo.
- **Também em 2026-12-07:** todo botão ganhou a mãozinha (`cursor: pointer`)
  numa regra só, na camada base. O Tailwind 4 tirou o pointer dos botões, e
  só os componentes que lembraram de pôr o seu ficaram com ele.

## O catálogo da Vitrine lê o banco, atrás de uma chave (2026-12-07)

A Vitrine lê as quatro views públicas da `025` — produtos, seções,
categorias e ocasiões — quando `CATALOGO_DO_BANCO=1`. Sem a variável, o
site continua no `produtos.json`. A chave existe porque o código ficou
pronto antes dos produtos: ligar o banco com o cadastro vazio poria no ar
uma loja sem nada à venda.

- **Uma foto por produto.** O cadastro guarda uma (`modelo.foto_url`, no
  bucket público). A galeria e o vídeo continuam no código, para quando o
  cadastro tiver mais de uma.
- **Sem cor por produto.** A ficha mostra "Outras cores sob consulta" sem o
  seletor; o leque "Nossas cores" da home é quem mostra o que há.
- **O herói são os destaques com foto**, até seis. No JSON era uma lista
  escolhida à mão; no sistema, marcar "destaque" já é essa escolha.
- **Seção sem peça escolhida puxa as do filtro dela**, até doze. Criar
  "Natal" com o filtro certo e esquecer de povoar daria uma seção que some da
  home sem explicação.
- **Campo vazio some, não aparece em branco.** Sem prazo, a ficha não
  mostra a linha "Prazo de produção"; sem categoria, a migalha e os
  "parentes" somem.
- **A falha do catálogo quebra; a das cores não.** O leque é um enfeite, e
  some sozinho. O catálogo é a loja: no build, o deploy falha e o site
  anterior fica no ar; na renovação, o Next mantém a última página boa.
- **O catálogo desce por props.** Antes os componentes importavam a lista
  de `loja.ts`, que ia inteira para o JavaScript do navegador em toda
  página. Agora cada página carrega no servidor e passa só o que usa.

## A gaveta segue o dedo, e o pé saiu da rolagem (2026-12-08)

O usuário pediu duas coisas na gaveta dos filtros: uma abertura melhor, e
que ela descesse junto ao ser puxada para baixo. E apontou um vão atrás do
botão "Ver N produtos" por onde se via o fundo.

- **O vão vinha do `sticky`.** O pé era `sticky` dentro da própria caixa que
  rolava, e a caixa tinha margem interna embaixo. O `sticky` gruda na borda
  da margem, não na da caixa, e os chips passavam rolando pela faixa abaixo
  do botão. Agora a gaveta tem três partes, e **só a do meio rola**. O topo
  (puxador, título, X) e o pé (o botão que conclui) ficam fora da rolagem.
  Um fio separa o pé do que passa por baixo.
- **Ela segue o dedo.** Puxar pelo topo sempre arrasta. Puxar pelo conteúdo
  arrasta quando a lista já está no começo, como as folhas do iPhone. O véu
  clareia na mesma medida. Ao soltar, ela fecha se passou de 30% da altura
  (no máximo 140px) ou se o gesto foi um peteleco; perto disso, volta.
  Começar puxando para cima é rolar a lista. Campo de texto fica com o gesto
  dele.
- **Sobe e desce animada.** Ela sobe em 300ms na curva da página (arranca
  rápido e assenta devagar) e desce em 240ms. Antes ela sumia de uma vez ao
  fechar. A descida parte de onde o dedo soltou, sem salto.
- **Uma gaveta só, `Gaveta`, para os filtros e o carrinho.** Ela também
  fecha no Esc e devolve o foco a quem a abriu. Mora no `.loja` por portal:
  a dos filtros nascia dentro de uma seção com `isolation`, e o véu ficava
  por baixo do cabeçalho fixo, que continuava clicável.
- **De passagem: o X das duas gavetas estava quase invisível.**
  `.lj-icone-botao` pinta com a tinta clara do cabeçalho escuro; dentro da
  gaveta ele agora usa a tinta do texto.
- O arrasto é de toque. No mouse, o X, o véu e o Esc fecham.


## Fim da ficha: "Outros modelos" e "Veja também" (2026-12-08)

O usuário tem vários modelos do mesmo produto (presépios) e kits cujas peças
também saem avulsas. Sem variação no sistema, cada modelo é um cadastro no
padrão `Nome base — variação`, e o fim da ficha passou a usar isso.

- **"Outros modelos" vem primeiro.** São os produtos com o mesmo nome base
  ("Presépio — …"), até 8. Quem abre um presépio está escolhendo presépio.
  O separador vale com travessão, meia-risca ou hífen, desde que tenha
  espaço dos dois lados: no celular o travessão vira hífen, e sem a exigência
  do espaço "Porta-retrato" viraria o produto "Porta".
- **"Veja também" é por afinidade, não por categoria.** Mesma categoria e
  mesma ocasião valem 2 pontos cada; mesmo tema, 1. Entram os 4 de mais
  pontos, e no empate vale a ordem do catálogo. A ocasião pesa igual à
  categoria porque é ela que junta o kit às peças avulsas, que costumam
  morar em categorias diferentes.
- **Antes**, o bloco mostrava os 4 primeiros da mesma categoria em ordem
  alfabética. Num nicho grande, quem abria um presépio via "Anjo" e "Bíblia",
  e os outros presépios nunca apareciam.
- **O título antigo dizia "Quem viu esta também olhou"**, e a Vitrine não
  registra o que ninguém viu. Virou "Veja também", que não promete nada.
- A conta mora em `src/dados/parentes.ts`, pura e com testes.

## Várias fotos por produto (2026-12-08)

O usuário pediu mais de uma foto no mesmo produto. O caso que puxou o pedido
é o kit com a árvore à escolha: um produto só, com uma foto para cada árvore,
e o cliente diz qual quer na observação do carrinho.

- **No sistema, a galeria fica no lugar da foto única**, na página do
  produto. Cada miniatura tem quatro botões embaixo: andar para a esquerda,
  virar capa, andar para a direita e remover. Cada toque grava na hora, sem
  botão de salvar, e a tela muda antes de o servidor responder. Clicar na
  foto abre o `VisualizadorImagem`.
- **O limite é de 8 fotos.** A galeria da Vitrine mostra as miniaturas numa
  fileira, e oito já rolam no celular. Um kit com três ou quatro opções cabe
  com folga.
- **A foto é reduzida no navegador** (lado maior em 1200px, WebP) antes de
  subir. O Safari não gera WebP, então nele a foto sai em JPEG. O fundo é
  pintado de branco, para um PNG transparente não virar JPEG de fundo preto.
- **Cada arquivo ganha um nome único.** O upload antigo regravava sempre
  `<produto>/foto.<ext>`, e a foto trocada podia continuar aparecendo pelo
  cache.
- **Remover apaga o arquivo do bucket.** A linha fica (soft delete), o
  arquivo não: foto removida que continua no ar pelo endereço não está
  removida.
- **A capa é derivada.** `modelo.foto_url` é copiada da primeira foto por um
  gatilho (037), então esteira, portal e aviso de produto incompleto
  continuam lendo a mesma coluna.
- Sem a 037, a página do produto abre com a foto única de antes e um aviso.
- **No site, a galeria vem de uma view à parte**, a `fotos_publicas`, e não
  de uma coluna nova na `catalogo_publico`. Coluna nova quebraria rodar a
  025 de novo (`CREATE OR REPLACE VIEW` não tira coluna), e a Vitrine lê a
  galeria sem exigir: se a view falhar, cada produto fica com a capa e a
  loja continua no ar.

## O cartão mostra só a exceção (2026-12-20)

**Decisão do usuário.** "Sob encomenda" e "Sob consulta" em todos os cartões
ocupavam mais espaço e chamavam mais atenção que o nome do produto. Quase
tudo é feito sob encomenda e a maior parte não vai ter preço no site — o
projeto é vitrine e catálogo, e o preço entra só nos mais pedidos.

- **Selo de entrega só na exceção** (pronta entrega, em produção), no cartão
  e na ficha. "Sob encomenda" é dito uma vez, na fita do topo ("Tudo feito
  sob encomenda, do seu jeito"), e na ficha técnica ("Entrega").
- **Sem preço, sem linha de preço** no cartão e na nota da foto do herói. Na
  ficha, uma frase discreta embaixo do botão: "O valor a gente combina no
  WhatsApp, junto com o pedido". O carrinho e a mensagem continuam dizendo
  "sob consulta", porque ali é o resumo do pedido.
- Os textos que prometiam preço em tudo ("Todo produto tem o preço fechado
  aqui no site") foram reescritos.
- **Recusado:** trocar "Sob consulta" por "Personalizável". Quase tudo é
  personalizável, e seria o mesmo ruído com outra palavra.
- **"Personalizável: Não" saiu da ficha técnica** (mesmo dia): a linha só
  aparece quando a peça é personalizável. "Não" soava como porta fechada, e
  quase toda peça aceita outra cor ou outro tamanho. O bloco
  "Personalização" continua dizendo isso a quem abre a ficha.

## Destaque e foto do nicho escolhidos no sistema (2026-12-20)

- O destaque da página inicial ganhou uma **estrela na linha** de *Produtos
  no site* e o nome "Destaque na página inicial" no painel. O usuário não o
  achou: ele só existia dentro do lápis, com outro nome.
- A foto de cada nicho em "O que você procura?" se escolhe em *Categorias e
  tags*, **vendo as fotos** (migration 041, view `capas_publicas`). Sem
  escolha, continua o automático. Foi preciso separar as duas coisas: o
  único jeito de mudar a foto do nicho era marcar um destaque, que também
  leva o produto para o topo da página inicial.
- A lista de *Produtos no site* ganhou filtros por categoria, ocasião ou
  tema, prazo, preço e destaques (`@/modules/vitrine/filtro-produtos`).

## Um tema para cada seção da página inicial (2026-12-20)

**Pedido do usuário**: as seções novas (confeitaria, brindes,
personalizados) não podiam ser todas o mesmo azul. O tema, que era só da
época, passou a ter também os nichos (migration 042):

| Tema | Capa | Traço e desenho |
|---|---|---|
| `confeitaria` | framboesa `#8a1f52` | rosa-glacê, um cupcake |
| `negocios` | grafite `#27313f` | dourado, uma caixa de presente |
| `personalizado` | petróleo `#0e4a55` | água, um coração |

- As cores ficam longe das capas que podem ser vizinhas: navy (ano todo),
  vermelho (Natal), âmbar (professores) e violeta (fé). O grafite com
  dourado é o "presente de empresa"; a framboesa é a cor do doce.
- O desenho segue a regra das outras quatro figuras: uma linha só, traço de
  2,5, que se desenha uma vez quando a capa entra na tela.
- Os temas de nicho não têm janela no calendário: `?tema=confeitaria`
  pré-visualiza, mas nenhum dia do ano veste o site inteiro com eles.
