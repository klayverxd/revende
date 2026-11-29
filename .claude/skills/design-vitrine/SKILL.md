---
name: design-vitrine
description: Regras de design, layout e microinterações do SITE DE VENDAS (Vitrine) da Imprimimos 3D (apps/vitrine): páginas públicas, seções com capas divisórias, cards de produto, carrinho, temas sazonais e as amostras de direção visual. Use sempre que mexer em apps/vitrine ou em qualquer tela pública de venda. NÃO use para o sistema interno (use design-sistema).
---

# Design da Vitrine – Imprimimos 3D

## Estado atual: exploração

A direção visual da Vitrine **ainda não foi escolhida**. O trabalho atual é produzir
**amostras** para o usuário comparar. Não construa a vitrine completa antes de ele
escolher uma direção. Quando ele escolher, substitua a seção "Direções em teste" por
regras definitivas e registre a decisão em `docs/design-decisoes.md`.

## Prioridade máxima: celular

**O layout mobile é a prioridade número um da Vitrine.** A maioria dos visitantes chega
pelo Instagram e pelo WhatsApp, no celular. Toda tela é desenhada, construída e avaliada
**primeiro em 390px** (com teste em 360px); o desktop é uma adaptação depois.

- **Zona do polegar:** ações principais (adicionar ao carrinho, ver carrinho, finalizar
  pelo WhatsApp) ao alcance do polegar, na parte de baixo da tela; barra inferior fixa
  com o carrinho e o botão de pedir quando fizer sentido.
- **Alvos de toque** de no mínimo 44×44px, com espaço entre eles; nada depende de hover.
  Todo efeito de hover precisa de um equivalente no toque (estado pressionado).
- **Gestos naturais:** carrosséis com deslizar horizontal e encaixe (*scroll snap*),
  galeria de fotos com deslizar, chips de filtro em linha rolável.
- **Leitura no celular:** texto de corpo com no mínimo 16px, títulos que não quebram em
  excesso, nada de texto sobre arte sem contraste; capas de seção legíveis em 390px.
- **Peso e velocidade no 4G:** imagens WebP no tamanho do celular, carregamento
  preguiçoso abaixo da dobra, poucas fontes, animações leves (transform e opacity).
- **Navegação curta:** do Instagram ao produto e ao WhatsApp em poucos toques; busca e
  categorias sempre acessíveis no topo.
- **Avaliação:** toda revisão e todo screenshot começa pelo celular; uma direção que só
  fica bonita no desktop é descartada.

## O que a marca precisa transmitir

- **Impressão 3D feita à mão por um casal**, divertida, criativa e confiável.
- **Coringa para o ano todo:** a mesma base precisa vestir bem Natal, Páscoa, Dia das
  Mães, Dia dos Pais, **Dia dos Professores**, Dia das Crianças, datas **religiosas**
  (batizado, primeira comunhão, crisma), aniversários, casamentos e geek.
- **Âncora da marca:** o azul `#1E56D6` e o nome Imprimimos 3D aparecem em todas as
  direções. As demais cores variam por direção e por tema sazonal.
- **Motivos próprios da impressão 3D**, presentes em todas as direções como assinatura:
  linhas de camada (listras finas horizontais), o filamento como uma linha contínua que
  desenha formas, o bico, peças "sendo impressas" camada por camada. Nada de clip-art
  genérico, personagens licenciados ou fotos de banco de imagens.

## Estrutura (vale para qualquer direção)

- **Home em seções**, como a estrutura da Shopee: cada seção é uma coleção (ocasião,
  data sazonal ou categoria) com uma **capa divisória** (arte de abertura com título,
  subtítulo e chamada) seguida de um carrossel ou grade de produtos.
- As capas são **dados**, não código fixo: título, subtítulo, arte (imagem ou composição
  gerada por CSS/SVG), tema de cor e ordem. Trocar a época do ano = trocar capas e tema.
- **Temas sazonais como "pele":** um conjunto pequeno de tokens (cor de destaque, cor de
  fundo da capa, 1–2 elementos decorativos) aplicado via atributo, por exemplo
  `data-tema="natal"`, no site inteiro ou só numa seção. A base (tipografia, grade,
  componentes) nunca muda com a época.
- **Mobile primeiro** (ver "Prioridade máxima: celular").
- **Funcional sempre:** em poucos segundos o visitante encontra produto, preço e o botão
  de pedir. O carrinho finaliza pelo WhatsApp com mensagem pronta.

## Direções em teste (amostras)

Cada amostra deve parecer um site de verdade, não um mood board.

**A. Neo-brutalismo divertido (Playful Brutalism)**
Bordas pretas de 2–3px, sombras sólidas deslocadas (ex.: `4px 4px 0 #0a0a0a`), cores
chapadas e saturadas com o azul da marca como cor principal, tipografia display pesada
e grande, selos e etiquetas levemente girados, grade visível. Botões que "afundam" ao
clicar (deslocamento + sombra encurtando).

**B. Retropop**
Paleta quente inspirada nos anos 60–70 (creme, laranja, mostarda) contrastando com o
azul da marca, tipografia display arredondada, formas de pílula e arcos, padrões de
bolinhas e listras (que conversam com as linhas de camada), textura de grão sutil.

**C. Formas orgânicas**
Formas fluidas (blobs), cantos muito arredondados, cores mais suaves com o azul como
âncora, tipografia amigável, elementos que se deformam levemente ao passar o mouse.

**D. Tradicional (loja de confiança)**
Serifa clássica nos títulos, grade simétrica, muito branco, molduras discretas, selos
de garantia e prazo, o azul da marca como cor dominante e sóbria. Fala "negócio
sério, entrega no prazo, pode comprar". *Risco:* vira e-commerce genérico de
prateleira se o artesanal não aparecer — o feito à mão precisa estar visível.

**E. Minimalista divertido**
Base minimalista de verdade (muito espaço, poucos elementos, tipografia neutra bem
ajustada) com **um** gesto divertido por tela: um detalhe que se move, uma cor que
aparece só no ponto certo, um desenho de linha contínua. *Risco:* a diversão precisa
ser real e intencional; senão é só minimalismo sem graça, e aí a direção não se
distingue da Tradicional.

**F. Soft 3D / Claymorphism**
Superfícies de massinha: cantos muito arredondados, sombra interna **e** externa
suaves, cores pastel saturadas, objetos que parecem moldáveis e com volume. É a
direção que mais conversa com o produto — a peça impressa tem volume de verdade.
*Risco:* contraste baixo é o pecado nativo do estilo, e sombra macia não pode ser o
único sinal de que algo é clicável. Precisa de borda ou texto para sustentar o AA.

**G. Swiss Modernism (estilo internacional)**
Grade rígida e visível, tipografia grotesca neutra, hierarquia só por tamanho e peso,
alinhamento à esquerda, muito espaço em branco, zero ornamento. A cor é sinal, nunca
decoração. *Risco:* é fria, e o negócio é "feito à mão por um casal" — precisa de um
ponto de calor deliberado para não parecer uma consultoria.

**H. Playful 3D**
Objetos tridimensionais de verdade na composição: peças em perspectiva, sombras com
direção consistente, profundidade em camadas, elementos que giram e saltam levemente
ao toque. *Risco:* peso e desempenho no 4G, e a tentação de usar render genérico em
vez das peças que a oficina realmente faz.

Para todas, use fontes gratuitas (Google Fonts, licença OFL), com fallback. Evite
fontes onipresentes como única personalidade (Inter, Roboto, Poppins).

## Microinterações (catálogo para as amostras)

- Adicionar ao carrinho: o botão reage (compressão e retorno) e o contador do carrinho "pula".
- Card de produto: no hover, leve elevação ou inclinação coerente com a direção
  (na brutalista, a sombra sólida cresce).
- Seletor de cor com amostras redondas de filamento; a foto ou ilustração troca de cor com transição.
- Filtros em chips com troca animada da grade (animação de layout).
- Capa de seção: um elemento "imprime" camada por camada **uma vez** quando entra na tela.
- Skeleton de carregamento com padrão de linhas de camada.
- Toast "Adicionado" com ícone animado.

Limites: interações até 300 ms; nenhuma animação em loop contínuo; nada que atrase o
acesso a produto e preço; `prefers-reduced-motion` troca tudo por mudanças instantâneas
ou fades curtos. Use Motion (motion.dev).

## Entregável das amostras

- Rota `/amostras` com um índice e uma página por direção: `/amostras/brutalista`,
  `/amostras/retropop`, `/amostras/organica`, `/amostras/tradicional`,
  `/amostras/minimalista`, `/amostras/clay`, `/amostras/swiss`, `/amostras/playful3d`.
- Cada página contém: topo/hero, **duas capas de seção** (uma neutra e uma sazonal),
  grade de 6 produtos fictícios, um card de produto em todos os estados (normal, hover,
  promoção, esgotado), um trecho de página de produto com seletor de cor e o carrinho
  com a microinteração.
- Um **seletor de tema sazonal** na página (Neutro, Natal, Dia dos Professores, Religioso)
  para provar que a direção é coringa.
- Dados fictícios locais (JSON), sem Supabase. Imagens de produto como composições
  CSS/SVG ou placeholders neutros; nenhuma marca ou personagem de terceiros.
- As amostras são construídas **primeiro para o celular (390px)**; o desktop é a
  adaptação.
- Todas usam o **mesmo catálogo fictício** (`src/dados/catalogo.ts`) e os mesmos
  quatro temas sazonais: o que muda entre elas é só a direção visual, para a
  comparação ser honesta.
- Screenshots de cada amostra **primeiro em celular (390px)** e depois em desktop
  (1440px), com e sem tema sazonal, salvos em `docs/vitrine/amostras/`.
- Cada amostra precisa mostrar no celular: a barra inferior com carrinho, o carrossel
  com deslizar, o estado pressionado dos botões e uma capa de seção legível.
- `docs/vitrine/amostras.md` comparando todas, **começando pela experiência no
  celular**: pontos fortes, riscos (legibilidade, contraste, desempenho, toque,
  adequação às datas religiosas) e uma recomendação.

## Qualidade mínima

Contraste WCAG AA (cuidado com cores saturadas e texto sobre capas), foco visível,
responsivo até 360px, imagens WebP responsivas, Lighthouse de desempenho bom no celular.
