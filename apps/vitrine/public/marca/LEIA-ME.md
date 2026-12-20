# Onde cada arquivo da marca entra

Esta pasta é servida direto: um arquivo chamado `logo.svg` aqui dentro vira
`https://seusite.com/marca/logo.svg`. Pode ir colocando os arquivos **agora** —
nada disso depende do banco. Quando o catálogo passar a vir do Supabase, o que
o banco vai guardar é o *caminho* da imagem, nunca a imagem.

## O que está em uso (2026-12-07)

- `logo-horizontal.svg` é a **assinatura do cabeçalho**, sozinha (sem selo e
  sem "3D", a pedido do usuário). O site não carrega esse arquivo: o desenho
  foi copiado para
  `src/componentes/loja/logotipo-dados.ts`, porque só dentro do HTML ele
  pinta com a cor de cada lugar (branco vela no cabeçalho, creme no Natal).
  **A cor do arquivo não importa**, desde que seja uma só. Desde 2026-12-08
  o cabeçalho pinta IMPRI e MIMOS de cores diferentes (vela e azul-claro;
  creme e dourado no Natal): a divisão é feita no código, pela posição das
  letras, e não pelo arquivo.
- `logo.svg` é o **logo redondo no alto do rodapé** e também a **imagem do
  link colado no WhatsApp** (`src/app/opengraph-image.tsx`, creme sobre o
  navy). Os dois leem direto do arquivo: **trocar o arquivo troca o site e o
  cartão**, sem mexer em código, desde que o novo continue de uma cor só. O
  cartão só muda no próximo deploy.
- `logo-m2.svg` (a variação empilhada), `logo-claro.svg` (o redondo em
  branco, com as listras do bico pintadas de navy) e `logo.png` estão
  guardados, sem uso.
- O favicon é o `logo.svg` num disco branco, redondo (2026-12-19). O do
  sistema é o contrário, branco no disco azul, para as abas não se
  confundirem. Os dois saem de `scripts/gerar-icones-app.mjs`, na raiz.

Os caminhos deste arquivo contam a partir de `apps/vitrine/`. Na raiz do
repositório, `src/` e `public/` são do **sistema**.

## Para trocar o logotipo

Substitua `logo-horizontal.svg` por outro de **uma cor só**. O
`npm run verify` vai falhar em `logotipo.test.ts`, avisando que o código
ficou com o desenho antigo — é só copiar o novo para `logotipo-dados.ts`
(as letras no `path`, os pingos nos `circle`). Se as letras mudarem de
lugar, confira também o `CORTE` (onde IMPRI acaba), que o mesmo teste vigia.

## Os ícones do WhatsApp e do Instagram

Entraram em 2026-12-07, copiados para `Whats` e `Insta` em
`src/componentes/loja/arte.tsx`. Pelo mesmo motivo do logotipo, estão no
código e não aqui: o site pinta o ícone pela cor do botão (navy no botão
claro, claro na gota escura). Para trocar, mande o SVG novo, de **uma cor
só**: um colorido (o verde do WhatsApp, o degradê do Instagram) ficaria igual
em todo lugar e brigaria com o botão.

PNG não serve para o logotipo nem para os ícones: é a forma vetorial que
deixa o site pintar a cor. Para o selo e o favicon, PNG serve, com fundo
transparente e 3× o tamanho de uso (o selo aparece com 40px, então 120px).

## A imagem do herói

O herói hoje é uma composição em SVG desenhada no código (`ArteHeroi`, em
`src/componentes/loja/arte.tsx`), que é a "peça sendo impressa".

Para trocar pelo logotipo, coloque `marca/heroi.svg` (ou `.png`, com pelo menos
1200px de largura). **Pense duas vezes:** quem chega pelo Instagram já sabe de
quem é a página, e o espaço mais valioso do site mostrando a marca de novo é
espaço que não está mostrando uma peça. Uma foto boa de produto costuma vender
mais ali do que o logotipo.

## O favicon

É o logo redondo (`logo.svg`) em navy, num disco branco, com o lado de fora
transparente: redondo em qualquer barra de abas, e o anel do próprio logo é o
contorno. O sistema usa o inverso (logo branco num disco azul), para quem
tem as duas abas abertas saber qual é qual. Os dois arquivos, `src/app/icon.svg` e
`src/app/favicon.ico`, **são gerados** — não edite à mão. Trocou o
`logo.svg`? Rode na raiz do repositório:

    node scripts/gerar-icones-app.mjs

O atalho do iPhone (`src/app/apple-icon.tsx`) lê o `icon.svg` e troca o
disco por um quadrado branco: o iOS pinta de preto o que é transparente.
