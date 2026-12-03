-- =============================================================
-- historico_filamentos.sql — "cadastrei mais de 110 e a tela mostra 109"
-- =============================================================
-- SÓ LÊ. Não altera, não apaga e não cria nada. Rode no SQL Editor do
-- Supabase e leia de cima para baixo.
--
-- O que ele responde:
--   1. quantos rolos existem de verdade — e por que a tela mostra menos: a
--      tela de estoque conta SÓ os ATIVOS, e rolo acabado vai para a aba
--      Histórico;
--   2. se algum rolo foi EXCLUÍDO, quando e qual. Excluir aqui é só uma
--      marca (`deleted_at`): a linha continua no banco e dá para desfazer;
--   3. quando cada leva foi cadastrada, de hora em hora — é isso que separa
--      "eu digitei ontem à noite" de "um script inseriu tudo de uma vez";
--   4. como cada rolo entrou: pela TELA (que grava uma pesagem junto no
--      cadastro) ou por SCRIPT (que não grava nenhuma);
--   5. quais números faltam na sequência.
--
-- Vale saber antes de abrir: NADA no repositório apaga rolo de verdade.
-- `excluirRolo` só preenche `deleted_at`; `alinhar_filamentos.sql` só tem
-- ALTER e UPDATE de cor; e `importar_filamentos.sql` insere 109 ativos + 4
-- acabados e PULA o workspace inteiro se já houver qualquer rolo nele.
-- =============================================================

WITH base AS (
  SELECT r.*,
         EXISTS (SELECT 1 FROM filamento_pesagem p WHERE p.rolo_id = r.rolo_id) AS tem_pesagem
    FROM filamento_rolo r
),
resumo AS (
  SELECT
    count(*)                                                          AS total,
    count(*) FILTER (WHERE deleted_at IS NULL)                        AS vivos,
    count(*) FILTER (WHERE deleted_at IS NULL AND status = 'ATIVO')   AS ativos,
    count(*) FILTER (WHERE deleted_at IS NULL AND status = 'ACABADO') AS acabados,
    count(*) FILTER (WHERE deleted_at IS NOT NULL)                    AS excluidos,
    count(*) FILTER (WHERE tem_pesagem)                               AS pela_tela,
    count(*) FILTER (WHERE NOT tem_pesagem)                           AS sem_pesagem,
    max(numero)                                                       AS maior
  FROM base
),
faltando AS (
  SELECT g AS numero
    FROM generate_series(1, (SELECT greatest(coalesce(max(numero), 0), 1) FROM base)) AS g
   WHERE NOT EXISTS (SELECT 1 FROM base b WHERE b.numero = g)
)
SELECT linha.* FROM (
  SELECT 1 AS ordem, '0000' AS chave, 'linhas na tabela (tudo)' AS item,
         total::text AS valor, '' AS detalhe
    FROM resumo
  UNION ALL SELECT 1, '0010', 'rolos que o sistema enxerga', vivos::text,
                   'os que não estão excluídos' FROM resumo
  UNION ALL SELECT 1, '0020', '   ATIVO — é este número que a tela mostra', ativos::text,
                   '' FROM resumo
  UNION ALL SELECT 1, '0030', '   ACABADO — só na aba Histórico', acabados::text,
                   'não entra na contagem do estoque' FROM resumo
  UNION ALL SELECT 1, '0040', 'EXCLUÍDOS (deleted_at preenchido)', excluidos::text,
                   CASE WHEN excluidos > 0
                        THEN 'dá para desfazer: a linha continua no banco'
                        ELSE 'nenhum' END FROM resumo
  UNION ALL SELECT 1, '0050', 'entraram PELA TELA (têm pesagem)', pela_tela::text,
                   '' FROM resumo
  UNION ALL SELECT 1, '0060', 'entraram POR SCRIPT (sem pesagem)', sem_pesagem::text,
                   CASE WHEN sem_pesagem > 0
                        THEN 'é assim que importar_filamentos.sql insere'
                        ELSE '' END FROM resumo
  UNION ALL SELECT 1, '0070', 'maior número usado', coalesce(maior, 0)::text,
                   '' FROM resumo

  UNION ALL
  SELECT 2, to_char(date_trunc('hour', created_at), 'YYYYMMDDHH24'),
         'cadastrados em ' || to_char(date_trunc('hour', created_at), 'DD/MM') || ' às '
           || to_char(date_trunc('hour', created_at), 'HH24') || 'h',
         count(*)::text,
         'nº ' || min(numero) || '–' || max(numero)
           || ' · ' || count(*) FILTER (WHERE tem_pesagem) || ' pela tela'
           || CASE WHEN count(*) FILTER (WHERE deleted_at IS NOT NULL) > 0
                   THEN ' · ' || count(*) FILTER (WHERE deleted_at IS NOT NULL) || ' excluído(s)'
                   ELSE '' END
    FROM base GROUP BY date_trunc('hour', created_at)

  UNION ALL
  SELECT 3, lpad(numero::text, 6, '0'), 'EXCLUÍDO: rolo nº ' || numero,
         to_char(deleted_at, 'DD/MM HH24:MI'),
         'cadastrado em ' || to_char(created_at, 'DD/MM HH24:MI')
           || coalesce(' · ' || observacao, '')
    FROM base WHERE deleted_at IS NOT NULL

  UNION ALL
  SELECT 4, '9000', 'números que faltam na sequência',
         (SELECT count(*)::text FROM faltando),
         coalesce(
           (SELECT string_agg(f.numero::text, ', ' ORDER BY f.numero)
              FROM (SELECT numero FROM faltando ORDER BY numero LIMIT 40) f),
           '—')
) AS linha
ORDER BY ordem, chave, item;
