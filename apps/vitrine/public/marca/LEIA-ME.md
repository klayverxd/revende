# Onde cada arquivo da marca entra

Esta pasta é servida direto: um arquivo chamado `logo.svg` aqui dentro vira
`https://seusite.com/marca/logo.svg`. Pode ir colocando os arquivos **agora** —
nada disso depende do banco. Quando o catálogo passar a vir do Supabase, o que
o banco vai guardar é o *caminho* da imagem, nunca a imagem.

## O que está em uso (2026-12-07)

- `logo-claro.svg` é o **selo no cabeçalho e no rodapé**, os dois navy, ao lado
  do nome escrito em texto (`Marca`, em `src/componentes/loja/marca.tsx`).
- `logo.svg` (navy, para fundo claro) e `logo.png` estão guardados, sem uso por
  enquanto.
- O favicon é o "I3D" que estava em `src/app/icon.svg` na raiz do repositório.
  Ele foi para `apps/vitrine/src/app/icon.svg`, sobre uma placa navy: branco
  sobre transparente, sumia na barra de abas clara.

Os caminhos deste arquivo contam a partir de `apps/vitrine/`. Na raiz do
repositório, `src/` e `public/` são do **sistema**.

## Os arquivos que estão para chegar (pedido de 2026-12-07)

Os ícones do WhatsApp e do Instagram e a assinatura do topo ainda são
desenhados no código (`Whats` e `Insta` em `src/componentes/loja/arte.tsx`,
`Marca` em `src/componentes/loja/marca.tsx`). Vão ser trocados pelos seus
arquivos. Coloque-os assim:

| Coloque aqui | Formato | Para quê |
|---|---|---|
| `marca/icones/whatsapp.svg` | SVG de **uma cor só**, quadrado | os 9 botões e links de WhatsApp |
| `marca/icones/instagram.svg` | SVG de **uma cor só**, quadrado | rodapé, contato e a faixa do Instagram |
| `marca/logo-horizontal-claro.svg` | SVG | o cabeçalho e o rodapé, que são escuros (navy; verde no Natal) |
| `marca/logo-horizontal.svg` | SVG | a versão escura, para fundo claro, se um dia precisar |

**Por que uma cor só nos ícones:** o site pinta o ícone pela cor do botão em
que ele está — navy no botão claro, branco na gota escura, coral no toque.
Um ícone de uma cor vira máscara e aceita qualquer cor; um colorido (o verde
oficial do WhatsApp, o degradê do Instagram) fica igual em todo lugar e briga
com o coral do botão. Se só houver a versão colorida, mande mesmo assim.

**O logotipo horizontal** substitui o selo e o nome escrito ao lado, juntos.
Uma coisa a saber: hoje o nome é texto, e texto o navegador acha na busca e
lê em voz alta para quem usa leitor de tela. Com a imagem, o nome continua
escondido na página para esses dois casos, sem diferença para quem vê.

PNG serve se não houver SVG: fundo transparente e 3× o tamanho de uso (o
logotipo do topo aparece com 40px de altura, então 120px).

## A imagem do herói

O herói hoje é uma composição em SVG desenhada no código (`ArteHeroi`, em
`src/componentes/loja/arte.tsx`), que é a "peça sendo impressa".

Para trocar pelo logotipo, coloque `marca/heroi.svg` (ou `.png`, com pelo menos
1200px de largura). **Pense duas vezes:** quem chega pelo Instagram já sabe de
quem é a página, e o espaço mais valioso do site mostrando a marca de novo é
espaço que não está mostrando uma peça. Uma foto boa de produto costuma vender
mais ali do que o logotipo.

## O favicon

Já existe um, em `src/app/icon.svg` — o "I" com o pingo, tirado do próprio
logotipo, em navy sobre areia. O Next serve esse arquivo como ícone da aba e do
atalho de celular sozinho, sem configuração.

Para trocar pelo seu: **substitua `src/app/icon.svg`** (ou troque por
`src/app/icon.png`, quadrado, 512×512). Não precisa mexer em `layout.tsx`.

Se quiser também o `.ico` clássico (Windows antigo, alguns leitores de feed),
o arquivo vai em `src/app/favicon.ico`.
