# Imprimimos 3D — contexto do projeto para o Claude Code

## O que é este projeto

Sistema de gestão da **Imprimimos 3D**, empresa de impressão 3D FDM. Cobre a cadeia
inteira: orçamento → cálculo de custo → produção → acabamento → entrega → financeiro,
mais o **consignado** (lojas parceiras, envios, conferências, acertos) e o controle
de **insumos** (principalmente filamentos). O repositório está virando um **monorepo**
com dois apps: o **sistema** interno (este app) e a **Vitrine** (site de vendas). O
**portal do consignatário** (link por token) fica no sistema.

O projeto nasceu como "Revendê" (só consignação). Está sendo renomeado para
**imprimimos**; ver "Pendências".

---

## Fonte da verdade e skills

- **Requisitos:** `docs/requisitos-ecossistema.md`. Ele **substitui** o plano antigo
  (`~/.claude/plans/ideias-quero-novo-nome-ancient-panda.md`) e as decisões de escopo
  que existiam em versões anteriores deste arquivo. Em conflito, vale o documento.
  Leia a seção do módulo que for mexer; não precisa ler o documento inteiro a cada tarefa.
- **Produto (para o Impeccable):** `PRODUCT.md`.
- **Decisões de design já tomadas:** `docs/design-decisoes.md`.

Skills do projeto (`.claude/skills/`):

| Skill | Use quando |
|---|---|
| `design-sistema` | qualquer tela, componente, estilo, documento ou PDF do **sistema** e do portal |
| `design-vitrine` | qualquer coisa do **site de vendas** (`apps/vitrine`), amostras e temas sazonais |
| `gsap-*`, `motion-dev-animations`, `transitions-agent` | timing, curvas e acessibilidade de animação (instaladas; a Vitrine aplica a orientação **sem** as bibliotecas — ver `design-vitrine`) |
| `regras-calculadora` | qualquer coisa de custo, preço, calculadora, placas, margens, canais |
| `regras-consignado` | lojas, envios, devoluções, conferências, acertos, comissão, portal do lojista |
| `regras-filamentos` | módulo de filamentos: rolos, marcas, compras a caminho, acabados, alertas |
| `fluxo-git-deploy` | branches, commits, migrations, deploy, tags, backups |
| `auditoria-seguranca` | somente quando o usuário pedir uma auditoria de segurança |

A skill **`impeccable`** (`/impeccable critique`, `audit`, `polish`, `animate`) existe,
mas está instalada no perfil do usuário (`~/.claude/skills/`), não no repositório.

---

## Regras de trabalho (sempre)

1. **Commit e push direto na `main`**, que é deploy em produção (Vercel). Branch
   própria (`feat/...`) **só quando o usuário pedir** — decisão dele em 2026-12-08.
   Código que depende de migration nova espera o usuário aplicá-la antes de subir.
   Detalhes na skill `fluxo-git-deploy`.
2. **Planeje antes de refatorações grandes:** descreva o plano, as migrations e os
   riscos e espere aprovação antes de alterar código.
3. **Rode `npm run verify` antes de cada commit.**
4. **Migrations:** só compatíveis com o código anterior (adicionar, nunca remover algo
   em uso no mesmo passo). Nunca aplique migration em produção sem o usuário pedir.
5. **Nunca leia, exiba ou copie arquivos `.env*`** nem chaves. Se precisar de uma
   variável, peça ao usuário para conferir o valor; não peça o valor.
6. **Mensagens de commit em português**, no padrão já usado:
   `tipo(escopo): descrição` (ex.: `fix(calculadora): ...`, `feat(consignado): ...`).
7. Respostas e textos de interface em **português do Brasil**.

---

## Stack (versões reais, verificadas)

- **Next.js 15.5** com App Router e TypeScript 5.9 (`strict: true`)
- **React 19.2** (versão exata fixada, sem `^`)
- **Tailwind CSS 4.2** via `@tailwindcss/postcss` — **não existe `tailwind.config`**;
  a configuração vive em `src/app/globals.css` (tokens na skill de design)
- **Supabase** (PostgreSQL) com `@supabase/ssr` 0.10 — nunca `auth-helpers`
- **zod 4** + `react-hook-form` 7
- **recharts** 3 para gráficos
- **Playwright** para E2E, `node --test` para unitários
- Fonte **Geist** já carregada via `next/font` (`--font-geist-sans`)
- Hospedagem: Vercel + Supabase Cloud
- PWA: `public/manifest.json` + `public/sw.js` (esqueleto offline da contagem e os
  avisos). Na Tela de Início o nome é **Imprimimos3D**, sem espaço para caber
  inteiro (usuário, 2026-12-16). Os ícones saem do logo redondo branco sobre o
  azul por `node scripts/gerar-icones-app.mjs` — rodou de novo, suba a `VERSAO`
  do `sw.js`, senão o aparelho continua com os guardados. "Instalar app" fica na
  barra lateral e no menu **Mais** do celular (`@/modules/aparelho/instalacao`).
  O **favicon** (a aba) é redondo nos dois apps, e um diferente do outro para
  as abas não se confundirem (usuário, 2026-12-19): o do sistema é o logo
  branco num disco azul; o da Vitrine, o logo azul-escuro num disco branco.
  Sai do mesmo script, que grava `icon.svg` e `favicon.ico` nos dois apps

Identidade visual do sistema: skill `design-sistema`. **O tema escuro é o padrão**
(ardósia azulada, `canvas #232b3c`), com o claro no botão da barra superior e a
impressão sempre no claro. Os componentes leem só tokens — trocar de tema é trocar
valores no `globals.css`. Atenção aos **dois azuis**: `--color-primary` é
preenchimento (texto branco por cima) e `--color-accent` é texto e ícone; confundi-los
é o erro mais caro do tema escuro. **O vermelho e o âmbar agora têm o mesmo par**
(2026-12-02): `--color-danger`/`--color-warning` preenchem, `--color-danger-ink`/
`--color-warning-ink` escrevem. Em `text-*`, sempre a versão `-ink` — sem ela, texto
de 12px dava 4,21:1 e 3,19:1, abaixo do mínimo. Verde não tem par: verde não vira
texto. A paleta antiga (`marca-*`, #0C447C, #185FA5)
foi removida. A Vitrine tem identidade própria (skill `design-vitrine`).

---

## Arquitetura — a regra que importa

**Regra de ouro: `src/modules/**` não importa Supabase, React nem Next.**
Recebe dados, devolve números. É o que torna o cálculo testável e impede que a
mesma fórmula reapareça em várias telas.

```
src/
  app/
    (auth)/          login, register
    (app)/           sistema interno, rotas autenticadas (+ error.tsx, loading.tsx)
    (public)/
      r/[token]/     extrato/portal do consignatário — acesso por token, sem sessão
    auth/callback/   OAuth
  modules/           DOMÍNIO PURO, com testes
    acerto/          calcular.ts — COMISSAO e VALOR_MINIMO
    envio/           fechamento.ts — quando um envio encerra (modelo atual)
    estoque/         calcular.ts — disponibilidade canônica
    pedido/          status.ts — estados e colunas da esteira
                     financeiro.ts — receita, custo e lucro do pedido
                     mensagem.ts — os valores do pedido em texto, PARA O CLIENTE
    texto/           whatsapp.ts — formatar dinheiro e tempo para o WhatsApp
    preco/           canais.ts — preço na Shopee e no consignado a partir do líquido
    custo/           calcular.ts — motor ÚNICO de custo, usado por todas as telas
                     preco.ts — piso, arredondamento por canal, atacado, consignado
    consignado/      saldo.ts, conferencia.ts, vigencia.ts, acerto.ts, visita.ts
                     o livro por loja: saldo, vendidos, preço com vigência
    pix/             brcode.ts — Pix copia e cola, sem intermediador
    vitrine/         estrutura.ts — estados de entrega, temas, slug e ordem
    filamento/       estoque.ts — situação do rolo e da compra, ordem, indicadores
                     natureza.ts — lisa, outlet, bicolor, degradê: selo e amostra
    aviso/           mencao.ts — @nome: achar, sugerir, completar, destacar
                     aviso.ts — quem recebe e o texto do aviso
                     aparelho.ts — este aparelho recebe aviso? e se não, por quê
  lib/
    format.ts        fmtBRL, fmtData, parseNum, parseTempo, clamp, arredondar
    validacao.ts     primitivas zod + validar() para Server Actions
    tokens.ts        links públicos e rotas públicas
    db/
      types.ts       GERADO das migrations — não editar (npm run db:types)
      contrato.ts    asserções de tipo: schema × payloads do código
    queries/         I/O que alimenta os modules (estoque, modelo, esteira,
                     card, hoje) + erro.ts — exigirSemErro()
    supabase/        client.ts, server.ts, admin.ts
    utils/preco.ts   resolverPreco — hierarquia de preços
  components/
    ui/              a identidade do sistema: Button, Card, Input, Select,
                     Combobox, SegmentedControl, Modal, Badge, Toast, Chip,
                     DataTable, BulkActionBar, RowActionsMenu, FotoUpload,
                     Markdown, EditorMarkdown, AnimatedNumber
    layout/          AppShell, Sidebar, Topbar, BottomNav, nav-config
middleware.ts        proteção de rotas — raiz do projeto
```

### Monorepo (npm workspaces)

**Estrutura real de hoje** — o sistema ainda **não** foi movido para `apps/sistema`:

```
/                     package.json: é ao mesmo tempo o pacote do SISTEMA
                      e o workspace root ("workspaces": ["apps/*", "packages/*"])
  src/ public/ tests/ scripts/ middleware.ts …   o app do sistema, na raiz
  apps/
    vitrine/          site de vendas (Next 15 + Tailwind 4 + Motion), sem Supabase
  packages/
    tokens/           @imprimimos/tokens — nome da marca e o azul, só isso
  supabase/           migrations, um banco para os dois apps
  docs/  .claude/  .github/
```

Comandos: `npm run <script>` na raiz é o sistema; `npm run dev -w apps/vitrine`
sobe a Vitrine na porta 3001.

**Por que o sistema continua na raiz.** O `git mv` falhou porque o servidor de
desenvolvimento segurava `src/` e `tests/`; ver `docs/execucao/decisoes-pendentes.md`
(D6), que traz os comandos para concluir. O estado atual tem uma vantagem: **a
Vercel não precisa de mudança nenhuma.** Quando o sistema for para `apps/sistema`,
aí sim o Root Directory do projeto atual precisa virar `apps/sistema` **antes** do
merge na `main`, senão o deploy de produção quebra.

- A Vitrine lê apenas uma *view* pública (ex.: `catalogo_publico`) com RLS de leitura
  para anônimos, com só campos de cliente de produtos visíveis no site. Custos, margens
  e dados internos nunca entram nela. A Vitrine usa só a anon key.
- Na Vercel, cada app é um projeto com **Root Directory** próprio (`apps/sistema`,
  `apps/vitrine`). **Antes de mesclar o monorepo na `main`, o projeto atual da Vercel
  precisa ter o Root Directory alterado para `apps/sistema`**, senão o deploy de
  produção quebra.
- Módulos de domínio compartilhados (ex.: preço) podem migrar para `packages/` quando a
  Vitrine precisar deles; até lá ficam em `apps/sistema/src/modules/`.

### Fontes únicas — não recrie estas coisas

| Precisa de | Use | Nunca |
|---|---|---|
| Formatar moeda/data/percentual | `@/lib/format` | escrever `fmtCurrency` local |
| Ler texto numérico do usuário | `parseNum`, `parseTempo` | `parseFloat(x.replace(",", "."))` |
| Arredondar dinheiro | `arredondar(v, 2)` | `Number(v.toFixed(2))` |
| Calcular custo de produção | `@/modules/custo` | calcular dentro de componente |
| Estoque disponível | `@/lib/queries/estoque` | reimplementar a fórmula |
| Saber se um envio encerrou | `@/modules/envio/fechamento` | repetir o `every(...)` |
| Calcular acerto | `@/modules/acerto/calcular` | inline na action |
| Código de produto novo | `gerarCodigoModelo()` | `.order("codigo").limit(1)` |
| Validar input de action | `@/lib/validacao` | confiar no formulário do cliente |
| Rota pública / link por token | `@/lib/tokens` | lista inline no middleware |
| IDs gerados no cliente | `crypto.randomUUID()` | contador em variável de módulo |
| Estado de entrega, tema sazonal, slug, ordem | `@/modules/vitrine/estrutura` | repetir a lista numa tela |
| Dados da área do site | `@/lib/queries/vitrine` | consultar `vitrine_*` na página |
| Situação de rolo, alerta de marca, consumo, **o que comprar por cor** | `@/modules/filamento/estoque` | recalcular na tela |
| Outlet, bicolor, degradê: rótulo, selo, amostra, cores exigidas | `@/modules/filamento/natureza` | testar o nome do tom ("troca de cor") |
| Saldo de uma loja, vendidos, preço vigente | `@/modules/consignado` | somar `envio_item` na tela |
| Pix copia e cola | `@/modules/pix/brcode` | montar o EMV à mão |
| Tela que depende de migration não aplicada | `MigrationPendente` + `carregarOuPedirMigration` | deixar cair no `error.tsx` |
| Piso, atacado, canal, arredondamento | `@/modules/custo/preco` | tabela de taxa no componente |
| Orçamento em texto para WhatsApp (entre os donos) | `@/modules/custo/orcamento` | montar a mensagem no componente |
| Valores do pedido em texto **para o cliente** | `@/modules/pedido/mensagem` | mandar o orçamento, que leva custo e ganho |
| Dinheiro e tempo dentro de texto de WhatsApp | `@/modules/texto/whatsapp` | `fmtBRL`, que é para a tela |
| Canais e markups configurados | `@/lib/queries/calculadora` | ler `config_canal` na página |
| Frase do histórico do card | `@/modules/pedido/atividade` | montar o texto no componente |
| Ver uma imagem em tamanho grande | `VisualizadorImagem` (`@/components/ui`) | mandar o usuário abrir a URL assinada numa aba |
| Fotos do produto: teto, ordem, capa, caminho no bucket | `@/modules/produto/fotos` + `fotos-actions.ts` | gravar `modelo.foto_url` à mão |
| Rótulo de prioridade e de pagamento | `@/modules/pedido/status` | copiar o mapa na tela |
| Placas da calculadora → motor, material de cada placa, materiais do lote | `@/modules/calculadora/placas` | montar `materiais` na tela |
| Quem é do workspace (responsável, autor, @) | `carregarPessoas` (`@/lib/queries/pessoas`) | ler `membro_equipe` + `getUser` na página |
| Quem foi marcado num texto | `extrairMencoes` (`@/modules/aviso/mencao`) | regex na action ou lista mandada pelo navegador |
| Avisar alguém (sininho + aparelho) | `avisarMencoes`/`avisarResponsavel` (`@/lib/avisos/card`) | inserir em `notificacao` à mão |
| Gravou algo que aparece no site (produto, preço, foto, seção, categoria, tag, filamento) | `avisarSite()` (`@/lib/vitrine/avisar-site`) junto do `revalidatePath` | esperar os 10 minutos da Vitrine |
| Dados para o Google na Vitrine (loja, produto, migalha) | `apps/vitrine/src/dados/seo.ts` + `DadosEstruturados`; canônico em cada página | `alternates.canonical` no layout (vira o canônico de todas) |

---

## Banco de dados

Migrations em `supabase/migrations/`, aplicadas **à mão, uma por vez, no SQL Editor
do Supabase**, em ordem de nome de arquivo. `010b_pedido_tables.sql` tem esse nome de
propósito (cria `pedido`/`pedido_item` entre a 010 e a 011, que já fazem `ALTER TABLE`
nelas). O CI valida que um Postgres limpo aceita todas as migrations.

### O repositório descreve a produção — conferido, não suposto

Parte do banco de produção foi criada à mão no painel. Em 2026-11 a produção foi
comparada coluna a coluna com o que as migrations produzem, e as divergências foram
levadas **para o repositório** (nunca o contrário):

- **`010b`** cria `pedido`/`pedido_item` *como existem em produção*: `status`, `canal`,
  `prioridade`, `status_pagamento`, `forma_pagamento` e `tipo` são **TEXT** (não enum),
  as datas são **TIMESTAMPTZ**, `numero_pedido` tem `UNIQUE` global.
- **`017b`** e **`024`** reconciliam o resto: colunas que faltavam, trigger duplicado,
  enums órfãos, uma coluna feita à mão (`modelo.is_coringa`, sem uso no código).
- **`022`** valida os valores de pedido com **CHECK**, que produção nunca teve. A lista
  é a de `src/modules/pedido/status.ts`, e o teste confere que as duas são idênticas.

Para conferir de novo: `supabase/consultas/conferir_producao_estrutura.sql` e
`conferir_producao_regras.sql` (só leem). `tests/integration/producao.test.ts` simula o
caminho que a produção percorreu — inclusive a versão antiga da 010b que chegou a rodar
lá — e prova que as migrations seguintes aplicam por cima.

**Migrations com trava de segurança** (`019`, `022`): se encontram dado sujo, não criam
o índice/CHECK e emitem `WARNING` — que o editor do Supabase pode não exibir. Depois de
rodar, confira pela consulta se foram criados.

### Estado da produção

**Conferido em 2026-12-02 pela consulta, não por memória:** da `018` à `035`,
**tudo aplicado**, com um único buraco — `filamento_config.limite_compra`, que
entrou na `026` depois de ela já ter rodado. Conserta com
`supabase/consultas/alinhar_filamentos.sql`, que é idempotente e seguro de rodar
sempre.

**A `036` está aplicada** (2026-12-07, junto com o `alinhar_filamentos.sql`, que
fechou o buraco do `limite_compra`). É a view `cores_publicas`, do leque
"Nossas cores" da Vitrine, no ar com 46 cores. A loja está publicada
(`vitrine_config`: `imprimimos-3d`). O projeto da Vitrine na Vercel tem
`SUPABASE_URL`, `SUPABASE_ANON_KEY` e `VITRINE_LOJA_SLUG`, só em Production.
Quando a leitura falha, o motivo fica no log com o prefixo `[cores]`.

**A `037`, a `038` e a `039` estão aplicadas** — o usuário rodou as três
em 2026-12-16 e cadastrou as variáveis VAPID na Vercel no mesmo dia. **Não
conferido pela consulta ainda**; na próxima migration, rode
`conferir_migrations_aplicadas.sql` antes, como sempre.

**A `037`** (escrita em 2026-12-08): várias fotos por produto
(`modelo_foto`), a view pública `fotos_publicas` com a galeria e o bucket
`produto-fotos` fechado por workspace. Procedimento e conferência em
`docs/migrations-pendentes.md`. Sem ela nada quebraria: o sistema
mostraria a foto única com um aviso, e a Vitrine, só a capa.
A galeria é uma view à parte, não coluna na `catalogo_publico`, porque
**toda migration da 025 em diante precisa rodar de novo** (há teste) e
`CREATE OR REPLACE VIEW` não tira coluna.

**A `038`** (escrita em 2026-12-10): avisos de @menção e
de responsável — `notificacao` (o sininho), `push_inscricao` (os
aparelhos), `pedido_comentario.mencoes` e `pessoas_do_workspace()`. Não
depende da 037. Para o aviso chegar no aparelho, além da migration, as três
variáveis VAPID na Vercel — procedimento em `docs/migrations-pendentes.md`.

**A `039`** (escrita em 2026-12-11): a natureza da cor do
filamento (`filamento_tom.natureza`: lisa, outlet, bicolor, degradê), a
compra de outlet sem cor (`filamento_compra.outlet`, com `tom_id` nulo até
chegar) e o outlet fora do "Nossas cores" do site. Renomeia "Laranja, troca
de cor" para **Laranja outlet** e "Azul e verde, troca de cor" para **Azul e
verde, bicolor**. Não depende da 037 nem da 038. Procedimento e consulta de
conferência em `docs/migrations-pendentes.md`.

**A `040` está aplicada** (o usuário rodou em 2026-12-19; não conferido
pela consulta ainda): recria a `catalogo_publico` sem exigir preço —
produto ligado no site e sem preço sai com `preco` vazio (decisão do
usuário: o catálogo vai ao ar antes dos preços). Desde 2026-12-20 o cartão
nem mostra a linha de preço quando ele falta, e o selo "Sob encomenda" saiu
dos cartões: só a exceção aparece (ver `design-vitrine`). Mesmas colunas;
não depende de nada depois da 025. A Vitrine já lê o banco:
`CATALOGO_DO_BANCO=1` está na Vercel desde 2026-12-19.

**A `041` está aplicada** (o usuário rodou em 2026-12-20; a view
`capas_publicas` respondeu pela anon key no mesmo dia): a foto de cada
nicho em "O que você procura?", escolhida em *Site de vendas → Categorias e
tags* (`vitrine_categoria.capa_modelo_id` + view `capas_publicas`). De
passagem, regravou o comentário da coluna `modelo.disponibilidade`.

**A `042` está aplicada** (o usuário rodou em 2026-12-20; não conferido
pela consulta ainda): um tema para cada seção
da página inicial. Além das épocas (natal, professores, religioso), o CHECK
de `vitrine_secao.tema` passa a aceitar `confeitaria`, `negocios` (brindes
para empresas) e `personalizado`. A lista é a mesma de
`src/modules/vitrine/estrutura.ts` e de `apps/vitrine/src/dados/tema.ts`,
com teste que confere as três. Num banco sem ela, escolher um tema novo
dá o aviso "Falta rodar a migration 042".

**A `043` está aplicada** (o usuário rodou em 2026-12-21; não conferido
pela consulta ainda): mais dois temas de seção, **Sensorial** (laranja,
fidget spinner) e **Batizado e comunhão** (azul-manto, cálice), porque as
seções de comunhão e de fé ficavam vizinhas e iguais no violeta de
`religioso`. Mesmo padrão da 042: o CHECK trocado, as três listas iguais e
conferidas por teste. **O id do Sensorial é `antiestresse`** (no CHECK, no
`data-tema` e no CSS): o usuário trocou a palavra depois da 043 aplicada, e
só o rótulo mudou — renomear o id custaria uma migration para nada que o
cliente veja. O id do outro é `sacramentos`.

**A `044` está aplicada** (o usuário rodou em 2026-12-24; não conferido
pela consulta ainda): o tema de seção **Utilidades** (verde-oliva, um
celular no suporte), para a seção do nicho de mesmo nome. Mesmo padrão da
042 e da 043: o CHECK trocado, as três listas iguais e conferidas por
teste. O nicho e a seção nascem pelo `scripts/criar-utilidades.ts` (fora
do git). **Um nicho só por enquanto** (usuário, 2026-12-24: "depois
separamos") — separar é criar nichos e mover produtos, sem migration.

**Palavra vetada (usuário, 2026-12-20):** o nome de estabelecimento que o
site usava para o lugar onde eles imprimem saiu do projeto inteiro, e
`tests/unit/sem-palavra-vetada.test.ts` quebra se ela voltar.

**Este parágrafo já esteve errado duas vezes**, nos dois sentidos: deu a `025`
como aplicada quando não estava, e deu a `028` e a `035` como pendentes quando já
estavam. **Rode `supabase/consultas/conferir_migrations_aplicadas.sql` antes de
qualquer migration nova.** O histórico do Supabase não serve, e este arquivo
também não.

Como a `035` está aplicada, o histórico do card **escreve de verdade** — os três
gatilhos existem. Se a linha do tempo aparecer vazia, o problema não é migration:
os gatilhos engolem erro de propósito, e as consultas de
`docs/migrations-pendentes.md` são o jeito de ver o que houve.

**`supabase/consultas/importar_filamentos.sql` não precisa rodar:** o usuário
informou em 2026-12-02 que os filamentos já estão cadastrados. O script é
protegido de qualquer forma (encontrando rolo no workspace, pula), mas não há
motivo para abri-lo.

A `033` tirou o UNIQUE global de `numero_pedido` — e não era cosmética: sem ela a
**segunda conta do sistema não criava pedido nenhum**
(`duplicate key ... pedido_numero_pedido_key`), porque o número é gerado por
workspace sob RLS mas a unicidade do banco era global, exatamente o que a `019` já
tinha previsto por escrito.

**Uma migration por vez, no SQL Editor.** O usuário aplica conforme vai subindo o
código, e **não existe mais um arquivo que junta as pendentes**: ele fazia sentido com
sete acumuladas na fila, e com uma de cada vez só acrescentava um passo de geração
entre o que foi escrito e o que é colado. `docs/migrations-pendentes.md` tem o
procedimento e as consultas de conferência de cada uma.

A ordem é sempre **migration primeiro, deploy depois**: a Vercel publica a `main` a
cada push, e código que chega antes da migration quebra a tela que depende dela.

### Integração Supabase ↔ GitHub — cuidado

Ela está ligada e tenta aplicar `supabase/migrations/` na produção **a cada push na
`main`**. Hoje falha sempre na `008` e desfaz tudo (sem estrago, mas o check "Supabase
Preview" fica vermelho). Três razões pelas quais ela não serve como está:

1. A produção não tem histórico, então a integração recomeça da `001` — e a `001`–`007`
   **não são seguras para reaplicar**: a `003` troca o escopo de workspace para "por
   usuário" em 15 tabelas (membros perderiam acesso).
2. O CLI do Supabase só aceita arquivos `^([0-9]+)_(.*)\.sql$` e **pula** a `010b` e a `017b`.
3. A tabela `supabase_migrations.schema_migrations` existe em produção, mas foi criada
   por essa tentativa que falhou: não reflete o que está aplicado.

Para usá-la de verdade: renomear as migrations para o padrão do CLI e registrar no
histórico o que já está aplicado. Até lá, desligar a aplicação automática ou conviver
com o check vermelho.

### Entidades atuais

```sql
-- Catálogo (será evoluído: variações, peças, mesas, categorias — ver requisitos 5.2)
modelo (modelo_id, codigo, nome, descricao, custo_producao, estoque_minimo, foto_url, ativo)
modelo_preco (preco_id, modelo_id, rotulo, quantidade_minima, preco, eh_promocao, ativo)

-- Consignação — modelo NOVO, centrado na loja (migrations 029 e 030)
loja_movimento (revendedor_id, modelo_id, tipo, delta ASSINADO, data,
                preco_unitario e comissão em snapshot, motivo, conferencia_id,
                envio_id — rastro da conversão). Saldo = SUM(delta).
conferencia (INICIAL | PRESENCIAL | REMOTA) + conferencia_item + conferencia_foto
preco_vigencia (modelo, revendedor NULL = geral, preco, vigente_de)
config_pix (chave, nome, cidade — o BR Code é montado no código)
revendedor.quem_recebe (EMPRESA | LOJA), frequencia_visita_dias, proxima_visita,
          regra_preco_sem_contagem (padrão ANTIGO)
acerto.conferencia_id, saldo_anterior, quem_recebe, valor_bruto; envio_id ficou opcional

-- Consignação — modelo ANTIGO, ainda de pé e ainda lido (será desativado)
revendedor (..., modelo_acerto, comissao_fixa, comissao_pct, valor_minimo_padrao,
            extrato_token, extrato_ativo, ativo)
revendedor_modelo_preco (...)
envio (envio_id, revendedor_id, data_envio, status, observacao)
envio_item (..., qtd_enviada, preco_unitario, ..., qtd_vendida, qtd_devolvida, ...)
acerto (..., envio_id, comissao_calculada, valor_liquido, valor_a_receber, status, ...)
envio_draft (rascunho de envio, 1 por usuário, jsonb)

-- Produção e vendas
producao, pedido, pedido_item, venda_direta (+ venda_direta_item)

-- Card da esteira, estilo Trello (migration 023)
pedido.titulo, descricao_md, responsavel_id, capa_url, prazo_concluido, ordem_esteira
pedido_checklist (+ pedido_checklist_item), etiqueta (+ pedido_etiqueta),
pedido_comentario, pedido_anexo
-- pedido.observacao está DEPRECIADO: a 023 copiou o conteúdo para descricao_md

-- Histórico do card (migration 035 — aplicada; conferido em 2026-12-02)
pedido_atividade (pedido_id, acao, campo, de, para, alvo, criado_por, created_at)
-- escrita por GATILHO em pedido, pedido_item e pedido_anexo — nenhuma action
-- chama nada. Sem updated_at e sem deleted_at; no RLS só SELECT e INSERT.

-- Calculadora
config_equipamento, config_materia_prima, config_energia (preco_kwh, pct_falhas),
config_custo_extra, calculo_custo (snapshot)

-- Preço e canais (migration 028 — aplicada; conferido em 2026-12-02)
config_canal (+ config_canal_faixa: comissão por faixa de preço, como a Shopee)
config_preco (markup varejo/atacado/mínimo), config_faixa_atacado (qtd → markup)
config_mao_de_obra, config_insumo, config_embalagem
config_equipamento.padrao, config_materia_prima.padrao (o que a calculadora abre)
calculo_custo.custo_mao_de_obra / custo_insumos / custo_embalagem / custo_modelagem

-- Site de vendas (migration 025 — aplicada em 2026-12-02)
vitrine_categoria (o que a peça é: uma por produto, vira menu)
vitrine_tag (+ modelo_tag) — tipo OCASIAO ou TEMA, várias por produto, viram filtro
vitrine_secao (+ vitrine_secao_item) — capa da home com produtos escolhidos à mão
vitrine_config (loja_slug, whatsapp, instagram, publicado) — uma linha por workspace
modelo.vitrine_visivel, disponibilidade, categoria_id, slug, descricao_site,
       prazo_producao, medidas, personalizavel, destaque, atacado, forma
-- views públicas (anon): catalogo_publico, secoes_publicas,
--                        categorias_publicas, tags_publicas

-- Fotos do produto (migration 037 — aplicada em 2026-12-16)
modelo_foto (modelo_id, url, caminho no bucket, ordem; soft delete) — até 8,
            a primeira é a capa. modelo.foto_url virou DERIVADA: um gatilho
            copia a capa para ela. Nunca grave foto_url direto.
-- view fotos_publicas (loja_slug, slug, fotos): a galeria em ordem, só de
--   produto que está na catalogo_publico; a Vitrine lê sem exigir
-- bucket produto-fotos: só se escreve em <modelo_id>/ de produto do workspace

-- Filamentos (migration 026 — aplicada, menos `filamento_config.limite_compra`:
--             rode supabase/consultas/alinhar_filamentos.sql)
filamento_tipo, filamento_grupo_cor, filamento_tom, filamento_marca
filamento_rolo (numero único e nunca reaproveitado, gramas, status ATIVO/ACABADO,
                data_entrada, data_fim, ultimo_peso)
filamento_compra (COMPRADO → ENVIADO → RECEBIDO; "a caminho" e "atrasado" são calculados)
filamento_pesagem (cada ajuste de peso — é o que mostra o ritmo de consumo)
filamento_config (limites de acabando e médio — por ROLO — e limite_compra,
                  que é por COR: soma os rolos de um tipo + grupo, padrão 1500 g)
-- migration 039 — aplicada em 2026-12-16
filamento_tom.natureza (LISA | OUTLET | BICOLOR | DEGRADE) — outlet é cor
                  única que não volta: fora da conta de compra e do site
filamento_compra.outlet — compra de outlet entra com tom_id NULL; a cor é
                  dita no recebimento (CHECK tom_id IS NOT NULL OR outlet)

-- Avisos (migration 038 — aplicada em 2026-12-16)
pedido_comentario.mencoes UUID[] — quem foi marcado, lido do texto no servidor
notificacao (destinatario_id, tipo MENCAO|RESPONSAVEL, pedido_id, titulo, corpo,
             url, lida_em) — o sininho; só o destinatário lê e marca como lido,
             sem DELETE. Texto gravado pronto (snapshot)
push_inscricao (usuario_id, endpoint único, p256dh, auth, aparelho) — cada um
             vê só os seus; o envio lê as chaves por inscricoes_para_aviso()
pessoas_do_workspace() — dono + membros com e-mail; o membro passa a ver o dono

-- Equipe
membro_equipe (dono_id, membro_id, email_convidado)
cliente (existe desde a 013; será reativado como cadastro leve — requisitos 5.7)
```

**Convenções:**
- `created_at` / `updated_at` com trigger `set_updated_at()`
- **Soft delete** via `deleted_at` — nunca `DELETE` em movimentação
- **Snapshots imutáveis:** mudança de preço não retroage
- `user_id` guarda o **dono do workspace** (`DEFAULT workspace_owner_id()`);
  `criado_por` guarda quem lançou (`DEFAULT auth.uid()`)
- Toda tabela nova: RLS habilitado no mesmo arquivo da migration, com políticas
  por workspace. Nunca `using (true)` em tabela interna.

### Multi-usuário e papéis

`membro_equipe` + `workspace_owner_id()` (migration 014) fazem os membros de um
workspace verem os mesmos dados. **Papéis agora estão no escopo** (requisitos §4):
administrador (tudo), operador (sem custos, margens e financeiro) e consignatário
(só o portal da própria loja, por link). A restrição deve ficar **no banco (RLS)**,
com dados sensíveis em tabelas/views separadas — nunca só escondida na interface.

---

## Regras de negócio

As regras completas e as decisões pendentes estão nas skills `regras-calculadora`
e `regras-consignado`. Resumo do que existe hoje:

- **Hierarquia de preços** (`src/lib/utils/preco.ts`): `resolverPreco(modeloId, revendedorId)`
  → `revendedor_modelo_preco` (qtd mínima 1) → `modelo_preco` (qtd mínima 1) → manual.
- **Acerto** (`src/modules/acerto/calcular.ts`, `comissaoPct` é FRAÇÃO):
  `comissao = comissao_fixa + valor_total_venda * comissao_pct`;
  `valor_liquido = valor_total_venda - comissao`;
  `VALOR_MINIMO: valor_a_receber = valor_minimo_unit * qtd_vendida`.
- **Estoque disponível:** produção − saídas de envio − venda direta. Só a devolução
  física volta ao estoque.
- **Status:** envio `ABERTO → CONFERIDO → ENCERRADO`; pedido
  `IDEIA → ORCAMENTO → NOVO → EM_MODELAGEM → AGUARDANDO_IMPRESSAO → IMPRIMINDO
  → EM_ACABAMENTO → MIDIA → PRONTO → ENVIADO → ENTREGUE` (ou `CANCELADO`).
  Fonte única: `src/modules/pedido/status.ts`, que também define as colunas da
  esteira (uma coluna pode agrupar vários status). A lista precisa ser idêntica
  à do CHECK `pedido_status_check` (migration 022) — há teste que confere.

---

## Autenticação e segurança

- Supabase Auth: e-mail/senha + Google OAuth
- `createClient()` de `@/lib/supabase/server` em Server Components e Actions
- `createBrowserClient` só em login, register e upload de foto
- `createAdminClient()` **bypassa RLS** — usar exclusivamente no servidor, na rota
  pública por token, com query de escopo estrito. Nunca em código de cliente.
- `middleware.ts` protege tudo; as rotas públicas vêm de `ehRotaPublica()`
- **Links públicos por token opaco**, nunca pela chave primária; token validado como
  UUID **antes** de tocar o banco; falha sempre com `notFound()`, nunca `redirect`.
- **Consignatário não usa e-mail:** acesso por link exclusivo (revogável), PIN
  opcional, só leitura.
- Server Action é **endpoint HTTP**: valide com `validar()` na primeira linha e
  recalcule no servidor qualquer valor de dinheiro vindo do cliente.

---

## Padrões de código

### Server Actions

```typescript
'use server'
import { validar, zUuid } from "@/lib/validacao";

const schema = z.object({ id: zUuid, /* ... */ });

export async function minhaAction(input: MeuInput) {
  validar(schema, input, "Não foi possível salvar");   // primeira linha
  const supabase = await createClient();
  // ...
  revalidatePath("/rota");
}
```

Arquivos `"use server"` só exportam **funções async**. Constantes e enums vão para
`@/modules/...`.

### Leitura, formulários e seleção

- Preferir Server Components. Query pesada e reutilizada vai para `src/lib/queries/`,
  que carrega os dados e delega o cálculo a `src/modules/`.
- `react-hook-form` + `zod` no cliente, `validar()` no servidor. Toast via `useToast()`.
- Seleção múltipla: `Set<string>` local; `BulkActionBar`; confirmação antes de excluir;
  soft delete.
- Componentes de tela grandes (> ~400 linhas) devem ser divididos; cálculo nunca
  fica dentro do componente.

---

## Layout

Seguir a skill `design-sistema`, usando a calculadora como implementação de referência:
- **Desktop (≥768px):** barra lateral clara separada por módulos (Hoje, Produção,
  Catálogo, Geradores, Insumos, Consignado, Financeiro, Configurações) + área principal
- **Mobile (<768px):** bottom nav com 5 ícones + "Mais"
- **Topbar:** breadcrumb, busca global (Ctrl K) e ação principal
- Navegação em `src/components/layout/nav-config.ts` — fonte única

---

## Comandos

```bash
npm run dev             # localhost:3000
npm run typecheck       # tsc --noEmit
npm run lint            # eslint
npm run test            # unitários (node --test, com resolução do alias @/)
npm run test:db         # migrations num Postgres real (PGlite/WASM, sem Docker)
npm run test:e2e        # Playwright (precisa TEST_USER_EMAIL / TEST_USER_PASSWORD)
npm run db:types        # regera src/lib/db/types.ts das migrations
npm run db:types:check  # falha se os tipos divergirem das migrations
npm run build
npm run verify          # tudo acima — rode antes de commitar

npm run local:subir     # Supabase LOCAL no Docker + migrations que faltam
npm run dev:local       # o sistema na 3002, ligado nesse banco (não no da nuvem)
npm run vitrine:local   # a Vitrine na 3013, com o catálogo DESSE banco
npm run local:parar
```

**Para ver uma tela que exige login, use o ambiente local** (`docs/ambiente-local.md`):
o login é no `localhost`, a conta de teste é criada ali mesmo e nada toca a
produção. O banco começa vazio. O `.env.local` não é lido nem alterado — as
chaves locais entram como variáveis do processo, que o Next prefere.

Os testes **importam do fonte** via `tests/alias-hook.mjs`. Nunca copie lógica para
dentro do teste. Mexeu numa migration? Rode `npm run db:types`.

`src/lib/db/types.ts` é gerado aplicando as migrations num PostgreSQL real (PGlite,
WASM, dentro do npm) e introspeccionando o catálogo. **Não precisa de conta Supabase,
Docker ou rede.** Vantagem sobre o `supabase gen types --linked`: os tipos refletem as
migrations do repositório, não o estado de um banco que alguém pode ter editado à mão.

`src/lib/db/contrato.ts` confronta schema e payloads em tempo de compilação;
`tests/integration/contrato.test.ts` sabota o payload de propósito para garantir
que as asserções ainda quebram. **Ao mexer nele, cuidado:** a primeira versão usava só
`A extends B ? true : false`, que é vacuoso — a tipagem estrutural aceita propriedades
a mais, então uma coluna inexistente passava batido.

---

## Estado atual

**Fase 0 concluída e validada.** Migrations completas, extrato público seguro por token,
domínio em `src/modules/`, formatação e validação centralizadas, tipos do banco gerados
das migrations com detecção de drift, lint e CI. Banco conferido contra produção (2026-11).

**Fase 1 em andamento.** Feitos, com typecheck e testes:

- **Esteira de produção** em kanban (`/producao`), com arrastar e soltar e `useOptimistic`;
- **Card estilo Trello** (`/producao/[id]`): Markdown, checklists, etiquetas, comentários,
  **itens e anexos editados no próprio card** — `/pedidos/[id]` virou redirecionamento e o
  formulão de 865 linhas saiu do caminho;
- **Decisões de relance na própria esteira** (2026-12-02): o card da coluna tem um
  menu **⋯** no canto (`MenuRapidoCard`) com entrega (data + Hoje/Amanhã/Em 7 dias,
  "entrega cumprida" e "sem prazo"), prioridade, responsável e arquivar — tudo pela
  `atualizarCard`/`arquivarCard` que já existiam, sem action nova. E o cabeçalho da
  coluna tem o botão de **ordenar pela entrega mais próxima**
  (`ordenarColunaPorPrazo` + `ordenarPorPrazo`, puro e testado): card sem prazo vai
  para o fim, empate preserva a ordem manual, e a gravação é da `ordem_esteira` —
  é reorganização de verdade, não modo de exibição, porque dois modos de ordem
  brigariam com o arrasto a cada card movido;
- **Anotar card virou janela, e o "+" subiu para o cabeçalho da coluna**
  (2026-12-04): `CapturaRapida` deixou de ser um campo no fim da lista e é um
  modal com o título já em foco e a **data de entrega** ao lado. O cabeçalho é a
  parte da coluna que não rola — no fim da lista, anotar numa coluna cheia exigia
  rolar até embaixo —, e o prazo chega na mesma frase em que o cliente faz o
  pedido. Coluna vazia virou o segundo botão, no lugar da palavra "Vazio".
  Nenhuma action nova: `criarCardRapido` já aceitava `dataPrazo`;
- **Os valores do pedido prontos para mandar ao cliente** (2026-12-04): o
  botão **"Mandar os valores"**, na barra lateral do card, abre a mensagem com
  cada item, quantos, quanto cada um, quanto dá a linha e o total — mais
  desconto, sinal, o que falta e a entrega prevista. O texto é **editável**
  antes de mandar, e o link do WhatsApp já abre a conversa do cliente quando
  há telefone (`numeroWhatsApp` põe o 55 e recusa número curto, para não
  mandar a conversa para um estranho). `@/modules/pedido/mensagem`, puro, 25
  testes — **não recebe custo**, então não há o que vazar;
- **Tela "Hoje"** (`/hoje`): entregas do dia, pedidos em risco, alertas;
- **Calculadora** (`/calculadora`) refeita na identidade nova — **implementação de
  referência** do layout do sistema.

Falta da Fase 1 só a busca **Ctrl+K** — a raiz já abre em `/hoje`
(`src/app/page.tsx` redireciona; o parágrafo anterior dizia o contrário e estava
velho). O fluxo do card foi percorrido na tela com a conta de teste depois da
`032` e da `033`: criar card pela esteira, abrir, itens do catálogo, responsável,
voltar — e **enviar uma imagem de verdade para o bucket**, que subiu, voltou com URL
assinada, virou capa e aparece no card da esteira. Foi nessa passagem que apareceu o
defeito da capa: `eh_capa` fica em `pedido_anexo` e a esteira lia `pedido.capa_url`,
duas colunas diferentes.

---

## Pendências conhecidas

- **Renomear para "imprimimos": feito no código.** Sobrou o que está fora dele: o
  repositório no GitHub (`klayverxd/revende`), a pasta local e o projeto na Vercel —
  renomear na Vercel exige atualizar as URLs no Supabase Auth e no Google OAuth.
  O comentário da migration `001` ainda diz "Revendê": é imutável, já foi aplicada.
- **Nome de exibição: "Imprimimos 3D"** — decidido pelo usuário em 2026-12-02 e
  aplicado. O apelido "Imprimimos" saiu dos dez pontos em que aparecia: login,
  cadastro, título das páginas, manifesto do PWA, barra lateral e o extrato que o
  consignatário abre pelo link. A fonte é `MARCA.nomeCurto` em
  `@imprimimos/tokens`, e `APP_NOME` passou a lê-la em vez de repetir o texto.
  **Atenção:** se a migration `027` estiver aplicada, quem manda é
  `marca_config.nome_curto` no banco, e o valor de lá vence o do código —
  conferir em *Configurações → Marca*.
- **Calculadora: motor único feito, e a configuração saiu do código.**
  `src/modules/custo/` (`calcular.ts` + `preco.ts`) com 66 testes; calculadora e venda
  direta usam o mesmo código. Resolvidos: IDs de placa duplicados, a conversão de
  unidade que fazia a venda direta errar por mil, o arredondamento no meio da conta, o
  snapshot que misturava placa e lote, o custo extra entrando na margem e a base das
  falhas. Depois disso, pela **migration 028**: canais de venda com faixas por preço (a
  tabela da Shopee saiu de `FAIXAS_SHOPEE`), preço mínimo com alerta, faixas de atacado,
  mão de obra, insumos, embalagem, modelagem rateada e impressora/matéria
  **padrão** (era "o primeiro da lista"). Telas: `TabelaPrecos` e
  `/calculadora/config/preco`.
  **O arredondamento por canal foi REMOVIDO (migration `031`)**: fechar o preço em
  inteiro ou em ,90 colapsava markups diferentes no mesmo valor — com custo de R$0,86,
  50% e 100% davam os mesmos R$2,00. O preço sai com centavos. Saíram também os canais
  Feira e Instagram, o interruptor "repassado × entra na margem" (é sempre repassado) e
  a seção de acabamento da tela — o motor continua aceitando mão de obra, insumos,
  embalagem e modelagem, e `src/modules/calculadora/acabamento.ts` guarda a tradução
  para quando a tela voltar. Tem também o **orçamento por WhatsApp**
  (`@/modules/custo/orcamento` + `MensagemOrcamento`): um canal só, texto pronto
  para copiar, com o preço arredondado em centavos antes de multiplicar pelo
  lote — multiplicar a fração cheia dava quatro centavos a mais do que a conta
  de cabeça de quem lê. A mensagem carrega **como o custo foi feito**:
  quantidade, peso e tempo numa linha só (o peso na unidade de quem pesa, com
  "no lote" quando há lote), a matéria-prima com o preço por unidade e os
  componentes um a um. É o que sobrevive ao cálculo — a calculadora esquece
  tudo, e duas semanas depois "R$ 5,12" é um número sem conta atrás.
  **A escada de markup da tabela vai de 100% a 300%**, e a linha do atacado
  (175%) saiu dela: o atacado é preço por faixa de quantidade, que a própria
  tabela mostra embaixo, não mais um degrau quebrado no meio de uma escada
  redonda. O degrau de 50% saiu em 2026-12-02: com o markup mínimo em 80%, ele
  nascia marcado "abaixo do mínimo" em todo cálculo, e degrau que só existe
  para ser proibido é ruído. Lucro maior continua cabendo pelo campo de lucro
  desejado. Saiu
  também o card **"Consignado: o preço que a loja oferece"** (o sentido
  preço → lucro); `lucroNoConsignado` continua em `@/modules/custo/preco`, com
  testes, para quando a tela voltar. A **importação de `.3mf`/`.gcode` saiu do
  escopo** (usuário, 2026-12-02): o fatiador já mostra tempo e peso na tela, e um
  parser por slicer custaria manutenção para sempre.
- **Matéria-prima por placa** (2026-12-07). Em "Placas diferentes", cada placa
  tem o seu material e paga o preço por kg dele (o motor sempre aceitou; a
  tela é que mandava o mesmo preço para todas — PLA + PETG saía tudo PLA). A
  placa nova herda o material da última. **Sem migration:**
  `calculo_custo.materias_primas` já era lista (JSONB) e agora recebe uma
  linha por material. O orçamento lista cada material com o seu peso. Reabrir
  pelo produto um cálculo de dois materiais volta em placas diferentes, uma por
  material, com o tempo inteiro na primeira — o snapshot guarda o tempo total,
  não a divisão por placa.
- **Componentes da peça não levam lucro** (usuário, 2026-12-07). Argola, ímã,
  embalagem entram no custo e vão para o preço pelo que custam; o markup
  multiplica só a impressão. Revoga a regra antiga ("entram antes da margem").
  `custoRepassado` em `@/modules/custo/calcular` é a fonte: preço, piso,
  `markupDoPreco`, consignado e o preço sugerido do produto salvo pela
  calculadora usam a mesma base. Produto com custo digitado à mão continua com
  markup sobre tudo — ali não há como separar o componente.
- **Produto novo nasce precificado.** O cadastro tinha dois campos de preço em
  branco logo abaixo de um custo recém-calculado, e a conta que preenche os
  dois é sempre a mesma. Agora `precosDeCatalogo` (em `@/modules/custo/preco`,
  com testes) traz varejo e atacado dos markups da configuração e a quantidade
  mínima de atacado de `QTD_MINIMA_ATACADO_PADRAO` (10). Vale nos dois caminhos:
  vindo da calculadora o custo já chega pronto, e na tela de produtos os preços
  seguem o custo enquanto ninguém os tocar — ao primeiro toque o sistema para de
  sugerir. **O markup de atacado de fábrica passou de 175% para 200%** (decisão
  do usuário, 2026-12-02); se a conta já tiver `config_preco` gravado, o valor
  de lá é que vale — conferir em *Calculadora → Configurar preços*.
- **Consignado: remodelado para saldo por loja.** O livro de movimentações
  (`loja_movimento`) substitui o modelo centrado no envio: saldo = `SUM(delta)`, e
  enviar, repor, retirar, conferir e registrar perda são independentes. Feito:
  domínio em `src/modules/consignado/` (74 testes), migration `029` (livro,
  conferências, preço com vigência, Pix), `030` (conversão dos envios antigos, com
  teste de banco provando que o saldo bate item a item), página da loja
  (`/revendedores/[id]/saldo`), tela de contagem (`/conferir`), relatório/acerto com
  Pix copia e cola, fotos da visita, agenda de visitas, service worker e o saldo no
  portal do lojista. Os três bugs antigos foram corrigidos — o do `modo_valor` estava
  no cliente, não no servidor. **Falta:** comissão em níveis (geral → loja → produto);
  romaneio com aceite. Ver `regras-consignado`.
- **Consignado: as portas do modelo antigo foram fechadas (2026-12-02).** Nenhuma
  tela escreve mais em `envio`/`envio_item` e os números que tinham congelado na
  conversão da `030` passaram a sair do livro. **Nada foi apagado do banco:** as
  tabelas continuam de pé e continuam sendo lidas como histórico, com o aviso de
  `src/components/consignado/AvisoModeloAntigo`.
  - Saíram: `/envios/novo` (virou redirecionamento para a aba Saldo da loja),
    `envios/actions.ts` inteiro (`criarEnvio`, `registrarDevolucao`,
    `trocarRevendedor`, `editarEnvio`), a devolução por envio, o formulário de
    conferência por envio (`/conferencias/revendedor/[id]`, que agora redireciona
    para `/revendedores/[id]/conferir`), as quatro ações de escrita de
    `conferencias/actions.ts` e `registrarBaixaConsignacao` do estoque.
  - Viraram livro: a lista de lojas (coluna nova **Na loja**; "Enviado" virou
    "Entregue"), a visão geral da loja, a seção de consignado da tela **Hoje** e os
    alertas do painel (eram "envio aberto há mais de 7 dias", que depois da
    conversão valia para sempre — agora são **visitas atrasadas**), a linha do
    tempo do painel e o histórico do portal do lojista.
  - O menu perdeu "Envios" e "Conferências" virou **"Acertos"** — `acerto` é a
    mesma tabela nos dois modelos; o que mudou é que agora ela nasce de uma
    conferência. `registrarRecebimento` passou a aceitar acerto **sem**
    `envio_id`, que é o caso normal agora: antes ele caía num
    `.eq("envio_id", null)`.
  - A aritmética mora em `resumoDaLoja` (`@/modules/consignado`, com testes) e
    chega às telas por `LojaNaLista.resumo` e `EstadoDaLoja.totais` —
    `totais` existe porque `linhaDoTempo` vem cortada em 60, e somar a linha do
    tempo daria o total dos últimos 60 com cara de total de sempre.
  - **Ainda escreve no modelo antigo:** `desfazerConferencia` e
    `limparConferenciasRevendedor`, em *Configurações*. São ferramentas de
    manutenção, e o que "desfazer conferência" significa no modelo novo é uma
    decisão de produto que ainda não foi tomada.
- **Consignado — falta marcar `quem_recebe` nas 3 lojas reais.** As migrations `029`
  e `030` foram aplicadas em 2026-11-29 e a conversão bateu (`saldos_divergentes: 0`,
  127 movimentos). O campo está em *Revendedores → (loja) → Cadastro*, card "Como esta
  loja funciona". O padrão é `EMPRESA`, e **duas das três lojas estão ao contrário
  hoje** — o usuário descreveu o fluxo em 2026-12-02:

  | Loja | Quem fica com o dinheiro | Valor |
  |---|---|---|
  | Academia | o dono (o Pix do mostruário é dele); na conferência ele passa 70% | `LOJA` |
  | Loja de personalizados | igual à academia | `LOJA` |
  | Barbearia | o Pix é do usuário, e o dinheiro dos funcionários chega até ele; na conferência ele paga os 30% | `EMPRESA` |

  Marcado ao contrário, o acerto mostra o mesmo par de números com o sinal
  trocado: em R$ 120 vendidos a 30%, "você paga R$ 36" no lugar de "a loja te
  paga R$ 84". Também não conferido em tela com os dados reais: o fluxo foi
  validado ponta a ponta numa conta de teste, em workspace vazio.

  **O card foi reescrito em 2026-12-02**, porque o usuário leu o campo e não
  entendeu o que ele pedia. O rótulo "Quem recebe do cliente final" era
  `aria-label` do `SegmentedControl` — ou seja, **nunca apareceu na tela**: só
  dois botões e uma frase abstrata embaixo. Agora a pergunta está visível ("O
  cliente paga a quem?", "A mim" / "Ao lojista"), a explicação usa as palavras
  dele (o Pix do mostruário, o dinheiro que fica com quem) e o exemplo em
  dinheiro sai do `montarAcerto` de verdade, com a comissão da própria loja —
  em R$ 100, o mesmo valor que o card da comissão logo acima já usa.
- **Custo de item que não está no catálogo: as duas portas.** Um pedido pode
  ter item livre (`pedido_item.tipo = 'CORINGA'`) — "20 chaveiros de bola de
  esporte" — e o financeiro sempre contou isso: nenhuma consulta de receita ou
  lucro passa pelo catálogo. O que faltava era de onde vem o custo. Agora a
  calculadora e o pedido se falam nos dois sentidos: do card, o item livre tem
  "Calcular o custo" e volta com o número (`/calculadora?item=`); da
  calculadora, o card **"Usar num pedido"** manda o custo para um pedido que
  já existe ou **cria o card** na coluna escolhida (padrão Orçamento), com
  preço, quantidade e descrição. Assim o preço que foi para o orçamento no
  WhatsApp e o que entra no pedido são o mesmo número, sem redigitar. O
  snapshot vai para `calculo_custo` com `salvo_em_modelo_id = NULL` e o item
  aponta para ele (migration `034`). **Decisão:** promover item livre a
  produto do catálogo foi recusado — catálogo poluído estraga busca, esteira e
  preço, e não dá para despoluir depois.
- **Histórico do card: escrito por gatilho, não por action.** O bloco
  "Comentários" virou **"Atividade"** — comentário e fato na mesma lista, do
  mais recente para o mais antigo, com filtro "só comentários" quando há os
  dois. A migration `035` cria `pedido_atividade` e três gatilhos (`pedido`,
  `pedido_item`, `pedido_anexo`): são quinze lugares que escrevem no pedido
  hoje e haverá mais, e registro que depende de alguém lembrar de chamá-lo é
  registro com buraco — que é pior que não ter, porque parece completo. Ficam
  de fora de propósito a `ordem_esteira` (ordenar uma coluna escreveria doze
  linhas que não dizem nada), o texto da descrição e dos comentários, e marcar
  item de checklist. A frase é montada em `@/modules/pedido/atividade`, puro e
  testado. `tests/integration/atividade.test.ts` prova no Postgres que o
  gatilho escreve, que a ordem não entra e que **o card salva mesmo com a
  tabela fora do ar** — o `EXCEPTION WHEN OTHERS` é o que garante isso.
  A `035` **está aplicada** (conferido em 2026-12-02: a tabela e os três
  gatilhos). **Falta:** ver a linha do tempo contra o banco real — a conferência
  visual foi feita com dados injetados à mão.
- De passagem: `buscarCardCompleto` não resolvia o nome do **dono** do
  workspace (só `membro_equipe`), então tudo o que a própria pessoa fazia saía
  sem autor — inclusive os comentários dela, desde sempre.
- **Avisos de @menção e de responsável** (2026-12-10; a `038` e as chaves
  VAPID entraram em 2026-12-16). Escrever `@nome` num comentário avisa a pessoa, e passar um
  card para alguém também — no **sininho** da barra de cima e, com o
  aparelho ativado, como notificação do **celular e do computador**, mesmo
  com o sistema fechado. Quem fez a ação nunca é avisado; só quem é do
  workspace recebe. O @ abre a lista da equipe no próprio campo do
  comentário, e a marcação sai destacada. O envio usa `web-push` com VAPID,
  sem serviço pago; a gravação do aviso vem antes da resposta e o envio para
  os aparelhos, depois (`after`). Abrir o card marca os avisos dele como
  lidos. **Não testado num aparelho de verdade**: o service worker só liga
  no site publicado. **Limites conhecidos:** o nome é o começo do e-mail
  (não há perfil); no computador só chega com o navegador aberto; no iPhone,
  só pela Tela de Início (iOS 16.4+); permissão recusada só volta pelas
  configurações do navegador.
- **Wire do `Database` nos clients Supabase** (incremental, módulo a módulo).
- **Conferência com produção:** ver o commit de reconciliação das migrations no
  `git log`; repetir a conferência antes de migrations grandes.
- `DataTable` existe (`src/components/ui/DataTable.tsx`) e já é usado em várias
  telas; as mais antigas continuam com a tabela montada à mão.
- **Filamentos: no ar.** Seis telas (`/insumos/filamentos`), 47 testes de domínio.
  A migration `026` **está aplicada** e os rolos **já estão cadastrados** (usuário,
  2026-12-02) — `importar_filamentos.sql` não precisa rodar. Falta só a coluna
  `limite_compra`, que entrou na `026` depois de ela ter rodado: sem ela a aba
  **Comprar** não carrega. Conserta com `supabase/consultas/alinhar_filamentos.sql`.
  **A tela de estoque conta só os rolos `ATIVO`** — acabado vai para a aba
  Histórico, e rolo excluído some da conta (é `deleted_at`, a linha fica).
  Quando o número na tela não bater com o que foi cadastrado, a resposta sai
  de `supabase/consultas/historico_filamentos.sql`, que só lê: total por
  situação, levas por hora de cadastro, excluídos com data e quem entrou pela
  tela (tem pesagem) ou por script (não tem).
- **Filamentos — a aba "Comprar"** (`/insumos/filamentos/comprar`): uma linha por
  **tipo + grupo de cor**, com a prateleira e o que vem a caminho na MESMA linha,
  e o botão que abre a compra já com o tipo certo. Existe porque decidir uma
  compra exigia abrir estoque e compras em duas abas e somar de cabeça. O corte
  é `limite_compra` (1,5 kg de padrão, configurável em *Cores e limites*) e é
  **por cor, não por rolo** — os dois alertas antigos (200 g / 500 g) olham um
  carretel e não enxergam que três rolos de 400 g de vermelho são o fim do
  vermelho. `resumoPorCor` em `@/modules/filamento/estoque`, puro e testado;
  `ModalCompra` saiu de `ComprasView` para as duas telas usarem o mesmo
  formulário. A coluna `limite_compra` entrou **na própria `026`** depois
  de ela já ter rodado em produção — por isso a conferência de 2026-12-02 deu as
  oito tabelas presentes e a coluna ausente. É o `alinhar_filamentos.sql` que a
  traz. Nenhuma tela foi vista contra o
  banco de verdade — a conferência visual foi feita com dados da própria planilha numa
  página temporária. Os atalhos de peso do `ModalPeso` viraram régua de 100 em 100,
  do menor para o maior (eram 1000, 800, 600, 400, 200, 100, 50, decrescentes e com
  degraus irregulares); **também não visto em tela**: a conta de teste não tem tipo
  nem marca cadastrados, então "Novo rolo" fica desabilitado e o modal não abre.
- **Filamentos — outlet, bicolor e degradê** (2026-12-11; a `039` entrou em
  2026-12-16).
  "Troca de cor" queria dizer duas coisas: o **outlet** (sobra da troca de cor
  na fábrica — o rolo é de UMA cor, que nunca mais se compra igual) e o
  filamento que muda de cor de verdade. Agora cada tom diz como é
  (`@/modules/filamento/natureza`, puro e testado), com a frase de cada um na
  tela de *Cores e limites*. Decisões do usuário: o "Azul e verde" é
  **bicolor**; outlet **não conta** na aba Comprar (tem o bloco próprio
  "Cores que não voltam", que nunca pede compra); outlet **some do site**; e
  compra de outlet entra **sem cor**, que é dita no "Chegou" — o padrão ali
  é cor nova ("Laranja outlet 2"), porque dois laranjas de outlet raramente
  são o mesmo laranja. O selo ("Outlet, não volta", "Bicolor", "Tricolor",
  "Degradê") aparece no cartão do rolo e na lista de cores dos formulários.
  Bicolor se desenha em faixas de corte seco; degradê, em transição suave.
  **Não visto em tela.**
- **Vitrine: topo e movimento refeitos.** Fita escura com avisos que se
  revezam, cabeçalho em duas linhas no desktop (marca + busca + carrinho em
  cima, navegação embaixo), régua de promessas correndo abaixo do herói, e
  entrada escalonada do herói e dos blocos ao rolar. **Tudo em CSS:** a versão
  com `motion/react` custava 53 kB de JS de primeira carga em todas as páginas
  (118 → 171 kB) e a de CSS custou 3 kB, com o mesmo resultado na tela. As
  skills de GSAP, Motion e transitions.dev estão em `.claude/skills/` e valem
  como orientação de timing. Corrigido de passagem: `globals.css` estava fora
  de `@layer components`, e `.trilho` vencia `sm:hidden` — no desktop a grade
  de categorias e o carrossel de categorias apareciam os dois.
- **Vitrine: a fonte da marca entrou e o acabamento apertou.** A display agora é
  a **Kanit** — a do logotipo — nos títulos, na assinatura, no nome do produto e
  no preço. A palavra da assinatura é o **logotipo de verdade** desde
  2026-12-07 (SVG pintado com `currentColor`, com teste que o compara ao
  arquivo em `public/marca/`); a Fraunces saiu e ficou só
  na amostra Orgânica. A escala de cantos foi de 12/18/24/32px para
  6/8/12/14/20px e a cápsula vale só para disco ou barra. Corrigido junto o
  "cartões de tamanhos diferentes": no carrossel o invólucro esticava e o cartão
  não, e o nome agora reserva duas linhas — todo cartão do site tem a mesma
  altura. Ver `design-vitrine` e `docs/design-decisoes.md`.
- **Vitrine: direção escolhida** (junção de Minimalista + Orgânica + Playful 3D, tese
  "a linha vira objeto"). O site existe em `apps/vitrine/src/app/(loja)/` com home,
  catálogo com busca e filtros, ficha de produto, como funciona, revendedores e
  contato. Falta: cadastrar os produtos no sistema e virar a chave
  `CATALOGO_DO_BANCO`. O WhatsApp e o Instagram já são os reais (2026-12-08):
  `WHATSAPP` em `apps/vitrine/src/dados/loja.ts` e `perfil` em `instagram.json`.
  **O catálogo já sabe ler o banco** (2026-12-07), atrás da variável
  `CATALOGO_DO_BANCO=1` no projeto da Vitrine na Vercel. Sem ela, o site
  continua no `produtos.json` de demonstração — a chave existe para o código ir
  ao ar antes dos produtos. `carregarCatalogo()` (`src/dados/catalogo-servidor.ts`)
  lê as quatro views da `025` com a anon key e renova a cada 10 minutos;
  `montarCatalogo` (`catalogo-banco.ts`, puro e testado) converte as linhas.
  Diferente das cores, **a falha quebra**: no build o deploy falha e o site
  anterior fica; na renovação o Next mantém a última página boa. O catálogo
  desce por props — `loja.ts` não guarda mais dado nenhum, e as funções de
  busca recebem os nomes do catálogo. Do banco: a galeria de fotos
  (`fotos_publicas`, migration 037, lida sem exigir — sem ela, a capa;
  sem vídeo), sem cores por produto, herói = destaques com foto, e
  **seção sem peça escolhida à mão puxa as do filtro dela**.
  `tests/integration/catalogo-publico.test.ts` prova que as colunas que a
  Vitrine pede existem nas views.
  **A primeira leitura do banco já existe: as cores** (2026-12-07). O leque
  "Nossas cores" da home lê `cores_publicas` (migration `036`) por `fetch`
  com a anon key, renovado a cada 10 minutos (`src/dados/cores-servidor.ts`). Só
  entram os tons com rolo ATIVO, então a cor sai do site quando o último rolo
  acaba. Qualquer falha devolve lista vazia e a seção some. É o mesmo caminho
  que o catálogo vai seguir.
  **A revenda está fechada no lançamento** (`REVENDA_ABERTA = false` em
  `apps/vitrine/src/dados/revenda.ts`): a página vira aviso "em construção" e
  tudo que levava a ela ganha o selo "em breve".
- **Área do site no sistema (`/vitrine`)**: seções da home, produtos no site,
  categorias e tags, config da loja. A migration `025` **foi aplicada em
  2026-12-02**. Nenhuma das telas foi vista rodando contra o banco real ainda.

  **A taxonomia foi redefinida em 2026-12-02, a partir da lista de nichos do
  usuário:** categoria = NICHO (Decoração, Geek, Pet, Confeitaria, Festa e
  lembrancinhas, Religioso, Brindes e, desde 2026-12-21, **Sensoriais** — os
  fidgets, que tinham caído no Geek por falta de nicho —, e desde 2026-12-24,
  **Utilidades**: suportes de celular, de fone e de carregador, organizador
  de mesa, porta-canetas, porta-chaves, aparador de livros, marca-página,
  capa de campainha, peças para o carro), não forma do objeto. Suporte com
  personagem continua Utilidades, com o tema (tag) Geek; com a logo de uma
  empresa, para dar de brinde, é Brindes; marca-página ou porta-chaves com
  nome e data para os convidados é Festa e lembrancinhas. Batizado, primeira
  comunhão e casamento são OCASIÃO. Não há nível de subcategoria: o tipo da
  peça vive no nome do produto. Ver `docs/importar-produtos.md` e
  `docs/design-decisoes.md`. **A produção ainda tinha as onze categorias de
  formato da 025** até 2026-12-19. O alinhamento sai pelo script de
  cadastro em lote (fora do git, por decisão do usuário): renomeia
  Lembrancinhas → Festa e lembrancinhas, Carimbos → Confeitaria, Chaveiros →
  Brindes e Miniaturas → Geek; junta Letreiros, Luminárias e Utilidades em
  Decoração, e Action figures e Brinquedos em Geek; cria Pet. Renomear mantém
  o id, e com ele os produtos e as seções. Na Vitrine, **nicho sem produto no site sai do menu**
  e volta sozinho com o primeiro produto.
- **Aviso de produto incompleto — feito.** `@/modules/vitrine/completude` (puro,
  18 testes) diz o que falta em cada produto em três níveis: `IMPEDE` (sem
  foto ou categoria — some do site ou aparece quebrado), `PREJUDICA` (sem
  preço — vai ao ar "sob consulta" desde a 040 —, descrição, ocasião, medidas
  ou prazo — aparece e vende menos) e `INTERNO` (sem
  custo — o site não liga, a margem sim). Aparece na linha dos dois lugares onde
  se cai depois de cadastrar: `/produtos` (com o filtro "A completar") e
  `/vitrine/produtos` (com os chips por situação e a coluna Situação).
  A regra morava **dentro** de `ProdutosVitrineView`, via quatro campos e tinha
  um defeito de fundo: o filtro "a completar" só olhava produto `vitrine_visivel`,
  e a carga em lote produz o contrário — dezenas de produtos **fora** do site
  esperando foto. Justamente os que precisavam de atenção eram os únicos que
  nunca apareciam. Por isso existe o estado **"Pronto para ligar"** (completo e
  desligado), que é o que mais some: não tem nada de errado para chamar atenção.
  Em `/produtos` a leitura dos campos do site é uma consulta à parte que **falha
  em silêncio**: sem a `025`, o catálogo abre igual, só sem as marcações.
- A chave `service_role` precisa ser trocada (foi exposta fora do projeto). Só
  `createAdminClient()` a lê, e só a rota pública `/r/[token]` a usa — trocar no
  Supabase (*Project Settings → API*), atualizar a variável na Vercel e
  republicar. Nada mais no código depende dela.

---

## Escopo

**Agora no escopo** (antes eram "fora de escopo"): papéis e permissões; controle de
filamento por rolo numerado (gramas aproximadas, alertas, compras a caminho, acabados);
cadastro leve de cliente; Pix copia e cola (BR Code, sem intermediador).

**Continua fora de escopo:** notificações por WhatsApp via API (só links `wa.me`
com mensagem pronta); SuperFrete e Instagram (outro projeto); e-mail para lojistas.

**Saiu do escopo em 2026-12-02, por decisão do usuário:** importação de
`.3mf`/`.gcode` na calculadora. Não implemente e não sugira — o fatiador já
mostra tempo e peso na tela, digitar dois números custa menos que achar o
arquivo e escolher a placa, e seria um parser por slicer (Bambu, Anycubic,
Orca) para manter funcionando a cada atualização deles.
