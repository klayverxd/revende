-- =============================================================
-- conferir_filamentos.sql — "apliquei a 026 e a tela ainda pede"
-- =============================================================
-- Rode no SQL Editor do Supabase. Primeiro ele manda o PostgREST recarregar
-- o schema (causa comum do sintoma: a tabela existe e a aplicação não a
-- enxerga), depois diz, item a item, o que existe de fato.
--
-- É UMA CONSULTA SÓ, de propósito: o editor do Supabase mostra apenas o
-- resultado da ÚLTIMA instrução, e a versão anterior deste arquivo tinha
-- três — a checagem que importava ficava escondida.
--
-- Leia a coluna `situacao`. Qualquer "FALTA" diz o que fazer na coluna
-- `o_que_fazer`.
-- =============================================================

NOTIFY pgrst, 'reload schema';

WITH tabelas AS (
  SELECT t.nome, to_regclass('public.' || t.nome) IS NOT NULL AS ok
  FROM unnest(ARRAY[
    'filamento_tipo', 'filamento_grupo_cor', 'filamento_tom', 'filamento_marca',
    'filamento_compra', 'filamento_rolo', 'filamento_pesagem', 'filamento_config'
  ]) AS t(nome)
),
colunas AS (
  SELECT c.tabela, c.coluna,
         EXISTS (
           SELECT 1 FROM information_schema.columns ic
            WHERE ic.table_schema = 'public'
              AND ic.table_name = c.tabela
              AND ic.column_name = c.coluna
         ) AS ok
  FROM (VALUES
    -- As colunas de cor entraram depois da primeira versão da 026. São elas
    -- que fazem o dual color aparecer em degradê — e, sem elas, a leitura do
    -- sistema falha inteira e a tela diz que falta a migration.
    ('filamento_grupo_cor', 'cor_hex2'),
    ('filamento_grupo_cor', 'cor_hex3'),
    ('filamento_tom',       'cor_hex'),
    ('filamento_tom',       'cor_hex2'),
    ('filamento_tom',       'cor_hex3'),
    -- O resto do que o código lê, para nenhuma surpresa passar batido.
    ('filamento_rolo',      'data_entrada'),
    ('filamento_rolo',      'compra_id'),
    ('filamento_compra',    'valor_pago'),
    ('filamento_compra',    'recebida_em'),
    ('filamento_marca',     'peso_carretel_g'),
    ('filamento_pesagem',   'origem')
  ) AS c(tabela, coluna)
)
SELECT * FROM (
  SELECT
    1 AS ordem,
    'tabela ' || nome        AS item,
    CASE WHEN ok THEN 'ok' ELSE 'FALTA' END AS situacao,
    CASE WHEN ok THEN '' ELSE 'aplique supabase/migrations/026_filamentos.sql' END AS o_que_fazer
  FROM tabelas

  UNION ALL

  SELECT
    2,
    'coluna ' || tabela || '.' || coluna,
    CASE WHEN ok THEN 'ok' ELSE 'FALTA' END,
    CASE WHEN ok THEN '' ELSE 'rode supabase/consultas/alinhar_filamentos.sql' END
  FROM colunas

  UNION ALL

  SELECT 3, 'dados: ' || d.rotulo, d.quantos::text,
         CASE WHEN d.quantos = 0 THEN 'semente não rodou — precisa de um produto cadastrado' ELSE '' END
  FROM (VALUES
    ('tipos',   (SELECT count(*) FROM filamento_tipo)),
    ('grupos',  (SELECT count(*) FROM filamento_grupo_cor)),
    ('tons',    (SELECT count(*) FROM filamento_tom)),
    ('marcas',  (SELECT count(*) FROM filamento_marca)),
    ('config',  (SELECT count(*) FROM filamento_config)),
    ('rolos',   (SELECT count(*) FROM filamento_rolo)),
    ('compras', (SELECT count(*) FROM filamento_compra))
  ) AS d(rotulo, quantos)
) AS tudo
ORDER BY ordem, situacao DESC, item;
