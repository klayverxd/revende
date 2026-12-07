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

## O logotipo do cabeçalho

Antes de 2026-12-07 a assinatura do topo **não era imagem**: é texto em Kanit mais o pingo
desenhado em CSS (`Marca`, em `src/componentes/loja/marca.tsx`). É de propósito —
texto é selecionável, achável pela busca do navegador, não borra em tela de alta
densidade e não pesa nada no 4G.

Para trocar pelo arquivo do logotipo:

| Coloque aqui | Formato | Observação |
|---|---|---|
| `marca/logo.svg` | SVG | o ideal: nítido em qualquer tamanho, poucos kB |
| `marca/logo.png` | PNG com fundo transparente | só se não houver SVG; mande a 3× a altura final (ex.: 120px de altura para usar a 40px) |
| `marca/logo-claro.svg` | SVG | versão para fundo escuro (rodapé e faixas navy), se as cores do logotipo não sobreviverem lá |

**O que vale a pena saber antes:** um logotipo em imagem no cabeçalho custa uma
requisição a mais no carregamento e some da busca do navegador. Se o arquivo for
SVG e leve, a diferença é pequena. Se for PNG pesado, o topo do site passa a
depender dele para aparecer completo.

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
