# Oito direções para a Vitrine — comparação

> **Decidido em 2026-11-28.** O usuário escolheu três — **Minimalista divertido,
> Formas orgânicas e Playful 3D** — e pediu uma junção. Ela virou o site de
> verdade, em `apps/vitrine/src/app/(loja)/`, sob a tese *"a linha vira objeto"*
> (fio → forma → volume). As regras definitivas estão em
> `.claude/skills/design-vitrine/SKILL.md`.
>
> Este documento continua valendo como **registro da comparação**, não como
> plano. As oito amostras seguem em `/amostras`, congeladas, com o catálogo
> antigo em `src/dados/amostras.json` — não as evolua.

Amostras em `apps/vitrine`, rota `/amostras`. Para ver: `npm run dev -w apps/vitrine`
e abrir `http://localhost:3001/amostras` — **no celular primeiro**, que é por onde
quase todo cliente chega.

Screenshots em `docs/vitrine/amostras/<direção>/`: `primeira-tela.jpg` (390px, a
tela que decide), `celular-neutro.jpg`, `celular-360.jpg`, `celular-natal.jpg`,
`celular-religioso.jpg` e os equivalentes em desktop. Estão a 50% do tamanho e em
JPEG: 6 MB no lugar de 30 MB, porque o repositório é público e o que decide aqui é
a leitura, não o pixel exato.

**Nenhuma direção foi escolhida.** A escolha é sua; abaixo está o que mediu, o que
apareceu e uma recomendação.

---

## Como as oito foram comparadas

Todas usam **o mesmo catálogo fictício**, as **mesmas seis peças**, as **mesmas duas
seções** e os **mesmos quatro temas sazonais**. Muda só a direção visual. Cada uma
foi construída primeiro em 390px e tem seletor de tema na própria página.

As medições abaixo saíram do **build de produção**, não do servidor de
desenvolvimento, com as páginas renderizadas — não do código.

| Direção | Peso da 1ª carga | Rolagem lateral em 360px | Textura de camada | Alvos < 44px |
|---|---:|:---:|:---:|---:|
| Swiss Modernism | **110 kB** | não | ok | 0 |
| Soft 3D / Clay | 111 kB | não | ok | 1 |
| Playful 3D | 111 kB | não | ok | 0 |
| Minimalista divertido | 113 kB | não | ok | 1 |
| Neo-brutalismo | 113 kB | não | ok | 2 |
| Formas orgânicas | 115 kB | não | ok | 3 |
| Tradicional | 116 kB | não | ok | 2 |
| Retropop | **161 kB** | não | ok | 0 |

**Nenhuma das oito rola na horizontal** em 360, 390 ou 1440px.

**Os 48 kB a mais da Retropop têm uma causa só:** ela é a **única** que usa a
biblioteca `motion`. As outras sete fizeram as mesmas microinterações — botão que
comprime, contador que pula, toast, peça que imprime camada por camada — só com CSS.
Isso é uma conclusão da exploração inteira, não da Retropop: **a Vitrine não precisa
da `motion`.**

Os alvos pequenos são poucos e pontuais (link de rodapé, seta de carrossel); valem
um ajuste em qualquer direção escolhida, não são argumento contra nenhuma.

---

## O que todas descobriram sozinhas

Três coisas apareceram em direções independentes, por caminhos diferentes. Elas
deixaram de ser detalhe de uma amostra e viraram **regra da Vitrine**:

1. **O azul é a ação; a época é a decoração.** Seis das oito chegaram a isso sem
   combinar. O botão de comprar não muda de cor em dezembro. É o que mantém a marca
   reconhecível enquanto a loja troca de roupa quatro vezes por ano.

2. **O tema sazonal precisa ser um fato, não um enfeite.** A melhor formulação veio
   da Swiss: a estação é **o filamento que está carregado na impressora**. A loja não
   "fica natalina"; a máquina está com outro rolo. A Playful 3D chegou perto com o
   "Rolo da vez".

3. **A data religiosa é o teste que separa as oito.** Toda direção precisou de um
   freio explícito para batizado, comunhão e crisma. Quem não tinha esse freio não
   passaria.

---

## Uma a uma

Ordem: da que mais me convenceu à que menos, olhando o celular.

### 1. Minimalista divertido · `/amostras/minimalista`
**Space Grotesk**, uma família só. Branco, preto, e cor em exatamente três lugares:
a ação, o fio e o preço de promoção.

**O gesto:** o filamento é uma linha contínua de 2px que desenha o site inteiro — o
ícone de 16px, o card de 168px e a peça de 360px têm todos o mesmo traço, porque o
SVG usa `non-scaling-stroke`. A peça do topo é impressa em vaivém, 15 camadas,
geradas por código: é a trajetória real do bico. A manchete é *"Tudo aqui sai de uma
linha só."*

**Por que funciona:** não são cinco truques, é uma ideia reaparecendo. Lê-se em três
segundos no celular, e o que a distingue — o fio — é também o que explica o produto.

**Na data religiosa é a melhor das oito:** uma cruz em traço fino, discreta. O
perigo das outras (festa, cor chapada, volume de brinquedo) simplesmente não existe.

**O risco, honesto:** é a direção que mais depende de execução. Se alguém trocar os
desenhos de linha por foto de produto, sobra um e-commerce branco qualquer. A regra
do traço contínuo de 2px precisa virar norma escrita se esta for a escolhida.

### 2. Swiss Modernism · `/amostras/swiss`
**Schibsted Grotesk**, uma família, um arquivo. A mais leve das oito.

A grade é visível de verdade — fios de 1px numa camada fixa, 4 colunas no celular,
12 no desktop. **A cor é sinal em três canais que nunca se misturam:** azul = ação,
tema = campanha, cor do filamento = material. Daí o achado mais elegante da
exploração inteira: **o produto esgotado perde o azul porque perdeu a ação.** O
estado se explica sem inventar cor nova.

**O ponto de calor**, que era o risco que ela tinha de enfrentar: um bloco "Como
trabalhamos" com uma frase em primeira pessoa e uma linha de filamento que é o **único
elemento autorizado a cruzar os fios da grade** — e que termina exatamente no link
"Falar com a gente". Abaixo dela, os números voltam à régua: *2 impressoras, 40 peças
por semana, resposta em até 2 h*. O negócio fala de si com dados, que é o jeito suíço
de ser humano.

**Na data religiosa fica melhor, não pior:** uma crisma pede silêncio, e silêncio é o
que ela faz de nascença.

**O risco:** se você quiser "fofo", esta não é a direção — e nenhum ajuste a torna
fofa sem matá-la.

### 3. Neo-brutalismo divertido · `/amostras/brutalista`
**Archivo**, uma família. Azul chapado, amarelo, preto grosso, sombras sólidas.

É a que mais chama atenção numa rolagem de Instagram, com folga. O botão afunda ao
toque de verdade (deslocamento + sombra encurtando), e nada depende de passar o
mouse.

**O tema religioso reescreve as seis variáveis da direção** — sombra preta de 5px
vira lavanda de 3px, nada fica girado, somem a caixa alta e a grade de fundo. É a
mesma página, com os mesmos componentes e a mesma letra; ela só para de gritar.

**O risco, nas palavras de quem a construiu:** mesmo no modo sóbrio, o preto grosso
ainda é mais presente do que se espera de uma lembrança de batizado. Se o consignado
e as datas religiosas forem parte grande da venda, isso pesa.

### 4. Tradicional · `/amostras/tradicional`
**Source Serif 4** (inclusive em itálico) + **Libre Franklin**. Serifa, grade
simétrica, busca no topo, faixa de confiança.

Parece uma loja de verdade, de quem entrega. A régua ornamental **é feita de linhas
de camada** — o enfeite clássico e a impressão 3D viraram a mesma coisa. O artesanal
não está num selo: está no prazo real de cada peça, na nota do ateliê em itálico, e
em *"2 pessoas, 3 impressoras, 41 peças"*.

A oferta tem cor própria e fixa, que não muda com a época — "oferta" sempre significa
a mesma coisa.

**Onde vai bem e mal:** religioso é onde ela brilha (sóbria por natureza); **Natal é
onde vai pior** — a base é imóvel de propósito, então dezembro quase não muda de cara.

**A fragilidade honesta:** o que a diferencia de um e-commerce de prateleira é
**texto**, não forma. Se alguém "limpar" o prazo por peça e os números do negócio,
ela desaba em genérica. A identidade mora em linhas fáceis de apagar.

### 5. Formas orgânicas · `/amostras/organica`
**Fraunces** + **Hanken Grotesk**. A Fraunces tem a deformação orgânica *dentro* da
letra (eixos `SOFT` e `WONK`) — é a mesma ideia que o card faz ao toque, quando o
raio do blob muda.

O bico extruda um fio que contorna o blob inteiro, e dentro dele uma peça aparece
camada por camada. O título leva um sublinhado desenhado à mão.

**O risco, nomeado por quem a construiu:** *o que salva não é o blob, é o blob com
linha de camada.* Se alguém depois suavizar a paleta ou tirar a textura, ela desaba
para genérica em uma semana. É a mais frágil à diluição.

### 6. Retropop · `/amostras/retropop`
**Baloo 2** + **Nunito**. Creme, laranja queimado, mostarda, listras diagonais e grão.

Resolveu bem o risco dela com uma regra escrita no CSS e aplicada em todo lugar: **o
quente decora, o azul age.** Conferiu por estilo computado que nos quatro temas o
botão continua azul. No tema religioso, recua bolinhas, listras e grão a um terço da
força.

**Os dois problemas são reais:** é **50 kB mais pesada** que as outras, por causa da
`motion` que só ela usa; e a textura diagonal atrás do texto deixa a primeira tela
mais agitada que as demais — o que é a graça da direção e também o seu custo.

### 7. Soft 3D / Claymorphism · `/amostras/clay`
**Fredoka** + **Rubik**. Massinha: cantos muito arredondados, sombra interna e
externa, pastéis.

É a única que **mediu o contraste no navegador em vez de estimar**, nos quatro temas.
O pior par do site é 4,60:1 — passa. Conseguiu isso com duas regras duras: pastel é
fundo e nunca tinta; e **a sombra nunca é informação**.

**O risco é estrutural, não de acabamento.** Para passar no contraste, todo controle
precisou de borda de 2px. Mas a sombra macia como única pista de clique **é** a
assinatura do claymorphism. Nas palavras de quem a construiu: se na revisão alguém
disser "tira essas bordas", a direção reprova no mesmo dia.

Também é a menos sóbria para batizado e crisma — pastel com volume lê como aplicativo
infantil — e a mais cara de pintar: mais de 40 caixas com sombra numa grade de seis.

### 8. Playful 3D · `/amostras/playful3d`
**Rubik** + **Manrope**. A produção inteira em isometria: mesa, bico, filamento e as
seis peças do catálogo desenhadas em perspectiva, com as linhas de camada na
inclinação de cada face.

Tecnicamente é a mais caprichada: nenhuma biblioteca 3D, nenhuma imagem, paralaxe
sem re-renderizar, e a geometria foi conferida por cálculo (achou e corrigiu o bico
enfiado dentro da peça e peças flutuando fora da plataforma).

**Mas é a que menos se parece com uma loja.** Na primeira tela do celular, a mesa de
impressão ocupa quase tudo e as peças somem — o visitante vê a máquina, não o que
pode comprar. E o problema de escala é sério: seis peças desenhadas à mão funcionam
numa amostra; 200 produtos, não. Com foto real, a direção precisaria de palco
isométrico com luz idêntica em todas as fotos.

---

## Recomendação

**Minimalista divertido**, com **Swiss Modernism** como segunda.

O porquê, na ordem em que pesa:

1. **O negócio precisa ser divertido, criativo e confiável ao mesmo tempo.** A
   Brutalista é divertida mas não confiável; a Tradicional é confiável mas não
   divertida; a Swiss é confiável e criativa mas não divertida. A Minimalista é a
   única que entrega os três — e a diversão dela não é enfeite, é o produto
   explicado.

2. **Ela veste as quatro datas sem concessão.** Todas as outras precisaram de um
   freio para a data religiosa. Esta não precisou: uma cruz em traço fino já é
   sóbria. Como você vende lembrancinha de batizado, comunhão e crisma, isso vale
   muito.

3. **É leve e envelhece bem.** 113 kB, zero imagem, zero biblioteca de animação.

4. **Funciona com foto real depois.** O fio continua vivo na moldura, no divisor e
   nos ícones mesmo quando a foto da peça entrar. A Playful 3D e a Clay não têm essa
   saída fácil.

**Se você quiser mais presença no feed do Instagram do que sobriedade**, a escolha é
a **Brutalista** — e aí é preciso aceitar que a data religiosa sempre será uma
concessão.

**Se o que mais importa for parecer uma loja séria de quem entrega no prazo**, é a
**Swiss**, aceitando que ela nunca será fofa.

---

## Antes de construir a escolhida

Independentemente da direção:

- **Não use a `motion`.** Sete das oito provaram que CSS basta, por 48 kB a menos.
- **Escreva a regra do azul** (ação) contra a cor da época (decoração) na skill
  `design-vitrine`, antes de qualquer tela definitiva.
- **Decida o verde do WhatsApp.** É a única cor que não obedece ao tema sazonal, em
  todas as direções. Mantido por reconhecimento, mas destoa fora do Natal.
- **Decida o símbolo religioso.** Todas optaram por discrição (arco, cruz fina, roxo
  sóbrio). Quem quer símbolo explícito vai achar tímido — é decisão de produto.
- **Ajuste os alvos de toque** abaixo de 44px da direção escolhida (são 1 a 3, em
  link de rodapé e seta de carrossel).
- **`.trilho` e `.camadas` estão fora de `@layer`** no `globals.css` e ganham de
  qualquer utilitário do Tailwind. Com uma direção só sobrando, vale envolvê-las em
  `@layer components` e reverificar.
- **Cuidado com o atalho `background:`**: ele apaga o `background-image` do
  `.camadas` em silêncio. Aconteceu em três das oito; agora todas usam
  `background-color`. Se a textura sumir no futuro, é aqui que se olha primeiro.
