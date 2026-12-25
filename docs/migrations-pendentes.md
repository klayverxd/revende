# Migrations: como aplicar

## A 044 (aplicada — 2026-12-24) — o tema das utilidades

`044_tema_utilidades.sql` libera o tema **Utilidades** (verde-oliva, um
celular no suporte) para as seções da página inicial. É o tema da seção do
nicho novo de mesmo nome: suporte de celular, de fone e de carregador,
organizador de mesa, porta-canetas, porta-chaves, aparador de livros,
marca-página, capa de campainha e peças para o carro. Troca o CHECK de
`vitrine_secao.tema` pelo novo, com os dez temas. **Não depende de nada
depois da 025**, e rodar de novo não muda nada.

O nicho não precisa de migration: é uma linha de `vitrine_categoria`. Quem
cria o nicho e a seção é `scripts/criar-utilidades.ts` (fora do git, como os
outros de cadastro em lote), com o login de quem roda.

**Ordem: migration primeiro.** Sem ela, escolher o tema dá o aviso "Falta
rodar a migration 044", e o script cria o nicho mas deixa a seção para
quando rodar de novo; nada do que existe quebra.

Depois de rodar a 044:

```sql
-- A linha da 044 na consulta de conferência dá true, ou:
SELECT pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid = 'vitrine_secao'::regclass AND contype = 'c';
```

## A 043 (aplicada — 2026-12-21) — sensorial e sacramentos

`043_temas_antiestresse_e_sacramentos.sql` libera mais dois temas para as
seções: **Sensorial** (`antiestresse`: laranja, um fidget spinner), para
"Para mexer e relaxar", e **Batizado e comunhão** (`sacramentos`: azul-manto, um cálice
com a hóstia), para a seção de comunhão e batizado não ter mais a cor de
"Fé dentro de casa". Troca o CHECK de `vitrine_secao.tema` pelo novo, com
os nove temas. **Não depende de nada depois da 025**, e rodar de novo não
muda nada.

**Ordem: migration primeiro.** Sem ela, escolher um dos dois temas novos dá
o aviso "Falta rodar a migration 043"; nada do que existe quebra.

Depois de rodar a 043:

```sql
-- A linha da 043 na consulta de conferência dá true, ou:
SELECT pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid = 'vitrine_secao'::regclass AND contype = 'c';
```

## A 042 (aplicada — 2026-12-20) — um tema para cada seção

`042_temas_das_secoes.sql` libera três temas novos para as seções da
página inicial: **Confeitaria** (framboesa, com um cupcake), **Brindes para
empresas** (`negocios`: grafite com dourado, uma caixa de presente) e
**Personalizados** (petróleo, um coração). Troca o CHECK de
`vitrine_secao.tema` pelo novo, com os sete temas, e regrava o comentário
da coluna. **Não depende de nenhuma migration depois da 025.** Rodar de
novo não muda nada: ela tira o CHECK de tema que houver, pelo nome que
tiver, e põe o novo.

**Ordem: migration primeiro.** Sem ela, escolher um dos temas novos na tela
de seções dá o aviso "Falta rodar a migration 042". Nada do que já existe
quebra, e a Vitrine pinta de azul um tema que não conhece.

Depois de rodar a 042:

```sql
-- 1. A linha da 042 na consulta de conferência dá true.

-- 2. O CHECK novo, com os sete temas.
SELECT pg_get_constraintdef(oid) FROM pg_constraint
WHERE conrelid = 'vitrine_secao'::regclass AND contype = 'c';
```

## A 041 (aplicada — 2026-12-20) — a foto de cada nicho no site

`041_capa_do_nicho.sql` deixa escolher, em *Site de vendas → Categorias e
tags*, qual produto dá a foto de cada nicho em "O que você procura?". Sem
escolha, continua o automático (o primeiro destaque com foto, ou o primeiro
com foto).

Cria a coluna `vitrine_categoria.capa_modelo_id` e a view pública
`capas_publicas` (loja, categoria, produto). A view só mostra a escolha que
vale: produto no site e ainda naquele nicho. **Não depende de nenhuma
migration depois da 025.** Rodar de novo não muda nada.

**Ordem: tanto faz.** O sistema lê a escolha numa consulta à parte: sem a
041, a tela de categorias abre igual, só sem o "Escolher foto". A Vitrine
lê a view sem exigir: sem ela, cada nicho escolhe a foto sozinho.

Depois de rodar a 041:

```sql
-- 1. As duas linhas da 041 na consulta de conferência dão true.

-- 2. Depois de escolher uma foto na tela, ela aparece aqui.
SELECT * FROM capas_publicas;
```

## A 040 (aplicada — 2026-12-19) — produto sem preço no site

`040_catalogo_sob_consulta.sql` recria a view `catalogo_publico` sem a
última condição da 025 (`preço IS NOT NULL`). Produto ligado no site e sem
preço passa a sair com `preco` vazio, e a Vitrine mostra **"Sob consulta"**:
no cartão, na ficha, no carrinho, e o pedido pelo WhatsApp pergunta o valor.

Mesmas colunas, na mesma ordem: a `fotos_publicas` (037), montada em cima
dela, continua de pé. **Não depende de nenhuma migration depois da 025.**
Rodar de novo não muda nada.

**Ordem: tanto faz.** Sem ela o código novo funciona igual ao de antes — o
site só continua escondendo o que não tem preço.

Depois de rodar a 040:

```sql
-- 1. A linha da 040 na consulta de conferência dá true.

-- 2. Quantos produtos ligados no site estão sem preço (aparecem sob consulta).
SELECT count(*) FILTER (WHERE preco IS NULL) AS sob_consulta, count(*) AS no_site
  FROM catalogo_publico;
```

## A 039 (aplicada — 2026-12-16) — outlet, bicolor e degradê nos filamentos

`039_filamento_natureza.sql` separa o que "troca de cor" misturava:

1. **`filamento_tom.natureza`**: `LISA` (uma cor, dá para comprar de novo),
   `OUTLET` (sobra da troca de cor na fábrica: uma cor só, que não volta),
   `BICOLOR` (duas ou três cores lado a lado no fio) e `DEGRADE` (a cor muda
   ao longo do rolo).
2. **Os dados de hoje**: "Laranja, troca de cor" (rolos 43 e 92) vira
   **Laranja outlet**, de cor única; "Azul e verde, troca de cor" (rolo 20)
   vira **Azul e verde, bicolor**; os "dual color" viram bicolor e o
   arco-íris, degradê.
3. **`filamento_compra.outlet`**: compra de outlet entra **sem cor**, e a
   cor é dita no "Chegou". Compra comum continua exigindo a cor (há uma
   regra no banco para isso).
4. **`cores_publicas`**: o "Nossas cores" do site deixa de mostrar outlet.
   Mesmas colunas da 036; só o filtro mudou.

**Não depende da 037 nem da 038.** Rodar de novo não estraga nada, e não
desfaz a natureza que alguém escolheu na tela.

**Ordem: a migration antes do código.** Sem ela o sistema não quebra: a
escolha "Como é esta cor?" e a compra de outlet não aparecem, e tudo
funciona como antes.

Depois de rodar a 039:

```sql
-- 1. As três linhas da 039 na consulta de conferência dão true.

-- 2. Os tons que não são lisos, com os rolos de cada um.
SELECT t.nome, t.natureza, count(r.rolo_id) AS rolos_ativos
  FROM filamento_tom t
  LEFT JOIN filamento_rolo r
    ON r.tom_id = t.tom_id AND r.status = 'ATIVO' AND r.deleted_at IS NULL
 WHERE t.deleted_at IS NULL AND t.natureza <> 'LISA'
 GROUP BY t.nome, t.natureza
 ORDER BY t.natureza, t.nome;
-- Esperado: "Laranja outlet" com 2 rolos e "Azul e verde, bicolor" com 1.
```

Se algum tom ficou com a natureza errada, corrija pela tela: *Filamentos →
Cores e limites*, clique no tom, "Como é esta cor?".

## A 038 (aplicada — 2026-12-16) — avisos de @menção e de responsável

`038_avisos.sql` guarda o que falta para o sistema avisar quem foi marcado
num comentário (`@nome`) ou recebeu um card:

1. **`pedido_comentario.mencoes`**: quem foi marcado em cada comentário.
2. **`notificacao`**: o aviso, que o sininho da barra de cima lista. Cada
   pessoa só lê e só marca como lido o que é dela, e só se avisa quem é do
   mesmo workspace.
3. **`push_inscricao`**: cada aparelho que ativou os avisos (celular,
   computador), visível só para o dono do aparelho.
4. **`pessoas_do_workspace()`**: o dono e os membros. Corrige de passagem
   um buraco antigo: o membro não via o dono na lista de responsáveis.

**Não depende da 037.** Pode rodar antes ou depois dela, e rodar de novo não
estraga nada.

**Ordem: a migration antes do código.** Sem ela o sistema não quebra: o
sininho não aparece, e comentário com @ salva sem avisar ninguém.

Antes, como sempre: `supabase/consultas/conferir_migrations_aplicadas.sql`.

Depois de rodar a 038:

```sql
-- 1. As quatro linhas da 038 na consulta de conferência dão true.

-- 2. Você e quem aceitou o convite (rode logado, pelo app, não pelo SQL
--    Editor: ali não há sessão e a lista sai vazia — é o esperado).
SELECT * FROM pessoas_do_workspace();
```

### As chaves dos avisos no aparelho (VAPID)

O sininho funciona só com a migration. Para o aviso chegar no **celular e no
computador**, o site precisa de um par de chaves. Gere no PowerShell, na
pasta do projeto:

```powershell
npx web-push generate-vapid-keys
```

E cadastre três variáveis na Vercel (Settings → Environment Variables,
**Production e Preview**), depois republique:

| Variável | Valor |
|---|---|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | a *Public Key* |
| `VAPID_PRIVATE_KEY` | a *Private Key* — **só ali**, nunca no código nem no chat |
| `VAPID_CONTATO` | `mailto:` seguido do seu e-mail (o serviço de push usa para falar com quem manda) |

Trocar as chaves depois desliga os aparelhos já ativados: cada um precisa
tocar em "Ativar neste aparelho" de novo.

**No iPhone**, o aviso só chega com o sistema na Tela de Início (Safari →
Compartilhar → Adicionar à Tela de Início) e aberto por lá, com iOS 16.4 ou
mais novo. O próprio sininho explica isso a quem abrir pelo Safari.

## A 037 (aplicada — 2026-12-16) — várias fotos por produto

`037_modelo_foto.sql` faz três coisas:

1. **Cria `modelo_foto`**, com todas as fotos de cada produto em ordem. A
   primeira é a capa, e um gatilho copia a URL dela para `modelo.foto_url`.
   Por isso nada do que já lê a foto muda: esteira, portal do lojista, aviso
   de produto incompleto e o site.
2. **Copia as fotos que já existem** para a tabela, como capa. Rodar de novo
   não duplica.
3. **Cria a view pública `fotos_publicas`** (loja, slug e a galeria em
   ordem), só com produto que já está no site. É uma view à parte, e não uma
   coluna nova na `catalogo_publico`, porque a 025 precisa continuar rodando
   de novo — e `CREATE OR REPLACE VIEW` não tira coluna.
   E **fecha o bucket `produto-fotos`**: até aqui qualquer usuário
   logado podia enviar, trocar e apagar qualquer arquivo dele, inclusive de
   outro workspace. Agora só dentro da pasta de um produto do próprio
   workspace. A leitura continua pública.

**Ordem: a migration antes do código, como sempre — mas aqui nada quebra
se a ordem trocar.** Sem a 037, a página do produto no sistema abre com a
foto única de antes e um aviso pedindo a 037; a Vitrine não acha a
`fotos_publicas`, avisa no log (`[catalogo] … só com a capa`) e mostra cada
produto só com a capa.

Antes, como sempre: `supabase/consultas/conferir_migrations_aplicadas.sql`.
Até a 036, tudo `true`.

Depois de rodar a 037:

```sql
-- 1. As três linhas da 037 na consulta de conferência dão true.

-- 2. Toda foto antiga virou capa: tem de dar 0.
SELECT count(*) AS sem_galeria
  FROM modelo m
 WHERE m.foto_url IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM modelo_foto f
                    WHERE f.modelo_id = m.modelo_id AND f.deleted_at IS NULL);

-- 3. As regras antigas do bucket saíram: tem de dar 0.
SELECT count(*) AS regras_antigas
  FROM pg_policies
 WHERE schemaname = 'storage' AND tablename = 'objects'
   AND policyname LIKE 'auth users can % produto fotos';
```

## A 036 (aplicada — 2026-12-07)

Aplicada junto com o `alinhar_filamentos.sql`, com a loja posta no ar. O leque
está no ar com 46 cores. Dois tropeços na subida, para a próxima view pública:
a configuração da loja nunca tinha sido salva (`vitrine_config` vazia, e a view
só mostra loja publicada), e a chave colada na Vercel estava cortada (401
"Invalid API key"). O que segue é o procedimento como foi escrito.

`036_cores_publicas.sql` cria a view `cores_publicas`: as cores de filamento
com rolo ATIVO, para o leque "Nossas cores" da home da Vitrine. Só nome,
grupo, cor da amostra, ordem e tipos (PLA, Silk, PETG) — **nada** de gramas,
marca, número de rolo ou preço. Não mexe em tabela nenhuma.

**Nada quebra sem ela.** A Vitrine trata qualquer falha como "sem cores" e a
seção some da home; o resto do site não percebe.

Antes, como sempre: `supabase/consultas/conferir_migrations_aplicadas.sql`.

**E rode `supabase/consultas/alinhar_filamentos.sql` antes da 036.** A view lê
as colunas de cor do tom (`cor_hex`, `cor_hex2`, `cor_hex3`), que entraram na
026 depois de ela já ter rodado. Se elas faltarem, a 036 para com
`column t.cor_hex does not exist` e não cria nada. Isso não estraga nada, mas
também não cria a view. O alinhamento é seguro de rodar sempre: o que já está
em dia, ele não toca. E traz de quebra o `limite_compra`, que a conferência de
2026-12-02 deu como faltando. Na consulta de conferência, as duas linhas da
026 precisam dar `true`.

Depois de rodar a 036:

```sql
-- 1. A view existe e a chave anônima lê
SELECT to_regclass('public.cores_publicas') IS NOT NULL                 AS view,
       has_table_privilege('anon', 'public.cores_publicas', 'SELECT') AS anon_le;

-- 2. O que o site vai mostrar
SELECT loja_slug, nome, grupo, tipos
  FROM cores_publicas
 ORDER BY loja_slug, ordem_grupo, ordem_tom;
```

**Se a segunda voltar vazia**, a loja não está publicada: a view só mostra
workspace com `vitrine_config.publicado`. No sistema, *Vitrine →
Configuração*: salvar o endereço (`loja_slug`) e **Pôr no ar**. Atenção:
o mesmo interruptor abre as outras views públicas da 025 (`catalogo_publico`
e companhia) — elas só mostram produto marcado para o site, mas passam a ser
legíveis pela internet.

**E a Vitrine precisa de três variáveis** no projeto **dela** na Vercel
(Settings → Environment Variables), e de um novo deploy:

| Variável | Valor |
|---|---|
| `SUPABASE_URL` | o mesmo do projeto do sistema |
| `SUPABASE_ANON_KEY` | a chave **anônima** (pública) — nunca a `service_role` |
| `VITRINE_LOJA_SLUG` | o endereço salvo em *Vitrine → Configuração* |

Sem elas o leque não aparece. A home lê a view a cada 10 minutos. Quando
algo falha, o motivo fica no log da Vercel com o prefixo `[cores]`: 401 é a
chave errada, 404 é a 036 que não rodou, e "veio vazia" quer dizer loja fora do ar.

**O catálogo usa as mesmas três, e mais uma** (sem migration nova — são as
views da `025`):

| Variável | Valor |
|---|---|
| `CATALOGO_DO_BANCO` | `1` — **só depois de cadastrar os produtos** |

Sem ela o site continua no catálogo de demonstração. Com ela, os produtos,
as seções, as categorias e as ocasiões passam a vir do sistema. O produto
só aparece se estiver **marcado para o site**, com **endereço (slug)** e
**preço de varejo**. Aqui a falha **quebra o deploy** de propósito (um site
sem produto é pior que o anterior no ar): o motivo fica no log com o prefixo
`[catalogo]`.

## A 035 (aplicada — conferido em 2026-12-02)

`035_pedido_atividade.sql` cria a tabela `pedido_atividade` e **três
gatilhos** — em `pedido`, `pedido_item` e `pedido_anexo` — que gravam
sozinhos quem fez o quê no card.

**Nada quebra sem ela.** O card lê o histórico numa consulta à parte que
falha em silêncio: sem a migration, o bloco "Atividade" mostra só os
comentários, como antes. Foi conferido na tela nesse estado.

Dois pontos para conferir depois de rodar, porque os dois falham calados:

1. Os gatilhos são **AFTER**, e a função que escreve engole qualquer erro
   (`EXCEPTION WHEN OTHERS`). É de propósito — histórico nunca pode derrubar
   o salvamento de um card — mas significa que, se algo estiver errado, o
   sintoma é "o histórico fica vazio", e mais nada.
2. A tabela tem política de SELECT e de INSERT, e **nenhuma de UPDATE ou
   DELETE**: um histórico editável não serve para resolver discussão.

Conferir (o histórico do Supabase não serve):

```sql
SELECT
  (SELECT COUNT(*) FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'pedido_atividade') AS tabela,
  (SELECT COUNT(*) FROM pg_trigger
    WHERE tgname IN ('trg_pedido_atividade',
                     'trg_pedido_item_atividade',
                     'trg_pedido_anexo_atividade')) AS gatilhos,
  (SELECT string_agg(cmd, ', ' ORDER BY cmd) FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'pedido_atividade') AS politicas;
```

Esperado: `tabela = 1`, `gatilhos = 3`, `politicas = INSERT, SELECT`.

E, para ver o gatilho funcionando de verdade, mexa em qualquer card pela
esteira (mude a coluna, marque um prazo) e rode:

```sql
SELECT acao, campo, de, para, alvo, created_at
  FROM pedido_atividade ORDER BY created_at DESC LIMIT 10;
```

## Já aplicadas até a 034

A **032** (bucket `pedido-anexos`, caminho e capa) e a
**033** (retirada do UNIQUE global de `numero_pedido`) foram aplicadas em
2026-11-29, nesta ordem, e conferidas na tela — a conta de teste cria card e
o bloco de anexos aparece normal.

A `033` corrigiu um problema que a `019` já tinha diagnosticado e deixado
anotado: `PED-2026-0001` é gerado com MAX+1 sob RLS, ou seja, por workspace,
mas produção carregava um `UNIQUE` global herdado do painel. Com uma conta só
isso nunca apareceu. Com duas, a segunda batia em
`duplicate key value violates unique constraint "pedido_numero_pedido_key"`
ao criar qualquer card — sem nada repetido do lado dela.

Falta ainda, e não é migration: `supabase/consultas/importar_filamentos.sql`,
que traz os 109 rolos da planilha e **roda uma vez só** — confira em
`/insumos/filamentos` se os rolos já estão lá antes de rodar.

## Uma por vez, no SQL Editor

É assim que as migrations deste projeto são aplicadas, e é o fluxo que o
usuário prefere: abrir o arquivo, colar no SQL Editor do Supabase, executar, e
só então publicar o código que depende dela.

**Não existe mais um arquivo que junta as pendentes.** Ele fazia sentido com
sete arquivos acumulados na fila; com uma de cada vez, só acrescentava um
passo de geração entre o que foi escrito e o que é colado — e um passo a mais
é um lugar a mais para o conteúdo sair errado sem ninguém ver.

A ordem é sempre **migration primeiro, deploy depois**: a Vercel publica a
`main` a cada push, e se o código chegar antes da migration, as telas que
dependem dela quebram. As telas novas mostram uma caixa dizendo qual arquivo
falta em vez de um código de erro, mas é uma rede de segurança, não um plano.

Toda migration deste repositório **pode rodar duas vezes sem duplicar nada**.
Colar a mesma de novo é o erro mais fácil de cometer quando se aplica à mão, e
há teste de banco provando que isso não quebra.

### O que já foi aplicado

| # | Arquivo | O que trouxe |
|---|---|---|
| 025 | `025_vitrine.sql` | categorias, tags, seções, campos de vitrine no produto, config da loja e as 4 views públicas |
| 026 | `026_filamentos.sql` | rolos, compras, marcas, grupos de cor, tons, pesagens e limites |
| 027 | `027_identidade.sql` | as logos da marca, o lema e o bucket onde elas ficam |
| 028 | `028_calculadora.sql` | canais de venda com faixas, preço mínimo, atacado, mão de obra, insumos, embalagem e a impressora padrão |
| 029 | `029_consignado_livro.sql` | o livro de movimentações por loja, conferências, preço com vigência e os dados do Pix |
| 030 | `030_consignado_conversao.sql` | converteu os envios e acertos em movimentações históricas |
| 031 | `031_calculadora_sem_arredondamento.sql` | tirou o arredondamento por canal e arquivou Feira e Instagram |

### O que conferir depois das pendentes

**032** — o bucket e as colunas:

```sql
select id from storage.buckets where id = 'pedido-anexos';
select column_name from information_schema.columns
 where table_name = 'pedido_anexo' and column_name in ('caminho','eh_capa');
```

Esperado: 1 linha e 2 linhas.

**033** — o global saiu e o por-workspace ficou:

```sql
select conname from pg_constraint
 where conrelid = 'pedido'::regclass and contype = 'u';
select indexname from pg_indexes
 where tablename = 'pedido' and indexname = 'idx_pedido_numero_user_unique';
```

Esperado: nenhuma constraint única só de `numero_pedido`, e o índice presente.
Se a `033` avisar que manteve o global, é porque o índice por workspace não
existe — rode a `019` antes e veja se ela reclamou de números repetidos.

## Depois de cada uma

**025** — confira que as quatro views existem:

```sql
select table_name from information_schema.views
 where table_schema = 'public'
   and table_name in ('catalogo_publico','secoes_publicas','categorias_publicas','tags_publicas');
```

Esperado: 4 linhas. Depois, siga [colocar-no-ar.md](vitrine/colocar-no-ar.md).

**026** — confira a semente:

```sql
select
  (select count(*) from filamento_tipo)      as tipos,      -- 3
  (select count(*) from filamento_grupo_cor) as grupos,     -- 21
  (select count(*) from filamento_tom)       as tons,       -- 40
  (select count(*) from filamento_marca)     as marcas,     -- 15
  (select count(*) from filamento_config)    as config;     -- 1
```

> A semente só roda para um workspace que já tenha produto cadastrado (é assim
> que ela descobre quem é o dono). Se vier tudo zero, é isso — e aí o cadastro
> fica em `/insumos/filamentos/config`.

**027** — confira que o bucket existe e a configuração nasceu:

```sql
select
  (select count(*) from storage.buckets where id = 'marca') as bucket,      -- 1
  (select lema from marca_config limit 1)                   as lema;        -- Carinho impresso em 3D
```

Depois, em **Configurações → Identidade**, suba as logos. A horizontal para
fundo escuro é a que a barra lateral usa.

**028** — uma consulta só confere a migration inteira:

```
supabase/consultas/conferir_calculadora.sql
```

Esperado: `tabelas` 7, `col_padrao` 2, `col_snapshot` 4, `indices_padrao` 2,
`rls` 7, `politicas` 7, `canais` 6, `preco` 1.

> Como a da `026`, a semente desta migration precisa de um workspace que já
> tenha equipamento, matéria-prima ou produto cadastrado — é assim que ela
> descobre quem é o dono. Vindo tudo zero em `canais`, cadastre pela tela:
> **Calculadora → Configurar custos → Preço e canais**.

Depois dela, duas coisas que só existem com ela aplicada: marcar a **impressora
e a matéria-prima padrão** (a calculadora abre com elas, em vez de "a primeira
da lista") e conferir se as **faixas da Shopee** no cadastro batem com a tabela
que a plataforma cobra hoje.

**029 e 030** — uma consulta só confere as duas:

```
supabase/consultas/conferir_consignado.sql
```

Depois da `029`: `tabelas` 6, `col_revendedor` 4, `col_acerto` 4,
`envio_opcional` YES, `checks` 2, `rls` 6, `politicas` 6, `bucket` 1, e
`movimentos` 0 — ainda não há conversão.

Depois da `030`, `movimentos` deixa de ser 0. **É aqui que você confere se a
troca deu certo:** abra uma loja em *Revendedores → (loja) → Saldo* e compare
o saldo por produto com o que a tela de envios mostrava. Os dois têm de bater,
porque a conversão é a mesma conta escrita de outro jeito —
`enviada − vendida − devolvida`. Há teste de banco provando isso item a item,
mas o seu olho nos dados reais é a conferência que vale.

> A `030` é a única migration desta leva que mexe em dado que já existe. Ela
> não remove nada: `envio`, `envio_item` e `acerto` continuam de pé e
> continuam sendo lidos. Se o saldo não bater, nada foi perdido — me diga o
> que divergiu.

Depois dela, três coisas que só existem com ela aplicada: marcar **quem recebe
do cliente** em cada loja (Cadastro), definir a **frequência de visita**, e
cadastrar a **chave Pix** em *Configurações → Pix*.

**Importação dos filamentos** — é o passo que traz os seus dados de hoje.
Confira os números depois:

```sql
select
  (select count(*) from filamento_rolo where status = 'ATIVO')   as na_prateleira, -- 109
  (select count(*) from filamento_rolo where status = 'ACABADO') as acabados,      -- 4
  (select count(*) from filamento_compra)                        as compras,       -- 6
  (select max(numero) from filamento_rolo)                       as maior_numero;  -- 113
```

Se a planilha mudou desde 2026-11-29, regenere o SQL antes de importar:

```powershell
node scripts/importar-filamentos.mjs > supabase/consultas/importar_filamentos.sql
```

### Se a importação reclamar

Ela resolve marca e tom **pelo nome**, contra o que a `026` semeou. Se algum
nome da planilha não existir lá, o `INSERT` falha inteiro — e falhar inteiro é
de propósito: metade dos rolos dentro seria pior. Nesse caso, cadastre o nome
que falta em `/insumos/filamentos/config` (ou em Marcas) e rode de novo.

Para ver o que ela vai inserir antes de rodar, abra o arquivo: é SQL legível,
uma linha por rolo, com o Nº da etiqueta na frente.

## "Apliquei e a tela continua pedindo"

É quase sempre o **cache de schema**. O Supabase fala com o banco por uma camada
(PostgREST) que guarda a lista de tabelas em memória; ela costuma se atualizar
sozinha depois de um DDL, e quando não atualiza o resultado é exatamente este: a
tabela existe no banco e a aplicação jura que não. O erro que chega é `PGRST205`,
e a tela não tem como distingui-lo de "a migration não rodou".

As migrations deste projeto já terminam com `NOTIFY pgrst, 'reload schema';`
justamente por isso — mas se você aplicou uma versão anterior delas, rode à mão:

```sql
NOTIFY pgrst, 'reload schema';
```

E recarregue a página com Ctrl+Shift+R.

### Se o banco está cheio e a tela continua pedindo

Foi o que aconteceu de verdade: as 8 tabelas no lugar, 113 rolos dentro, e a
tela ainda pedindo a 026. **Não era cache.** A 026 ganhou depois as colunas de
cor do tom e do grupo — as que fazem um dual color aparecer em degradê. O
código lê essas colunas, e pedir coluna inexistente dá o **mesmo erro** de
tabela inexistente: a tela não tem como distinguir e acusa o motivo errado.

```
supabase/consultas/alinhar_filamentos.sql
```

Põe uma 026 antiga em dia: acrescenta as colunas, preenche as cores dos sete
tons multicoloridos e recarrega o cache. Tudo `IF NOT EXISTS` e idempotente —
é seguro rodar mesmo se você já estiver em dia. O arquivo é ensaiado em
`tests/integration/filamentos.test.ts` contra um banco levado de propósito ao
estado antigo.

### Para ver o que existe de fato

```
supabase/consultas/conferir_filamentos.sql
```

Recarrega o cache e lista, item a item, cada tabela e cada coluna que o código
usa, com o que fazer quando algo falta. **É uma consulta só** de propósito: o
editor do Supabase mostra apenas o resultado da última instrução, e a primeira
versão deste arquivo tinha três — a checagem que importava ficava escondida.

## O que eu não consegui verificar

As telas de `/vitrine`, `/insumos/filamentos`, `/calculadora/config/preco` e
as novas do consignado (`/revendedores/[id]/saldo`, `/conferir` e o relatório)
**nunca rodaram contra um banco de verdade** — não há sessão de teste nesta
máquina, e eu não uso a sua senha. O que foi verificado:

- as migrations aplicam num PostgreSQL limpo (85 testes de banco);
- a conversão do consignado foi provada num Postgres real: o saldo do livro
  bate com a fórmula antiga item a item, rodar duas vezes não duplica nada, e
  os preços de cada envio são preservados;
- a importação inteira roda sobre elas e os números batem com a planilha;
- as regras de negócio têm 384 testes, entre eles o caso de referência da
  calculadora, que é um print do seu próprio uso;
- tudo compila e o build passa.

O que falta é o encontro das duas coisas: abrir as telas com o banco atrás. Se
algo quebrar, o erro vai aparecer como "Código do erro: …" — me mande o número
junto com o que você estava fazendo, que eu acho no log do servidor.
