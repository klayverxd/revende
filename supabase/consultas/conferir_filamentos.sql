-- =============================================================
-- conferir_filamentos.sql — "apliquei a 026 e a tela ainda pede"
-- =============================================================
-- Rode isto no SQL Editor do Supabase. Ele faz duas coisas:
--
--   1. MANDA O POSTGREST RECARREGAR O SCHEMA. É a causa mais comum do
--      sintoma. O Supabase fala com o banco por uma camada (PostgREST) que
--      guarda em memória a lista de tabelas e colunas. Ela costuma se
--      atualizar sozinha depois de um DDL, mas quando não se atualiza o
--      resultado é exatamente este: a tabela existe no banco e a aplicação
--      jura que não. O erro que chega é `PGRST205`, e a tela não tem como
--      distingui-lo de "a migration não rodou".
--
--   2. DIZ O QUE EXISTE DE FATO, para separar "cache velho" de "migration
--      não aplicada" ou "aplicada pela metade".
--
-- Depois de rodar, recarregue a página do sistema com Ctrl+Shift+R.
-- =============================================================

NOTIFY pgrst, 'reload schema';

-- ─── As tabelas da 026 ───────────────────────────────────────────────────
-- Esperado: 8 linhas, todas com existe = true.

SELECT
  t.nome AS tabela,
  to_regclass('public.' || t.nome) IS NOT NULL AS existe
FROM unnest(ARRAY[
  'filamento_tipo', 'filamento_grupo_cor', 'filamento_tom', 'filamento_marca',
  'filamento_compra', 'filamento_rolo', 'filamento_pesagem', 'filamento_config'
]) AS t(nome)
ORDER BY t.nome;

-- ─── As colunas que a versão mais recente acrescentou ────────────────────
-- Se você aplicou a 026 antes de 2026-11-29, estas três não existem — e aí
-- não é cache: falta rodar o trecho de ALTER logo abaixo do resultado.

SELECT
  c.nome AS coluna_em_filamento_tom,
  EXISTS (
    SELECT 1 FROM information_schema.columns
     WHERE table_schema = 'public' AND table_name = 'filamento_tom'
       AND column_name = c.nome
  ) AS existe
FROM unnest(ARRAY['cor_hex', 'cor_hex2', 'cor_hex3']) AS c(nome);

-- ─── O que já tem dado dentro ────────────────────────────────────────────
-- Depois da 026 (semente): 3 tipos, 21 grupos, 40 tons, 15 marcas, 1 config.
-- Zerado em tudo significa que a semente não rodou — ela só semeia para um
-- workspace que já tenha PRODUTO cadastrado, que é como ela descobre o dono.

SELECT
  (SELECT count(*) FROM filamento_tipo)      AS tipos,
  (SELECT count(*) FROM filamento_grupo_cor) AS grupos,
  (SELECT count(*) FROM filamento_tom)       AS tons,
  (SELECT count(*) FROM filamento_marca)     AS marcas,
  (SELECT count(*) FROM filamento_config)    AS config,
  (SELECT count(*) FROM filamento_rolo)      AS rolos;

-- ─── Se faltarem as colunas de cor (e SÓ nesse caso) ─────────────────────
-- Isto é o pedaço novo da 026, isolado. É seguro rodar mesmo se já existir.
--
--   ALTER TABLE filamento_grupo_cor
--     ADD COLUMN IF NOT EXISTS cor_hex2 TEXT CHECK (cor_hex2 IS NULL OR cor_hex2 ~ '^#[0-9A-Fa-f]{6}$'),
--     ADD COLUMN IF NOT EXISTS cor_hex3 TEXT CHECK (cor_hex3 IS NULL OR cor_hex3 ~ '^#[0-9A-Fa-f]{6}$');
--
--   ALTER TABLE filamento_tom
--     ADD COLUMN IF NOT EXISTS cor_hex  TEXT CHECK (cor_hex  IS NULL OR cor_hex  ~ '^#[0-9A-Fa-f]{6}$'),
--     ADD COLUMN IF NOT EXISTS cor_hex2 TEXT CHECK (cor_hex2 IS NULL OR cor_hex2 ~ '^#[0-9A-Fa-f]{6}$'),
--     ADD COLUMN IF NOT EXISTS cor_hex3 TEXT CHECK (cor_hex3 IS NULL OR cor_hex3 ~ '^#[0-9A-Fa-f]{6}$');
--
--   NOTIFY pgrst, 'reload schema';
