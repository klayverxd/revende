-- =============================================================
-- conferir_calculadora.sql — a 028 entrou inteira?
-- =============================================================
-- UMA consulta só, de propósito: o SQL Editor do Supabase mostra apenas o
-- resultado do ÚLTIMO comando, então um arquivo com vários SELECT esconde
-- justamente o que você quer ver.
--
-- Só lê. Pode rodar quantas vezes quiser.
--
-- Esperado depois da 028:
--   tabelas         7   (config_canal, config_canal_faixa, config_preco,
--                        config_faixa_atacado, config_mao_de_obra,
--                        config_insumo, config_embalagem)
--   col_padrao      2   (padrao em config_equipamento e config_materia_prima)
--   col_snapshot    4   (as parcelas novas em calculo_custo)
--   indices_padrao  2   (um padrão por workspace, no máximo)
--   rls             7   (RLS ligado nas 7 tabelas novas)
--   politicas       7
--   canais         >0   (semeados pela própria migration)
--   preco           1
-- =============================================================

SELECT
  (SELECT count(*) FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN (
      'config_canal', 'config_canal_faixa', 'config_preco', 'config_faixa_atacado',
      'config_mao_de_obra', 'config_insumo', 'config_embalagem'
    )) AS tabelas,

  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public' AND column_name = 'padrao'
      AND table_name IN ('config_equipamento', 'config_materia_prima')) AS col_padrao,

  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'calculo_custo'
      AND column_name IN (
        'custo_mao_de_obra', 'custo_insumos', 'custo_embalagem', 'custo_modelagem'
      )) AS col_snapshot,

  (SELECT count(*) FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname IN ('idx_equipamento_padrao', 'idx_materia_padrao')) AS indices_padrao,

  (SELECT count(*) FROM pg_tables
    WHERE schemaname = 'public' AND rowsecurity
      AND tablename IN (
        'config_canal', 'config_canal_faixa', 'config_preco', 'config_faixa_atacado',
        'config_mao_de_obra', 'config_insumo', 'config_embalagem'
      )) AS rls,

  (SELECT count(*) FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'config_canal', 'config_canal_faixa', 'config_preco', 'config_faixa_atacado',
        'config_mao_de_obra', 'config_insumo', 'config_embalagem'
      )) AS politicas,

  (SELECT count(*) FROM config_canal WHERE deleted_at IS NULL) AS canais,
  (SELECT count(*) FROM config_canal_faixa)                    AS faixas_canal,
  (SELECT count(*) FROM config_preco)                          AS preco,
  (SELECT count(*) FROM config_faixa_atacado)                  AS faixas_atacado,
  (SELECT count(*) FROM config_mao_de_obra WHERE deleted_at IS NULL) AS mao_de_obra,
  (SELECT count(*) FROM config_insumo      WHERE deleted_at IS NULL) AS insumos,
  (SELECT count(*) FROM config_equipamento WHERE padrao)       AS equipamento_padrao,
  (SELECT count(*) FROM config_materia_prima WHERE padrao)     AS materia_padrao;
