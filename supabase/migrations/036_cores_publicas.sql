-- ============================================================================
-- 036 — As cores de filamento que a Vitrine mostra
-- ============================================================================
-- A home da Vitrine ganha um leque com as cores que dá para imprimir agora.
-- Elas vêm do cadastro de filamentos, AO VIVO (decisão do usuário em
-- 2026-12-07): rolo novo de uma cor nova, a cor aparece no site sozinha;
-- acabou o último rolo dela, ela sai. Ninguém mantém lista à mão.
--
-- Entra um TOM quando ele tem pelo menos um rolo ATIVO e não excluído. O
-- grupo "Não informado" fica de fora: é a gaveta de rolo sem cor anotada, e
-- no site viraria uma cartela cinza chamada "Não informado".
--
-- O que sai daqui vai para a internet, então a lista é curta de propósito:
-- nome do tom, nome do grupo, as cores da amostra, a ordem da prateleira e os
-- tipos em que aquele tom existe (PLA, Silk, PETG). NUNCA entram: gramas,
-- número do rolo, marca, compra, preço, quantos rolos há — nem o `user_id`.
--
-- Mesmo desenho das views da 025: view normal (sem `security_invoker`),
-- porque o visitante não tem workspace e a RLS das tabelas nunca o deixaria
-- ler nada. O portão é a própria definição, e o recorte por loja é o mesmo:
-- só workspace com `vitrine_config.publicado`.
--
-- Só cria uma view e dá SELECT nela. Não mexe em tabela nenhuma; o código
-- anterior não percebe que ela existe. Sem ela, a Vitrine esconde a seção.
--
-- ANTES DELA: supabase/consultas/alinhar_filamentos.sql. A view lê as cores
-- do tom (cor_hex, cor_hex2, cor_hex3), que chegaram à 026 depois de ela ter
-- rodado em produção. Sem elas esta migration para em "column t.cor_hex does
-- not exist" e não cria nada.
-- ============================================================================

CREATE OR REPLACE VIEW cores_publicas AS
SELECT
  cfg.loja_slug,
  t.nome                                   AS nome,
  g.nome                                   AS grupo,
  -- A cor do tom quando ele tem a sua; senão a do grupo, com o degradê do
  -- grupo junto. Misturar a primeira cor do tom com a segunda do grupo daria
  -- um degradê que não existe em rolo nenhum.
  COALESCE(t.cor_hex, g.cor_hex)           AS cor_hex,
  CASE WHEN t.cor_hex IS NULL THEN g.cor_hex2 ELSE t.cor_hex2 END AS cor_hex2,
  CASE WHEN t.cor_hex IS NULL THEN g.cor_hex3 ELSE t.cor_hex3 END AS cor_hex3,
  g.ordem                                  AS ordem_grupo,
  t.ordem                                  AS ordem_tom,
  ARRAY(
    SELECT tp.nome
      FROM filamento_tipo tp
     WHERE tp.deleted_at IS NULL
       AND EXISTS (
         SELECT 1 FROM filamento_rolo r
          WHERE r.tom_id = t.tom_id
            AND r.tipo_id = tp.tipo_id
            AND r.status = 'ATIVO'
            AND r.deleted_at IS NULL
       )
     ORDER BY tp.ordem, tp.nome
  )                                        AS tipos
FROM filamento_tom t
JOIN filamento_grupo_cor g ON g.grupo_id = t.grupo_id
JOIN vitrine_config cfg    ON cfg.user_id = t.user_id AND cfg.publicado
WHERE t.deleted_at IS NULL
  AND g.deleted_at IS NULL
  AND g.nome <> 'Não informado'
  AND EXISTS (
    SELECT 1 FROM filamento_rolo r
     WHERE r.tom_id = t.tom_id
       AND r.status = 'ATIVO'
       AND r.deleted_at IS NULL
  );

COMMENT ON VIEW cores_publicas IS
  'Cores de filamento com rolo ativo, para o leque da Vitrine. Só nome, '
  'grupo, cores da amostra, ordem e tipos — nada de gramas, marca ou preço. '
  'Qualquer coluna nova aqui vai para a internet.';

GRANT SELECT ON cores_publicas TO anon, authenticated;
