# O que falta aplicar no banco

## O caminho curto: uma colagem só

```
supabase/consultas/aplicar_pendentes.sql
```

É tudo o que falta, na ordem certa, num arquivo. Abra, copie inteiro, cole no
SQL Editor do Supabase e execute. Rodar duas vezes não duplica nada.

O arquivo é **gerado** por `scripts/juntar-pendentes.mjs` a partir dos
originais, e é aplicado inteiro num Postgres limpo pelo teste
`tests/integration/filamentos.test.ts` — num banco no estado exato da
produção de hoje. Depois de aplicar uma migration à mão, tire-a de
`PENDENTES` no script e rode de novo.

Se preferir ir uma a uma — ou se a colagem única falhar no meio e você quiser
isolar onde —, o caminho longo está abaixo.

## O caminho longo, um arquivo por vez

Seis migrations e uma importação, nesta ordem. Tudo à mão, no SQL Editor do
Supabase — é como as migrations deste projeto sempre foram aplicadas.

Até isso rodar, as telas novas (`/vitrine`, `/insumos/filamentos` e
`/calculadora/config/preco`) mostram uma caixa dizendo qual arquivo falta, em
vez de um código de erro. O resto do sistema continua funcionando normalmente —
inclusive a calculadora, que sem a `028` usa os valores de fábrica e diz isso
numa linha embaixo da tabela de preços.

### A ordem

| # | Arquivo | O que traz | Pode rodar duas vezes? |
|---|---|---|---|
| 1 | `supabase/migrations/025_vitrine.sql` | categorias, tags, seções, campos de vitrine no produto, config da loja e as 4 views públicas | Sim |
| 2 | `supabase/migrations/026_filamentos.sql` | rolos, compras, marcas, grupos de cor, tons, pesagens e limites — com as listas da planilha já semeadas | Sim |
| 3 | `supabase/migrations/027_identidade.sql` | as logos da marca, o lema e o bucket onde elas ficam | Sim |
| 4 | `supabase/migrations/028_calculadora.sql` | canais de venda com faixas, preço mínimo, atacado, mão de obra, insumos, embalagem e a impressora padrão | Sim |
| 5 | `supabase/migrations/029_consignado_livro.sql` | o livro de movimentações por loja, conferências, preço com vigência e os dados do Pix | Sim |
| 6 | `supabase/migrations/030_consignado_conversao.sql` | converte os envios e acertos atuais em movimentações históricas | Sim (confere pelo `envio_id` o que já converteu) |
| 7 | `supabase/consultas/importar_filamentos.sql` | os **dados** da planilha: 109 rolos, 6 compras a caminho e 4 acabados | Sim (não duplica — para se já houver rolo) |

A ordem importa: a `027` cria uma view que usa uma tabela da `025`, e a
importação precisa das listas que a `026` semeia.

As seis migrations são aditivas: não removem nem renomeiam nada em uso, e o
código que está no ar hoje continua funcionando depois delas.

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
