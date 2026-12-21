---
name: design-vitrine
description: Regras de design, layout e microinterações do SITE DE VENDAS (Vitrine) da Imprimimos 3D (apps/vitrine) na direção escolhida "Fio, forma e volume": páginas públicas, seções com capas divisórias, cartões de produto, busca, filtros, carrinho e temas sazonais. Use sempre que mexer em apps/vitrine ou em qualquer tela pública de venda. NÃO use para o sistema interno (use design-sistema).
---

# Design da Vitrine – Imprimimos 3D

## Estado atual: direção escolhida

A exploração acabou. Em 2026-11-28 o usuário escolheu, entre oito amostras, a
**junção de Minimalista divertido + Formas orgânicas + Playful 3D**. A
implementação de referência é o próprio site: `apps/vitrine/src/app/(loja)/`
e `apps/vitrine/src/componentes/loja/`, com os tokens em
`apps/vitrine/src/app/loja.css`.

As oito amostras continuam em `/amostras` como registro da comparação, com o
catálogo congelado em `src/dados/amostras.json`. **Não evolua as amostras** e
não misture o catálogo delas com o da loja (`src/dados/produtos.json` via
`src/dados/loja.ts`).

## A tese: a linha vira objeto

Não é um apanhado das três direções — é o que as três já diziam separadas, e
é literalmente como a peça é feita. **A ordem importa: fio → forma → volume**,
que é a ordem da impressora.

1. **FIO** (da Minimalista). Tudo é a mesma linha de 2px: ícone, peça do herói,
   elo entre seções, figura da época. Todo traço usa `vector-effect:
   non-scaling-stroke` — 2px em 360px e 2px em 1440px. Sem isso a linha engorda
   com a tela e a assinatura some no desktop.
2. **FORMA** (da Orgânica). A curva mora no DESENHO — silhueta da capa, fio
   que costura as seções, contorno da peça — e no papel levemente quente
   (`#f4f2ef`). É a mão do casal, e é o que faz uma data religiosa caber sem
   freio. **Não mora mais no canto da caixa:** a escala era 12/18/24/32px e
   ficou 6/8/12/14/20px (2026-11-30). Cartão de 24px e botão em cápsula leem
   como brinquedo, e a moldura macia disputava maciez com a peça, que é o
   assunto. Cápsula (999px) agora só para disco ou barra — o `+`, o passo
   numerado, a bolinha de cor, o contador, o puxador da gaveta. O que carrega
   texto usa a escala.
3. **VOLUME** (da Playful 3D). O que a linha fecha ganha corpo. **Luz única,
   de cima e da esquerda, em toda a página:** topo claro (`--lj-brilho`),
   sombra caindo para baixo e para a direita (`--lj-relevo`), e o toque afunda
   a peça (`translateY(2px) scale(.985)`).

Nenhum componente inventa a própria luz nem o próprio raio. Se inventar, a
página vira colagem.

## Voz

**O lugar é a casa, não um estabelecimento.** São duas pessoas imprimindo em
casa, e nenhum texto chama o lugar de marcenaria, fábrica ou coisa parecida. A
palavra que a primeira versão do site usava foi vetada pelo usuário em
2026-12-20, no código e na documentação, e
`tests/unit/sem-palavra-vetada.test.ts` quebra se ela voltar. O sentido
("feito aqui, sob demanda") fica.

**O lema é "Carinho impresso em 3D"** (`MARCA.lema`, em `@imprimimos/tokens`),
e é ele que assina o rodapé. Frase inventada no lugar dele já custou uma
correção: "Impresso, conferido e embalado por nós dois" descrevia o processo,
não a marca.

**NADA DE VOCABULÁRIO TÉCNICO DE IMPRESSÃO 3D** (usuário, 2026-12-06). Saem
"filamento", "PLA", "plástico", "1,75 mm", "camada de 0,2 mm" e o resto do
jargão. Dois motivos, e o segundo é o que pesa:

1. Quem compra um presente não sabe o que é filamento, e não vai pesquisar.
2. Nomear a matéria-prima pelo termo técnico empurra a leitura exatamente para
   a desconfiança que a impressão 3D já carrega de fábrica — "isso é de
   plástico, deve quebrar". Quem vende peça pronta fala da peça pronta.

**Vale também para o tipo do material.** Os chips "PLA / PETG / Silk" do leque
de cores foram cortados no mesmo dia em que entraram (2026-12-07): "cliente não
sabe o que é PLA, PETG nem Silk". Fala-se do que se vê: "Com brilho",
"Translúcida", "Mais de uma cor" (`etiquetasDaCor` em `src/dados/cores.ts`,
com um teste que barra o nome do material).

A informação de cuidado (calor, micro-ondas, lava-louças) FICA: ela é útil e
honesta. O que muda é a ordem — a confiança na frente ("rígidas e feitas para
o uso do dia a dia"), a ressalva depois. "Material" na ficha é "Rígido, de
origem vegetal", que é verdade e é um argumento.

"Impressora", "impresso" e "impressão 3D" continuam: é o nome do negócio.

Texto curto. Uma frase diz uma coisa. Onde couber cortar metade sem perder
informação, corte: o cliente está no celular, vindo do Instagram, decidindo em
segundos.

## Prioridade máxima: celular

**O layout mobile é a prioridade número um.** A maioria dos visitantes chega
pelo Instagram e pelo WhatsApp, no celular. Toda tela é desenhada, construída e
avaliada **primeiro em 390px** (com teste em 360px); o desktop é adaptação.

- **Zona do polegar:** `.lj-barra` fixa embaixo com o resumo do carrinho e o
  botão de pedir — e **só aparece quando há item no carrinho**; barra vazia é
  60px roubados de quem está olhando produto.
- **Alvos de toque de 44×44px no mínimo.** Confira com o script de auditoria
  (abaixo), não a olho: o erro mais comum é uma regra de rodapé ou de campo
  ganhando por especificidade e derrubando um `min-height`.
- **Gestos:** carrossel `.lj-trilho` com `scroll-snap`, cartão de 170px para o
  terceiro espiar na borda — é o convite para arrastar, sem seta nem texto.
- **Leitura:** corpo nunca abaixo de 16px; campo de busca em 16px (abaixo
  disso o iOS dá zoom ao focar).
- **Peso no 4G:** composições SVG, nunca imagem de banco. Nada de `motion` na
  Vitrine: as microinterações são CSS (a amostra Retropop usou e ficou 50 kB
  mais pesada que as outras sete, sem ganho visível).
- **Avaliação:** toda revisão e todo screenshot começa pelo celular.

## Cor

**A paleta mudou em 2026-12-06**, por escolha do usuário a partir de seis
referências (Cardume, Kvarto, Padel Fuel, Ravlo, Fotaro, Repalo), em três
papéis:

| | Token | Papel |
|---|---|---|
| Primária | `--lj-navy` `#002941` | Superfície cheia **e** tinta. É o que faz a página parecer da marca sem precisar pintá-la. |
| Secundária | `--lj-bancada` `#f4efe6` | Branco vela. Papel quente: cinza frio ao lado do navy puxa para "produto de tecnologia", e peça impressa é plástico colorido, que sobre cinza frio fica encardido. |
| Terciária | `--lj-acao` `#ff5c35` | Coral, em ~10% da área. Complemento do navy: grita com pouquíssima área. |

O azul antigo (`#1E56D6`) e o par azul-noite/ouro de 2026-12-04 **saíram**. A
`globals.css` ainda define `--color-marca` com o azul antigo porque as oito
amostras de `/amostras` dependem dele e estão congeladas — por isso a pele
neutra da loja é redefinida em `loja.css` com a classe repetida
(`.loja.loja[data-tema="neutro"]`), para ganhar especificidade sem depender da
ordem em que o Next junta as duas folhas.


| Papel | Token | Regra |
|---|---|---|
| Ação | `--lj-acao` (`#ff5c35`, coral) | Botão, contador, `+` do cartão, selo. **Só preenchimento.** A tinta por cima é `--lj-acao-tinta`. |
| Tinta e ênfase | `--lj-navy` / `--lj-tinta` (`#002941`) | Todo texto, todo ícone, todo traço sobre papel claro — inclusive link e foco. |
| Superfície cheia | `--tema-capa` + `--tema-capa-tinta` + `--tema-capa-traco` | Capa de seção, rodapé, bloco de revendedores. No ano todo é o azul da marca; na época, a cor da época. |
| Época sobre papel | `--tema-destaque` | Elo do fio, sublinhado de link, selo. **Não serve dentro da capa** — ali a cor da época é o fundo, e o destaque some nele; use `--tema-capa-traco`. |
| Fio de borda | `--lj-linha` (borda de uma coisa), `--lj-linha-fraca` (separador DENTRO de um bloco: as duas linhas do cabeçalho) | Nasceram dois `color-mix` soltos com porcentagens diferentes antes de o token existir. |
| Papel/bancada | `--lj-papel`, `--lj-bancada` | Branco no cartão, quente na bancada. Branco puro no fundo fica de laboratório. |
| Promoção | `--lj-promo` (`#b42318`) | Selo de desconto e preço riscado. |

**A REGRA QUE NÃO PODE SER QUEBRADA: o coral preenche, o navy escreve.**

O coral não alcança 4,5:1 com branco por cima (2,9:1) nem 3:1 como traço sobre
a bancada (2,6:1). Ele vive em botão, disco, contador e selo, com
`--lj-acao-tinta` (`#2b0a00`) por cima. Onde a cor precisa **escrever** ou
**desenhar** sobre papel claro, é `--lj-navy`. É o mesmo par que o sistema
aprendeu com o âmbar (`--color-warning` / `--color-warning-ink`), e pela mesma
conta — só que aqui o erro é mais fácil de cometer, porque coral sobre creme
*parece* legível num monitor bom.

Ênfase não é trocar a cor do texto: é o navy com **sublinhado coral**, ou um
ponto coral ao lado. É o que Ravlo e Fotaro fazem.

**O selo de promoção é CORAL** — e esta regra já foi ao contrário. Ele chegou
a ser navy, pelo argumento de que o cartão teria duas coisas quentes brigando
(o "−20%" num canto e o "+" no outro). Visto na tela, não se sustentou: num
cartão que escreve tudo em navy, o selo navy vira mais um retângulo escuro e
some. Desconto é a informação que mais muda uma decisão na grade. A briga com
o `+` se resolve por posição e tamanho — selo pequeno em cima à esquerda,
disco de 44px embaixo à direita —, não por cor. A tinta por cima é
`--lj-promo-tinta` (= `--lj-acao-tinta`): creme sobre coral dá 2,9:1.

**Cartão de produto NUNCA ganha fundo colorido.** A peça é o assunto, e cor
atrás dela briga com a cor da peça.

**O anel de foco tem cor própria** (`--lj-foco`), navy sobre papel e vela
dentro de superfície cheia. O `globals.css` desenha `:focus-visible` com
`--tema-destaque`, que é a cor da ÉPOCA — em dezembro o campo de busca acendia
verde. Foco é sinal de interface: muda com o calendário e a pessoa reaprende a
reconhecê-lo a cada estação.

**O item do menu do topo se marca com um fio, não com um bloco.** Ele precisa
de 44px de alvo e a faixa de navegação tem 44px de altura — então o retângulo
de hover ia de borda a borda, sem folga. O sublinhado coral que cresce mantém
o alvo e fala a mesma língua do `.lj-elo` do corpo da página.

Tema sazonal é **pele**: `data-tema="natal|professores|religioso|neutro"`.
Desde a migration 042 há também os **temas de nicho**, `confeitaria`
(framboesa, cupcake), `negocios` (grafite e dourado, caixa de presente) e
`personalizado` (petróleo, coração): cada seção da página inicial tem o
seu, a pedido do usuário (2026-12-20). Eles não têm janela no calendário,
vestem só a capa da própria seção e moram em `loja.css`, não no
`globals.css` das amostras. Tema novo pede quatro coisas juntas: a cor em
`loja.css` (branco ≥ 4,5:1 sobre a capa, traço ≥ 3:1), o desenho em
`FIGURAS` (`arte.tsx`), as duas listas (`tema.ts` e `estrutura.ts`) e uma
migration com o CHECK novo.
Tipografia, grade e componentes nunca mudam com a época. **Nunca** faça
`--x: var(--tema-destaque)` num alias: o valor congela e o `data-tema`
aninhado para de funcionar.

A pele é vestida **no site inteiro** por `src/dados/tema.ts` (função pura, com
testes), aplicada por um script síncrono no layout da loja — o site é estático,
e decidir no servidor congelaria a data do build. Uma seção pode ter o seu
`data-tema` próprio, e aí ela mantém a cor dela dentro da pele global.
`?tema=natal` pré-visualiza fora de época; valor inventado cai no calendário.

### Como uma pele é feita (o Natal como modelo)

Uma pele são **três blocos de CSS** em `loja.css`, e nenhum componente novo:

1. **Tokens** (fora da camada, logo antes de `@layer components`):
   `.loja.loja[data-tema="natal"]` redefine os nomes que o site já lê —
   `--lj-navy` vira verde pinheiro, `--lj-acao` vira vermelho, e entram os
   tons da época (`--lj-natal-ouro`, `-gelo`, `-folha`). O seletor dobrado
   vence o `.loja` dos tokens sem `!important`.
2. **Enfeites** (dentro da camada, no fim): guirlanda sob o cabeçalho
   (`.lj-topo::after`, um SVG de 240×28 em `repeat-x`), faixa de avisos
   vermelha, azevinho no "Carinho".
3. **As formas do fundo trocam de figura, não de lugar**: a cruz vira floco,
   o disco vira estrela, o anel vira guirlanda e a cápsula ganha listras de
   bengala. Floco e estrela são `mask` sobre o próprio corpo, então a cor
   continua vindo de um token. Arranjo, movimento, ímã e o teste de colisão
   são os mesmos.

**O tom da peça vale na pele.** A peça de fundo (areia, palco) vira enfeite
CLARO — guirlanda verde-clara, floco e estrela pálidos, listra rosada —, porque
é ela que pode passar atrás de uma frase. A primeira versão desenhava toda
guirlanda verde-escura, e a do topo do catálogo apagou "Filtre por
categoria…". A cor forte fica para as peças de acento.

**Sobre o escuro, enfeite fica translúcido.** A estrela dourada opaca cobria o
título da faixa navy; ali floco e estrela vão a 30% e o anel a 45%.

**Vermelho não escreve sobre verde** (2,1:1). Onde o coral for ícone sobre o
navy, no Natal ele vira dourado (7,7:1).

**Neve** (`Neve`, `.lj-neve`): 30 flocos (16 no celular) de 2 a 6px, posições
sorteadas com semente fixa para o servidor e o cliente concordarem, caindo
devagar (11 a 24 s) numa camada fixa que não recebe toque. Só `translate`
anima. É uma exceção à regra do loop, pedida "bem leve, para não poluir";
com `prefers-reduced-motion` ela não existe.

### Peça de cor nunca passa por trás de texto

Toda peça tem um tom (`data-tom`, de `tomDaPeca`): **fundo** (areia, palco),
que pode passar atrás de uma frase porque `--lj-suave` continua acima de 4,5:1
sobre ela, e **acento** (coral, navy, os enfeites fortes do Natal), que não
pode — coral sob o texto cinza dá 2:1.

Isso não se garante no arranjo: as posições são porcentagens e as peças
andam (voo de 22px, puxão de 30px do ponteiro). Então se mede na página:
`GuardaDasFormas` (`formas-guarda.tsx`) pega cada acento do papel, cresce o
lugar dele pelo alcance (`alcanceDaPeca`) e compara com as linhas de texto. Se
encostar, a peça ganha `data-perto` e a folha a pinta no tom de fundo, naquela
largura. Texto com chão próprio (cartão, botão, capa) não conta — a peça passa
por baixo do fundo dele. A faixa navy e o rodapé ficam de fora: ali as peças
já são vidro.

Consequência para arranjo novo: **peça grande (100px ou mais) no papel é de
tom de fundo** — há teste. Uma grande de cor seria rebaixada quase sempre, e o
arranjo mentiria sobre a cor dela.

**Para uma época nova:** a janela entra em `JANELAS` (`src/dados/tema.ts`), o
nome em `TEMAS`, e a pele nos três blocos acima. O tema padrão (`neutro`) não
tem bloco nenhum — é o site como ele é.

## Tipografia

**A fonte da marca é a KANIT** — é a do logotipo, e desde 2026-11-30 é a do
site. Geométrica, levemente condensada: cabe mais nome de produto por linha no
celular e, nos tamanhos grandes, tem precisão em vez de calor.

- **Kanit** nos títulos (`h1`–`h3`, `.lj-display`), **na assinatura**, no
  **nome do produto** e no **preço**. Peso 500 nos títulos; 700 só na
  assinatura e no preço, que são os dois lugares onde a marca bate o pé.
  Tracking `-0.02em` nos títulos (ela nasce solta no corpo grande) e `-0.032em`
  no herói.
- **Hanken Grotesk** no corpo, nos botões e em toda a interface densa.
- **Dois pesos da display, quatro do corpo.** Cada peso é um arquivo a mais no
  4G, e a hierarquia aqui se faz por tamanho e espaço.
- **Caixa alta pede tracking POSITIVO** (`.lj-olho`). O
  negativo é para minúscula, onde as letras já se encaixam; em caixa alta ele
  empasta as hastes, e a Kanit empasta antes das outras por ser condensada.

**Saiu a Fraunces** (era a display até 2026-11-29): serifa variável com SOFT e
WONK abertos, de propósito mole e torta. Com o pedido de um ar mais premium e
menos arredondado ela virou a peça que puxava para o outro lado — e, ao lado
da Kanit, seria uma terceira família. A amostra `/amostras/organica` continua
com ela, porque amostra é registro e não evolui.

### A assinatura: só o logotipo horizontal

Desde 2026-12-07 a assinatura do cabeçalho é **só o logotipo horizontal**
que o usuário mandou (`public/marca/logo-horizontal.svg`): sem o
selo redondo e sem o "3D" em texto, que ele pediu para tirar. Antes disso a
palavra era Kanit com o pingo desenhado em CSS, uma imitação — que saiu.

- **O desenho entra no HTML** (`LOGOTIPO`, em `logotipo-dados.ts`), não por
  `<img>`: só assim ele pinta com `currentColor` — branco vela no cabeçalho,
  creme no Natal, translúcido no rodapé. O arquivo é azul `#0700DD`.
- **`logotipo.test.ts` compara o código com o arquivo.** Trocou o logo em
  `public/marca/` e esqueceu o código, o `verify` quebra.
- **1,5em de altura**: 27px no cabeçalho. A caixa inclui os pingos, e a
  linha centraliza a caixa inteira, não só as letras.
- O nome inteiro entra uma vez em `sr-only`; o desenho é `aria-hidden`.
- **O rodapé abre com o logo redondo** (`logo.svg`, 88px) por **máscara CSS**
  com `currentColor`: mora no fim da página, então não precisa estar no HTML,
  e trocar o arquivo troca o site. Ele tem **chão próprio** (`.lj-logo-chao`,
  um disco da cor do rodapé): o miolo é vazado, e a guirlanda do fundo
  passava por dentro do desenho.
- **O rodapé fecha só com a última frase, centralizada**, abaixo de um fio.

**Os ícones do WhatsApp e do Instagram** também são os desenhos do usuário,
cheios, e não o traço de 2px dos outros ícones: marca de terceiro se
reconhece pelo desenho dela. A caixa deles tem folga (o desenho ocupa 78%)
para um ícone cheio não pesar o dobro dos de traço ao lado.

## Estrutura do site

```
/                    home: herói, caminho da peça, nichos, seções da época,
                     nossas cores (leque, ao vivo de `cores_publicas`; some
                     se a leitura falhar), como funciona, revendedores,
                     dúvidas, favoritos
/produtos            catálogo com busca, filtros e ordem (estado espelhado na URL)
/produto/[id]        ficha: peça, selo de entrega, cor, carrinho, ficha técnica;
                     embaixo, os detalhes e, ao lado deles, "Nossas cores":
                     o leque compacto (`LequeDeCores compacto`), só o leque e
                     o nome da cor do meio, sem instrução nem setas
/como-funciona       herói desenhado (`RotaAteCasa`: o fio do carrinho até a
                     casa), os 4 passos, os 3 estados de entrega, como a
                     peça é feita
/revendedores        atacado × consignação, como começar, peças de giro
                     — FECHADA no lançamento: aviso "em construção" enquanto
                     `REVENDA_ABERTA` (`src/dados/revenda.ts`) for false
/contato             4 assuntos que abrem o WhatsApp com a mensagem pronta
/amostras            as 8 direções comparadas (congelado)
```

### O topo: fita, cabeçalho em duas linhas, caminho da peça

- **Fita escura** (`.lj-aviso`, `AvisoTopo`) acima de tudo, com três avisos que
  se revezam: entrega para todo o Brasil, prazo da pronta entrega, cor e nome.
  São as três perguntas que vêm antes do preço — ditas ali, saem da página.
  Preto **quente** (`#14110e`), não `--lj-tinta` (azulada, que ao lado do papel
  quente parece de outro site). **Rola junto**: só o cabeçalho gruda, porque
  uma fita fixa come 34px de todas as telas.
- **Cabeçalho em duas linhas no desktop** (≥900px): em cima marca, busca
  centralizada e carrinho; embaixo, só a navegação, separada por um fio. Numa
  linha só eram sete coisas disputando espaço. No celular continua uma linha,
  porque lá a navegação mora na gaveta. O ponto de corte da segunda linha e o
  do botão de hambúrguer **têm de ser o mesmo** (900px), senão aparecem juntos
  ou somem juntos numa faixa de larguras.
- **Caminho da peça** (`.lj-caminho`, `CaminhoDaPeca`) logo abaixo do herói:
  o FIO pendurado entre três gotas marinho — *Você escolhe* (nome, cor e
  tamanho) → *Imprimimos* → *Chega até você* (em todo o Brasil). As
  categorias logo abaixo abrem com respiro curto (`.lj-caminho + .lj-secao`),
  para o fio ficar à mesma distância do herói e delas. O fio se desenha uma vez, em velocidade constante,
  quando 85% do caminho está à vista, e cada gota estoura quando a linha
  chega nela; depois tudo fica parado. Substituiu, em 2026-12-07, a régua de
  promessas correndo, que o usuário achou fora da identidade: letreiro
  correndo é recurso de tema pronto, repetia a fita do topo e é o texto que
  menos se lê no celular. A do meio é o nome da marca, que já é o verbo.
  **O SVG é esticado** (`preserveAspectRatio="none"`) e por isso NÃO usa
  `non-scaling-stroke`: com ele o tracejado é medido em pixels de tela e o
  desenho parava a dois terços da linha no desktop. A altura fixa mantém o
  traço em 2px.

- **Home em seções** com **capa divisória** (`.lj-capa`): título, subtítulo,
  chamada, tema e filtro vêm de `produtos.json`, nunca do código. A chamada da
  capa é um link para o catálogo já filtrado — a seção e o filtro são a mesma
  ideia.
- O **elo do fio** (`FioElo`) costura uma seção na outra e muda de cor dentro
  da seção sazonal: é a prova visual de que a época é pele.

## Disponibilidade — a regra de negócio que virou design

**Nada na Vitrine pode depender de estoque que alguém precise atualizar à
mão.** A home tinha uma seção "Sai hoje" com os produtos de pronta entrega, e
o usuário a tirou em 2026-12-07: vendendo, ele não quer ficar dando baixa no
site. Seção, filtro ou selo que promete "tem aqui agora" só é honesto se o
dado se mantiver sozinho.

Três estados, e **não existe "esgotado"**: numa produção sob demanda o que
acabou volta a ser feito; muda o prazo, não a existência do produto.

| Estado | Selo | Significado |
|---|---|---|
| `PRONTA_ENTREGA` | verde | Impresso e embalado aqui. Sai hoje. |
| `EM_PRODUCAO` | âmbar | Está na impressora agora. Poucos dias. |
| `SOB_ENCOMENDA` | azul | Feito depois do pedido, do jeito que pedirem. |

**O cartão mostra só a exceção** (usuário, 2026-12-20). Quase tudo é sob
encomenda e quase nada tem preço no site, e "Sob encomenda" + "Sob consulta"
em todo cartão chamavam mais atenção que o nome da peça — selo que aparece em
todos não ajuda a escolher nenhum. Então:

- o selo de entrega só aparece em `PRONTA_ENTREGA` e `EM_PRODUCAO`, no
  cartão e na ficha; "sob encomenda" vai para a ficha técnica ("Entrega");
- sem preço não há linha de preço: nem no cartão, nem na nota da foto do
  herói, nem em destaque na ficha, que diz embaixo do botão que o valor se
  combina no WhatsApp. O carrinho continua dizendo "sob consulta";
- "Tudo feito sob encomenda, do seu jeito" é dito uma vez, na fita do topo.

Cor e texto sempre juntos — a cor sozinha nunca carrega a informação.

## Busca e filtros

- Busca por nome, categoria, ocasião, tema, descrição e "personalizado", com
  acento normalizado: quem digita no celular quase nunca põe acento.
- **Entre valores do mesmo campo, OU; entre campos diferentes, E.**
- **Todo chip mostra quantos produtos traria** com os outros filtros valendo, e
  o que levaria a zero fica desligado. O contrário — deixar marcar e só depois
  dizer "nada encontrado" — gasta um toque do cliente para nada.
- O filtro é espelhado na URL (`?q=&categoria=&ocasiao=&entrega=`) com
  `history.replaceState`, não com `router.replace`: no App Router o replace
  refaz o render do servidor a cada toque de chip, e aqui não há nada no
  servidor para refazer.
- Gaveta no celular, coluna fixa no desktop, **um só componente**
  (`PainelFiltros`), para as duas nunca divergirem.

## Carrinho

Mora só na memória da aba, de propósito: não há conta nem checkout, e o pedido
fecha no WhatsApp com mensagem pronta. Guardar no `localStorage` só traria um
carrinho de ontem com **preço de ontem** — preço errado na mão do cliente é
pior do que carrinho vazio.

**Nome e observação**, os dois opcionais, entram na mensagem. Existem para o
cliente não repetir no WhatsApp o que já decidiu no site, e ficam no contexto
do carrinho (não na gaveta) para sobreviverem a fechá-la e voltar a navegar —
é comum escrever a observação, lembrar de outra peça e voltar. Campo
obrigatório antes de falar com a gente é exatamente o atrito que o WhatsApp
evita, e por isso o rótulo diz "(opcional)".

**A mensagem é começo de conversa, não pedido fechado** (usuário,
2026-12-21): "Olá! Gostaria de saber sobre esta peça: …" na ficha, e a mesma
frase com a lista das peças no carrinho. **Nenhum valor vai na mensagem** —
nem preço por linha, nem total, nem "sob consulta", nem "pode me passar o
valor?". Cor, quantidade e detalhes se acertam conversando, e o valor sai no
fim. A tela do carrinho continua mostrando preço e total.

A observação vai no fim: é a parte que pode ser longa, e a prévia do
WhatsApp corta.

O ícone do carrinho é a **sacola** (`Sacola`), não o carretel. O carretel é a
assinatura da marca, mas a 22px, ao lado de uma lupa, ele vira dois círculos
concêntricos e lê como alvo ou botão de gravar. O lugar de dizer "carrinho"
não é o lugar de ser original.

**Cor tem nome e hex, os dois.** A bolinha é desenhada com o hex, mas o
cliente escolhe "Azul" e a mensagem precisa dizer "Azul" — chegou a sair
"cor #1E56D6" num teste, que é o que ninguém consegue ler.

## Fundo, padrão e formas flutuantes

O site não pode ser liso. São três camadas que nunca se cruzam:

1. **Padrão.** Grade de pontos de 16px (`radial-gradient`) no `.loja`, ou seja
   no site inteiro — não por seção. Dentro do navy ela inverte
   (`.lj-pontos` claro). Sobre superfície navy a textura é `.camadas`, as
   linhas de impressão: o padrão da própria marca, não geometria genérica.
   Nenhuma imagem, zero byte de rede. **Nunca** `background-attachment: fixed`:
   no iOS promove a página a uma camada de composição e a rolagem engasga.
2. **Formas flutuantes.** `<Formas arranjo="…" />`
   (`src/componentes/loja/formas.tsx`), com arranjos nomeados — `heroi`,
   `navy`, `calma`, `secaoA`, `secaoB`, `catalogo`, `leitura`, `rodape` — e
   **cinco figuras e só cinco: anel, disco, cruz, arco e cápsula**. Arranjo
   novo entra no mesmo arquivo, ao lado dos outros, onde a comparação é
   inevitável. Nada de estrela, onda ou triângulo: a disciplina é o que separa
   marca de banco de clip-art.

   **A cápsula** entrou em 2026-12-06 e não é figura nova de verdade: é a
   forma do botão principal e do chip, que a folha já reserva em
   `--lj-r-pilula`. Trazê-la para o fundo faz o enfeite citar a interface em
   vez de inventar um repertório paralelo — a diferença entre fundo com
   assinatura e papel de parede. Ela é uma BARRA: 34% de altura sobre a
   largura, no `PROPORCAO` do componente. Mais alta que isso vira comprimido.

   **Densidade: 4 a 7 peças por seção, e o fundo tem de aparecer em TODA a
   página** — não em duas seções. A home passou de 2 arranjos para 72 peças
   em 2026-12-06, a pedido do usuário. Cada seção que recebe formas precisa de
   `.lj-com-formas` (relative + isolation + overflow clip). Uma fileira de
   produto usa `secaoA`/`secaoB` ALTERNADOS pela ordem: com um arranjo só, a
   terceira fileira denuncia a cópia.
   **Duas regras de geometria, e as duas moram em
   `formas-arranjos.ts` com teste ao lado (`formas-arranjos.test.ts`).**
   Não são preferência: a segunda nasceu de um defeito que o usuário viu na
   tela em 2026-12-07.

   - **Duas peças nunca se encostam.** As figuras são chapadas e quase todas
     saem da mesma família de areia: sobrepostas, elas não parecem duas peças
     — FUNDEM numa terceira forma, torta, que não está no vocabulário e que o
     olho lê como defeito de renderização.
   - **Para cima nunca; para baixo de propósito.** A emenda de duas seções
     não é borda da página, é o meio dela: cortada ali, a peça vira meia-lua
     encostada numa linha invisível e o olho lê a linha. Por isso
     `.lj-com-formas` é `overflow-x: clip` + `overflow-y: visible` e a peça
     ATRAVESSA — a mesma figura nas duas seções, que passam a ler como uma
     folha só. Atravessa quem desce, e só quem desce: uma seção pinta depois
     da anterior, então o que vaza para baixo passa por baixo do conteúdo da
     seguinte, e o que vazasse para cima apareceria POR CIMA do texto de quem
     está acima. `heroi`, `navy` e `rodape` seguem livres nos dois sentidos
     (`PODE_VAZAR_NA_VERTICAL`): as duas últimas têm fundo pintado, onde a
     peça cortada na borda lê como recorte de propósito.
   - **Arranjo não se repete em seções coladas,** e `VIZINHOS` é quem prova.
     A chamada de revendedores usava `secaoB` e caía logo acima das dúvidas,
     que também são `secaoB`: a mesma cápsula no mesmo lugar, duas vezes
     seguidas, com o anel que atravessa caindo bem em cima dela. A lista de
     `VIZINHOS` saiu da home MEDIDA NO NAVEGADOR (`data-arranjo` no DOM), não
     de leitura do JSX — foi a medição que revelou a repetição.

   O teste confere a não-colisão em **três alturas de seção**, porque a mesma
   lista de percentuais se comporta diferente numa seção de 320px e numa de
   820px — ler a lista não revela isso. `caixaDaPeca` usa a **caixa
   envolvente da peça girada**, não o retângulo original: uma cápsula de 126px
   deitada a 22° ocupa bem mais altura que os 43px dela, e é essa altura a
   mais que encosta na peça de cima.

   **Conferir na tela é diferente de conferir no DOM.** Onde a seção corta
   (`navy`, `rodape`, e o eixo X de todas), `getBoundingClientRect()`
   superestima: o retângulo precisa ser intersectado com o da seção antes de
   comparar, senão uma peça do `navy` que vaza 96px e é cortada aparece como
   colisão com a seção de baixo. Onde ela não corta (o eixo Y de
   `.lj-com-formas`), o retângulo cheio é que vale.

   **As TRÊS propriedades de movimento, e por que não são uma só.** Cada peça
   carrega três movimentos de origens diferentes, e se os três escrevessem
   `transform` o último apagaria os outros:

   | Propriedade | Movimento | Vem de |
   |---|---|---|
   | `rotate` | o giro da peça, fixo | `formas.tsx`, no `style` |
   | `translate` | o ímã do ponteiro | `ima.tsx`, a cada quadro |
   | `transform` | a deriva da rolagem | `loja.css`, `animation-timeline: view()` |

   O navegador compõe nessa ordem. **Isto já estava quebrado e ninguém via:**
   o giro morava em `transform` e a animação de deriva o apagava, então o arco
   de 90° da `secaoB` e o da `leitura` ficavam DEITADOS assim que entravam na
   tela. Animação vence `style` — é o comportamento normal dela, e não acusa
   erro nenhum.

   **O ímã** (`ima.tsx`, sem biblioteca): o ponteiro atrai a peça dentro de um
   raio de 190px e ela volta com elástico. Só com `pointer: fine` (sem cursor
   não há de que fugir, e laço de quadro em celular é bateria por nada), nunca
   com `prefers-reduced-motion`, e o laço DORME quando tudo está em repouso —
   parado custa zero, não "pouco". Um `IntersectionObserver` mantém só as
   peças que estão na tela: a home tem 68.

   A força é **fração do deslocamento** (`dx * k`), não passo de tamanho fixo
   na direção do cursor. A primeira versão era assim e ficava bruta bem no
   meio da peça: ali a distância tende a zero, a direção `(dx/d, dy/d)` vira
   do avesso a cada tremor do mouse, e a força era MÁXIMA justamente no
   centro. Com fração do deslocamento a atração morre sozinha no centro — com
   o cursor em cima da peça não há para onde puxar, que é o certo. A queda é
   quadrática, o que também apaga o degrau na borda do raio. Peça grande anda
   menos (massa pelo tamanho): sem isso um anel de 200px reage como uma cruz
   de 24px e não há física nenhuma.

3. **Conteúdo**, sempre por cima e sempre legível.

**O pai de `<Formas>` precisa de `position: relative` e `overflow: clip`.** As
peças são posicionadas para fora da margem de propósito — é o que faz o fundo
parecer maior que a tela — e sem o corte isso vira rolagem horizontal.
`.lj-navy` e `.lj-rodape` já trazem os dois; qualquer outra seção usa
`.lj-com-formas`.

**No celular as peças ENCOLHEM para 70%, não somem.** A primeira versão
escondia toda peça marcada `data-longe`, e o efeito foi metade da página
voltar a ser lisa justamente onde vem quase todo o tráfego. `data-longe`
ficou só para as poucas que atravessam a coluna de texto em tela estreita,
onde nenhum tamanho resolve. O encolhimento é por variável
(`--lj-f-l`/`--lj-f-a`) e não por `scale`, porque o `transform` já carrega o
giro da cruz, do arco e da cápsula.

O movimento delas é `animation-timeline: view()` dentro de `@supports`, só
`transform`: roda fora da thread principal e não existe onde o navegador não
tem. Zero JavaScript.

### O arco é a forma-assinatura

Meia cápsula: reta embaixo, redonda em cima. Está em duas das referências, e
tem aqui um motivo que elas não têm — é a silhueta de uma peça saindo da mesa
de impressão: base plana, porque é onde ela gruda, e topo curvo, porque é até
onde o bico chegou. A forma conta o processo.

No `.lj-arco-palco` o semicírculo é exato, e isso exige os **dois** raios:
`50%` na horizontal e `40%` na vertical só coincidem porque a caixa é `4/5`.
Mexeu no `aspect-ratio`, mexa na segunda metade do `border-radius` junto —
senão o topo vira ovo. Com `999px` simples não dá: o navegador reduz todos os
raios pelo mesmo fator quando a soma não cabe, e o canto de baixo encolhe
junto.

### O herói líquido

Desde 2026-12-07 o herói é um **carrossel líquido**
(`componentes/loja/heroi.tsx`). O usuário recusou o arco ("forma de portal")
e a impressão em camadas, e pediu, com uma foto de ferrofluido de referência:
foto principal num retângulo vertical de cantos arredondados, as outras em
gotas, e a troca "como água se encontrando". Na segunda rodada do mesmo dia:
**só círculos** nas gotas, sem botão de pausa, movimento contínuo.

- **Forma:** a foto em destaque é um retângulo 4:5 (`--lj-r-grande`) com aro
  azul-marinho; as outras cinco são gotas **redondas** do mesmo azul com a
  foto dentro. No celular, duas colunas na altura da foto (três à esquerda,
  duas à direita); do tablet para cima, um cacho à esquerda.
- **O relógio é a própria gota.** A próxima (`data-vez`) descansa um quarto
  do tempo e vai sendo **atraída** pela foto, cada vez mais depressa, até
  encostar; o fim dessa animação dispara a troca. A ponte de líquido nasce
  antes do toque. 3,4 s por peça (`--lj-liq-tempo`) + 1,6 s de troca.
- **A troca, em cinco tempos** (1,6 s): encosta (ponte cheia), é sugada, a
  foto nova se espalha em círculo a partir do ponto de contato com um balanço
  do retângulo, e a antiga sai numa gota ainda grudada, que se solta e quica.
- **Entrada:** as gotas saem de dentro da foto, uma por vez, e se desprendem.
- **Ímã:** as gotas são atraídas pelo mouse (`ima.tsx`, `data-ima`).
- **Inclinação 3D:** a foto grande inclina na direção do mouse (`rotate`
  por eixo e ângulo em `--giro`), nas duas camadas.

Como o líquido é feito — e por que assim:
- **Duas camadas com as mesmas formas.** Embaixo, só o azul chapado, com o
  filtro SVG de gosma (desfoque + corte duro de transparência). Em cima, as
  fotos **e o aro nítido** (`box-shadow` de espalhamento do tamanho de
  `--aro`). O líquido de baixo é 1px menor que o aro de cima, então fica
  sempre escondido: do filtro só aparece a ponte, onde não há forma por cima.
- **Por isso o filtro fica sempre ligado.** Na primeira versão ele ligava só
  na troca, e o aro era o do líquido: o corte arredonda canto e afina o que é
  pequeno, e a borda mudava de forma no meio da animação — o "bug nas bordas"
  que o usuário viu. Com o aro em cima, ligar o filtro não muda borda nenhuma,
  e a ponte pode nascer na espera e no ímã.
- **As gotas guardam distância** (~13px no celular, ~25px no desktop) entre
  si e da foto: é o alcance do filtro. Mais perto, a ponte apareceria parada.
- **As duas camadas andam juntas:** cada gota existe nas duas, com as mesmas
  variáveis e animações. O ímã escreve o mesmo `translate` no par
  (`data-ima` em cima, `data-ima-eco` embaixo).
- **Cada movimento na sua camada:** `.lj-liq-lugar` flutua (`transform`) e
  recebe o ímã (`translate`); `.lj-liq-puxa` é a atração (`translate`);
  `.lj-liq-viaja` é a entrada e a troca (`transform`); `.lj-liq-mae` inclina
  (`rotate`) e balança (`transform`). Juntos numa propriedade, o último a
  escrever apaga os outros sem erro nenhum.
- **A gota de cima some no mergulho** (`lj-liq-mergulha`): é a de baixo que
  passa por baixo da foto. Com a de cima à vista, um anel nítido atravessaria
  a foto.
- **Sem piscar na virada:** as fotos são listas com chave pelo índice da peça,
  e o React mantém o mesmo nó quando o estado vira. Trocar `src` piscaria.
- **A medida é da coluna, não da tela:** `--w` sai de `100cqi` do contêiner
  `.lj-liq-caixa`. No celular ela é o menor entre a coluna e a altura que
  sobra na primeira dobra (`100svh - 380px`), com piso de 200px — o herói
  inteiro cabe em 390 × 664 e em 360 × 640.
- **Nenhum disco cheio azul-marinho decorativo perto do herói:** parece uma
  gota que não responde ao toque. Por isso o arranjo `heroi` perdeu o disco.

Regras que continuam:
- **Sem pausa, a pedido do usuário** (2026-12-07): nem botão, nem pausa com o
  ponteiro ou o foco. Isso fica abaixo do WCAG 2.2.2 (conteúdo que se move
  sozinho por mais de 5 s precisa de pausa), e foi escolha consciente. O
  relógio só para fora da tela e com a aba escondida.
- `prefers-reduced-motion`: não anda sozinho, não flutua, não inclina, troca
  na hora, sem filtro.
- O leitor de tela só ouve a troca que a pessoa pediu.
- A lista é editorial, `heroi` em `produtos.json`, e só entra produto com
  foto. Prefira foto em pé (3:4): a foto grande é 4:5, e foto deitada perde as
  laterais.

### O topo no celular

A primeira dobra do celular mostra manchete, explicação e os dois botões **e
o herói inteiro** (pedido do usuário em 2026-12-07, que via as fotos
cortadas): sem o olho "Impresso aqui", explicação de uma frase só no celular
(a completa volta do `sm` para cima) e os dois botões **lado a lado**
(`.lj-heroi-acoes`, metade da linha cada, respiro de 12px).

**O aviso de que a página continua** (`AvisoRolagem`, `.lj-rolar`): uma gota
navy de 44px no canto de baixo, com a seta apontando para baixo. Aparece 2,4 s
depois da entrada, **só no topo e só no celular** (some do `lg` para cima), e
some ao primeiro rolar ou quando o carrinho tem item — aí a barra do carrinho
ocupa o canto. O toque leva ao bloco seguinte ao herói. A seta balança
enquanto ele está na tela: é um loop, e existe só até o primeiro gesto.

### "Carinho", a palavra-marca

A palavra "Carinho" da manchete é uma **placa de filamento coral**
(`.lj-carinho`): linhas de camada, a luz única do site, um torto de -2° e,
na entrada, ela é **impressa** de baixo para cima (`steps(10)`). A cor vai no
fundo, nunca na letra: coral como texto sobre o papel dá 2,8:1. **A letra é
clara** (pedido do usuário, 2026-12-07): branco sobre o coral forte
(`--lj-acao-forte`) dá 4:1, acima dos 3:1 que texto desse tamanho pede; no
Natal, branco sobre o vermelho dá 7,7:1. As duas cores saem de
`--lj-carinho`/`--lj-carinho-tinta`, para uma pele poder trocá-las. É a única
palavra destacada do site — destaque repetido deixa de ser destaque.

### Vidro no escuro

Na faixa navy e no rodapé o texto não tem fundo próprio, e as formas do fundo
passavam nítidas por trás da leitura. Ali elas viram **vidro**: tingido
translúcido da cor delas, `backdrop-filter` desfocando o que está atrás, e
um fio de luz em cima e à esquerda. O bloco de vidro do navy (`.lj-navy
.lj-bloco`) também desfoca o que passa por trás. No papel claro as formas
continuam chapadas.

### Aro e gota: o herói em todo lugar

O herói estabeleceu duas marcas, e elas valem para o resto do site
(2026-12-07, quando o usuário sentiu os botões, as categorias e os cartões
"fora do padrão"):

- **Aro marinho** (`--lj-navy`): o fio que fecha a forma. 5px na foto do
  herói, 4px na foto grande da ficha (`.lj-moldura::after`), 3px na foto do
  cartão (`.lj-cartao .lj-palco::after`), 2px no botão, no cartão e no
  cartão de nicho. Em foto ele vai num pseudo POR CIMA, porque um `inset` no palco
  fica embaixo da imagem.
- **Gota**: um disco marinho dentro do aro, com folga dos dois lados. É a
  seta e o ícone do botão (`.lj-btn-gota`; `.lj-btn-gota-antes` quando vem
  antes do texto — classe, não `:first-child`, que ignora texto solto), o
  `+` do cartão e a seta do trilho. No hover e no
  toque ela vira coral.

**O botão** tem o material do "Carinho": coral com linhas de camada
(`--lj-btn-camada` muda a cor delas por variante), aro de 2px e o realce de
cima logo dentro do aro. A gota tem 30px (`--lj-gota`) e fica a 9px da borda
(`--lj-gota-folga`): a primeira versão, de 34px encostada no aro, o usuário
achou grande e sem margem. O respiro é `--lj-btn-respiro`, e a margem da gota
é calculada a partir dele — mudar o respiro não move a gota.

**O cartão é uma caixa** (`.lj-cartao`): papel branco, aro de 2px e o
relevo, com a foto 6px para dentro. Por um dia ele foi só a foto com nome e
preço soltos embaixo, e o usuário pediu a caixa de volta: o texto solto
"flutuava", e as formas do fundo passavam atrás do preço. **Texto que se lê
precisa de chão próprio** — nenhum halo resolve isso tão bem quanto um fundo.
O `+` é uma gota navy no canto de baixo, dentro da caixa.

**"O que você procura?" são os 7 NICHOS, com foto** (`.lj-nicho`,
2026-12-07): o cartão de produto sem preço nem botão — papel, aro de 2px,
foto 6px para dentro — e o nome do nicho embaixo. Trilho de 148px no celular
(176 do 640 em diante), fileira de sete da tela larga em diante. A seção já
foi disco com ícone (lido como espaço de foto vazio) e cápsula com ícone
(lida como menu, sem nada à venda). **A foto é escolhida sozinha**
(`capaDoNicho`, em `src/dados/nichos.ts`: destaque com foto → qualquer um
com foto → destaque → o primeiro); `Categoria.capa` fixa uma, só quando a
automática passa a mensagem errada. Nicho sem produto não aparece. Os nichos
são os do sistema: Decoração, Geek, Pet, Confeitaria, Festa e
lembrancinhas, Religioso e Brindes.

### Cantos

`--lj-r-micro` 6 · `--lj-r-mini` 10 · `--lj-r` 12 · `--lj-r-medio` 14 ·
`--lj-r-grande` 28 · `--lj-r-pilula` 999.

A cápsula vale para **disco ou barra** — e o botão principal é uma barra: nas
seis referências a chamada é cápsula em todas, sem exceção. Num bloco de
cantos de 14px, a cápsula é a única forma que não lê como retângulo pintado.

## O trilho avisa que tem mais

O carrossel (`<Trilho>`, `src/componentes/loja/trilho.tsx`) tinha uma pista só:
o último cartão cortado na borda. No celular basta — arrastar é o reflexo de
quem está ali. No desktop não: ninguém arrasta por reflexo com um mouse na
mão, o corte pode passar por erro de layout, e a barra de rolagem está
escondida de propósito.

**A resposta é diferente por aparelho, porque o gesto é diferente:** setas onde
há ponteiro (`hover: hover` e ≥1024px), barra de progresso onde há dedo, e nos
dois a borda desbotando em vez de cortar reto. **Seta que não leva a lugar
nenhum não aparece** — no começo some a da esquerda, no fim a da direita, e com
tudo à vista não há nenhuma. Sem JavaScript o trilho continua rolando no dedo e
na roda; tudo isto é adorno ligado por estado.

## A troca de tela tem entrada

Navegação de App Router não recarrega a página: o miolo trocava de um quadro
para o outro, sem nada no meio, e no celular não há nem barra de endereço
mudando para confirmar o toque. `<Pagina>` (`pagina.tsx`) põe `key={pathname}`
no `<main>`, e a folha anima `.lj-pagina`: 240 ms, sobe 10px. Filtro na mesma
rota **não** re-anima, que é o certo — ali a pessoa compara produto, não troca
de tela.

Sem `animation-fill-mode`: um `transform` que sobra vira bloco de contenção e
quebraria qualquer `position: fixed` dentro da página.

## A chamada do Instagram

**Fora da home desde 2026-12-07**, a pedido do usuário: a integração com a API
fica para depois. O componente continua no repositório, pronto para voltar com
uma linha em `page.tsx`. O rodapé e o contato seguem com o link do perfil.

`<ChamadaInstagram />` na home: faixa navy com os últimos Reels em 9:16, cada
um linkando para o post. É a maior chamada da página depois do herói, e isso é
proposital — quase todo o tráfego vem do perfil e o site devolvia um ícone de
20px no rodapé.

**As capas são nossas**, em `public/reels/`, com a lista em
`src/dados/instagram.json`. Nada de widget de terceiro (Elfsight, SnapWidget e
afins): são 80–200 kB de JavaScript alheio num site que inteiro tem 121 kB,
trazem o visual deles no meio do nosso, e são mais um serviço que pode cair.
Quem preenche é `npm run reels -w apps/vitrine` (API do Instagram, token de
longa duração em `IG_TOKEN`, renovável com `npm run reels:renovar`).

**Com a lista vazia o bloco não some** — vira a versão curta, só convite e
botão. Bloco que desaparece sozinho é bloco que ninguém percebe que falta.

**A fileira não anda sozinha**, ao contrário da referência (lag3d.com.br): são
links, e alvo que se move é alvo que escapa do dedo. Usa o mesmo `<Trilho>` do
resto do site.

## Microinterações

- Adicionar: a gota do `+`, sobre a foto, comprime; a cor de compra corre
  por dentro dela da esquerda para a direita e o `+` vira ✓, e uma bolinha
  voa em arco até a sacola do topo (`voo.ts`, alvo `[data-sacola]`), que
  pula ao chegar. Menos movimento: só o ✓. A sacola chegou a ir para o pé
  do cartão (2026-12-21) e voltou no mesmo dia: o usuário preferiu o `+`
  sobre a foto.
- Cartão: eleva no hover, afunda no toque (`translateY`), nunca os dois.
- Capa: a figura **se desenha sem parar**, como uma cobra (usuário,
  2026-12-21 — desenhada uma vez, em 900 ms, ninguém via que era desenho).
  A primeira passada desenha a figura inteira em 2 s, saindo do repouso e
  chegando ao fim já na velocidade do loop; aí o rabo segue nessa
  velocidade e a cabeça nova acelera do zero até ela, abrindo o vão — nada
  troca de velocidade de uma vez (o usuário achou "bruto"). O loop:
  tracejado de 72 traço + 28 vão sobre `pathLength` 100, o vão dá a volta
  em 7 s, linear, e o que sai pelo fim entra pelo começo. **Um `<path>` por
  traço:** o Chrome recomeça o tracejado em cada `M`, e traço curto
  (rolamento do spinner, hóstia) piscava inteiro em vez de ser desenhado. Nasce quando um
  quarto da capa aparece e **pausa fora da tela** (`data-pausado`, o
  observador da `Capa` fica ligado). Menos movimento: figura inteira, parada.
- Herói: a troca é líquida — ver "O herói líquido".
- Gaveta (filtros e carrinho): **um só componente**, `Gaveta`. Sobe da borda
  e assenta, segue o dedo quando puxada para baixo (pelo topo, ou pelo
  conteúdo já no começo), fecha longe ou num peteleco, volta perto. Topo e pé
  ficam fora da rolagem — pé `sticky` dentro de caixa com margem deixa vão.
- **Herói entra em cascata** (`.lj-entra` + `--i`, 80 ms por passo):
  manchete, abertura, botões, peça — e "Carinho" é impresso logo depois. É CSS, e é CSS **de propósito** — ver
  abaixo.
- **Blocos entram ao rolar** (`Revelar`, `RevelarCascata`, `ItemCascata` em
  `componentes/loja/movimento.tsx`): opacidade + 18px, uma vez só,
  `IntersectionObserver`. Na cascata, 70 ms por item.

Limites: até 600 ms na entrada; nada que atrase produto e preço;
`prefers-reduced-motion` troca tudo por mudança instantânea. **Só `transform` e
`opacity` animam** — `box-shadow`, `filter` e `blur` animados repintam a cada
quadro e travam o celular. A única exceção é o herói líquido: o filtro de
gosma, ligado enquanto o herói está na tela (o aro nítido em cima é o que
permite isso — ver "O herói líquido"), e o `clip-path` da foto que se
espalha, por 0,8 s na troca. `backdrop-filter` no vidro do escuro é estático:
quem se move é a forma atrás dele. A figura da capa anima `stroke-dashoffset`
e `stroke-dasharray`, que repintam: cabe porque é um traço de 92–168 px e
só roda com a capa à vista.

**Loop, só as formas do fundo, a neve do Natal, a figura das capas e a seta
do aviso de rolagem** (que morre no primeiro gesto). A regra era "nenhuma animação em
loop", e ela continua valendo em todo o resto. As exceções foram pedidas
pelo usuário. A régua de promessas, que corria, saiu em 2026-12-07.

**As formas do fundo** (`formas.tsx`, `formas-arranjos.ts`, `ima.tsx`) têm
quatro movimentos, em DUAS camadas, cada um na sua propriedade — juntos em
`transform`, o último apagaria os outros sem erro nenhum:

| Camada | Propriedade | Movimento |
|---|---|---|
| `.lj-forma` (lugar) | `translate` | ímã do ponteiro, no desktop |
| `.lj-forma` (lugar) | `transform` | flutuação: 4 pontos sorteados, até `ANDA_SOZINHA` (22px) |
| `.lj-forma-corpo` (figura) | `rotate` | giro periódico: arranca, freia, pausa |
| `.lj-forma-corpo` (figura) | `transform` | giro do ponteiro (sobe com o cubo da proximidade) e do toque |

- **Só a cruz e a cápsula giram.** Anel e disco são círculos, e círculo
  girando é círculo parado. O arco (meio círculo) saiu do vocabulário.
- **Amplitude que se vê.** A primeira flutuação andava 7px e o usuário disse
  que a animação estava faltando. Movimento de fundo abaixo de ~10% do
  tamanho da peça não se separa de peça parada.
- **Movimento é geometria.** Aumentar o voo ou fazer uma figura girar muda o
  espaço que a peça ocupa, e `formas-arranjos.test.ts` confere colisão, corte
  lateral, emenda e quanto a peça sobe acima da seção. Ajuste o arranjo até o
  teste passar, nunca o teste.

### Biblioteca de animação: medida, não opinião

A Vitrine **não usa Motion nem GSAP**, e agora há número. A primeira versão da
entrada usava `motion/react` com `LazyMotion` e só o motor de
transform/opacidade; mesmo assim a home foi de **118 kB para 171 kB** de JS de
primeira carga, em **todas** as páginas, porque o provedor mora no layout. A
mesma coisa em CSS + um `IntersectionObserver` de quinze linhas custou **3 kB**
(121 kB) e ficou idêntica na tela.

Motion e GSAP ganham a conta quando há gesto, arrasto, FLIP de layout ou mola
interrompível. Aqui é opacidade e 18px. **A orientação das duas bibliotecas
continua valendo** e está aplicada: só `transform`/`opacity`, cascata curta,
curva de saída `cubic-bezier(.22,1,.36,1)` (token `--lj-saida`, uma só no site)
e `prefers-reduced-motion` sempre. As skills estão instaladas em
`.claude/skills/` (`gsap-*`, `motion-dev-animations`, `transitions-agent`) —
consulte antes de inventar timing.

**Medir antes de aceitar uma biblioteca:** `npm run build -w apps/vitrine` e
compare o "First Load JS" da home com o da `main`. **Pare o servidor de
desenvolvimento antes de buildar** — rodar os dois juntos corrompe o `.next` e
a loja volta sem estilo.

### O estado escondido depende de JavaScript — e por isso tem interruptor

O bloco que entra ao rolar começa invisível, e isso **só existe** sob
`.loja[data-anim="1"]`, escrito pelo mesmo script síncrono que veste a pele da
época, antes da primeira pintura. Sem JavaScript o atributo nunca aparece e a
página vem inteira; com ele, não há pisca-pisca. Esconder conteúdo esperando um
script que pode não chegar é o pior desfecho possível num site de venda — e é
exatamente o que uma biblioteca de animação faz por padrão, escrevendo
`opacity: 0` inline já no HTML servido.

**Acima da dobra, nem isso.** O herói entra por `animation` de CSS, não pelo
observador: a manchete é o maior elemento da tela (é ela que o navegador
cronometra como LCP), e adiá-la até o JS chegar é o número que decide se a
pessoa espera no 4G.

## Espaçamento

**Todo espaçamento da folha é múltiplo de 4:** 4, 8, 12, 16, 20, 24, 28, 32,
40, 44, 48, 56, 64, 88. Não é purismo — a folha chegou a ter 26 valores
distintos, 11 deles fora de qualquer escala (5px num cartão, 6px num selo, 7px
num preço, 9px numa categoria, 13px numa grade), porque cada componente
escolheu o seu. O olho lê a diferença de 1px entre dois blocos vizinhos como
desalinhamento, sem conseguir nomear o que está errado. Valor novo fora da
escala precisa de um motivo escrito ao lado; ajuste óptico é motivo, "ficou
melhor assim" não é.

## Armadilhas já pagas (não repita)

1. **`background:` curto apaga `background-image`.** Foi o que matou a textura
   `.camadas` em três das oito amostras, sem aviso. Use `background-color`.
2. **Especificidade de `.loja h3`** vence uma classe sozinha — por isso
   `.loja .lj-cartao-nome` e `.loja .lj-olho`.
2a. **A camada vale para as DUAS folhas.** `globals.css` ficou de fora quando
   `loja.css` foi arrumada, e `.trilho { display: flex }` — sem camada — vencia
   o `sm:hidden` do mesmo elemento: no desktop apareciam a grade de categorias
   **e** o carrossel de categorias, que é o mesmo conteúdo para celular. Folha
   nova, ou regra nova em folha antiga: dentro de `@layer components`.
2b. **Componente vencia utilitária do Tailwind.** `loja.css` é importado depois
   do Tailwind, e no empate de especificidade ganhava pela ordem:
   `.lj-btn { display: inline-flex }` vencia `lg:hidden`, e o botão de filtro e
   o menu de hambúrguer apareciam no desktop ao lado da navegação completa.
   Tudo abaixo dos tokens vive em **`@layer components`**; os tokens ficam de
   fora, acima. Regra nova de componente entra dentro da camada.
3. **`.lj-rodape a` vencia o `min-height` do botão** e deixava alvos de 40px.
   Regra de elemento com escopo largo derruba componente; escopo-a (`nav a`).
4. **Botão dentro de link é HTML inválido** e no celular o toque vira loteria.
   O cartão usa link esticado (`.lj-estica::after`) com o `+` acima por
   `z-index`.
5. **`next/font` busca a fonte no Google durante o build.** Uma falha de rede
   derruba `npm run build` com "An error occurred in `next/font`" — rode de
   novo antes de procurar culpa no código. (E `axes` não convive com `weight`
   fixo: vale para a Fraunces da amostra Orgânica, não para a Kanit, que entra
   com pesos.)
6b. **Traço que se desenha (tracejado + `pathLength`) não leva
   `non-scaling-stroke`.** Com ele o Chrome mede o tracejado em pixels de
   tela: a figura da capa, a 168px no desktop, parava em 60% — pinheiro, cruz
   e espiral pela metade, enquanto no celular (92px) saía inteira. Já tinha
   acontecido com o fio de `caminho-da-peca`. Nesses traços a espessura em
   pixels vem do CSS, pela conta 2,5 × 100 ÷ o tamanho da figura.
6. **Controle estilizado no JSX sai da folha.** O `<select>` de ordenação
   nasceu com classes soltas e virou a única superfície branca sem o brilho de
   topo, parecendo colada de outro site. Controle novo ganha classe `.lj-*`.
7. **O navegador também desenha por dentro do controle.** A lista aberta do
   `<select>` era a do Windows (azul de seleção, cantos retos) até ganhar
   `appearance: base-select` em `.lj-select` (Chrome/Edge 135+; Safari e
   Firefox ficam na nativa). O `type="search"` trazia um "×" próprio, que
   duplicava o "Limpar a busca" do catálogo; o preenchimento automático
   pintava o campo de azul. Campo novo usa `.lj-campo`, `.lj-busca` ou
   `.lj-select`, que já tratam os três.

## Busca do Google

- **Canônico em cada página, nunca no layout.** O layout vale para todas as
  rotas: um `alternates.canonical: "/"` ali fez cada ficha de produto dizer
  ao Google "sou cópia da página inicial" (corrigido em 2026-12-21). Página
  nova declara o próprio `alternates.canonical`; o catálogo é sempre
  `/produtos`, com qualquer filtro na URL.
- **Dados estruturados** (JSON-LD) saem de `src/dados/seo.ts`, puro e
  testado, e entram pelo `DadosEstruturados`, que escapa o `</script>` de
  uma descrição vinda do banco. A loja (`Organization` + `WebSite`, com o
  Instagram em `sameAs`) fica só na página inicial. Na ficha, a migalha
  sempre e o `Product` **só com preço**: sem oferta, o Search Console marca
  a ficha como item inválido.
- **Um endereço só.** Em produção, `*.vercel.app` redireciona para o
  domínio (`next.config.ts`), menos o `/api`: redirecionado, o aviso do
  sistema perderia o cabeçalho de autorização.
- **Ícone para a busca:** o Google pede lado múltiplo de 48 px. O
  `icon1.png` (192 px) sai do `scripts/gerar-icones-app.mjs` junto com o
  SVG e o ICO.

## Qualidade mínima — e como conferir

**As superfícies que o navegador desenha também são da marca:** seleção de
texto, cursor, barra de rolagem e o deslocamento do sublinhado dos links estão
tematizados em `loja.css`. É o detalhe mais barato que separa uma página
construída de uma página montada, e o que não aparece em print parado — por
isso é o primeiro a sumir numa folha nova.

Contraste WCAG AA, foco visível, responsivo até 360px, sem rolagem horizontal.
Depois de mexer, rode isto no console com a página aberta em 390px:

```js
const d = document.documentElement;
const p = [...document.querySelectorAll('a,button,summary,input,select')]
  .filter(e => { if (e.classList.contains('lj-estica')) return false;
    const r = e.getBoundingClientRect();
    return r.width > 0 && (r.width < 44 || r.height < 44); })
  .map(e => e.tagName + '.' + e.className.toString().slice(0, 30));
const semTextura = [...document.querySelectorAll('.camadas')]
  .filter(e => !getComputedStyle(e).backgroundImage.includes('repeating-linear-gradient')).length;
({ overflowX: d.scrollWidth - d.clientWidth, semTextura, pequenos: p });
```

Esperado: `overflowX: 0`, `semTextura: 0`, `pequenos: []`. Link inline dentro de
frase é a única exceção aceita na lista de alvos.

## O que a marca precisa transmitir

- **Impressão 3D feita à mão por um casal**, divertida, criativa e confiável.
- **Coringa para o ano todo:** Natal, Páscoa, Dia das Mães e dos Pais, Dia dos
  Professores, Dia das Crianças, datas religiosas, aniversários, casamentos e
  geek — tudo com a mesma base e só a pele trocada.
- **Motivos próprios da impressão 3D** como assinatura: linhas de camada, o
  filamento como linha contínua, o bico, a peça sendo impressa. Nada de
  clip-art, personagem licenciado ou foto de banco de imagens.

## O que ainda falta na Vitrine

- Virar a chave `CATALOGO_DO_BANCO=1` depois de cadastrar os produtos. A
  leitura já existe (`dados/catalogo-servidor.ts`); o catálogo chega aos
  componentes **por props** — nunca importe lista de produto de `loja.ts`,
  que agora só tem tipos e funções puras.
- Fotos reais no lugar das temporárias. O caminho já existe: `fotos` e
  `video` no produto, `FotoPeca` nos cartões e a galeria na ficha; produto
  sem foto continua desenhado (`Peca`).
- Visualizador 3D e estatísticas de visita (requisitos 5.14). O sitemap, o
  robots e os dados para o Google já existem (ver "Busca do Google").
