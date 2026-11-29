-- =============================================================
-- conferir_consignado.sql — a 029 entrou inteira?
-- =============================================================
-- UMA consulta só: o SQL Editor do Supabase mostra apenas o resultado do
-- ÚLTIMO comando, e um arquivo com vários SELECT esconde justamente o que
-- você quer ver.
--
-- Só lê. Pode rodar quantas vezes quiser.
--
-- Esperado depois da 029:
--   tabelas          6  (conferencia, conferencia_item, conferencia_foto,
--                        loja_movimento, preco_vigencia, config_pix)
--   col_revendedor   4  (quem_recebe, frequencia_visita_dias, proxima_visita,
--                        regra_preco_sem_contagem)
--   col_acerto       4  (conferencia_id, saldo_anterior, quem_recebe,
--                        valor_bruto)
--   envio_opcional   YES (acerto.envio_id deixou de ser obrigatório)
--   checks           2  (sinal combina com tipo; perda e ajuste com motivo)
--   rls              6
--   politicas        6
--   bucket           1  (fotos da visita)
--
-- Depois da 030, `movimentos` deixa de ser 0: é a conversão dos envios
-- antigos em movimentações históricas. E `saldos_divergentes` TEM DE SER 0:
-- é a prova de que o saldo do livro bate com o que o modelo antigo mostrava,
-- produto a produto, em todas as lojas.
-- =============================================================

SELECT
  (SELECT count(*) FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name IN (
      'conferencia', 'conferencia_item', 'conferencia_foto',
      'loja_movimento', 'preco_vigencia', 'config_pix'
    )) AS tabelas,

  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'revendedor'
      AND column_name IN (
        'quem_recebe', 'frequencia_visita_dias', 'proxima_visita',
        'regra_preco_sem_contagem'
      )) AS col_revendedor,

  (SELECT count(*) FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'acerto'
      AND column_name IN (
        'conferencia_id', 'saldo_anterior', 'quem_recebe', 'valor_bruto'
      )) AS col_acerto,

  (SELECT CASE WHEN is_nullable = 'YES' THEN 'YES' ELSE 'NAO — rode a 029' END
     FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'acerto'
      AND column_name = 'envio_id') AS envio_opcional,

  (SELECT count(*) FROM pg_constraint
    WHERE conname IN ('delta_combina_com_tipo', 'perda_e_ajuste_exigem_motivo')) AS checks,

  (SELECT count(*) FROM pg_tables
    WHERE schemaname = 'public' AND rowsecurity
      AND tablename IN (
        'conferencia', 'conferencia_item', 'conferencia_foto',
        'loja_movimento', 'preco_vigencia', 'config_pix'
      )) AS rls,

  (SELECT count(*) FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'conferencia', 'conferencia_item', 'conferencia_foto',
        'loja_movimento', 'preco_vigencia', 'config_pix'
      )) AS politicas,

  (SELECT count(*) FROM storage.buckets WHERE id = 'consignado') AS bucket,

  -- Dados: zero é o esperado antes da 030.
  (SELECT count(*) FROM loja_movimento WHERE deleted_at IS NULL) AS movimentos,
  (SELECT count(*) FROM conferencia    WHERE deleted_at IS NULL) AS conferencias,
  (SELECT count(*) FROM preco_vigencia WHERE deleted_at IS NULL) AS precos_vigentes,
  (SELECT count(*) FROM conferencia WHERE tipo = 'INICIAL' AND deleted_at IS NULL)
    AS conferencias_iniciais,
  (SELECT count(*) FROM revendedor WHERE deleted_at IS NULL AND ativo) AS lojas_ativas,

  -- Depois da 030: tem de bater com o saldo que a tela de envios mostrava.
  -- Zero divergente é o único resultado aceitável.
  (SELECT count(*)::int FROM (
     WITH antigo AS (
       SELECT e.revendedor_id, ei.modelo_id,
              SUM(ei.qtd_enviada - COALESCE(ei.qtd_vendida, 0) - COALESCE(ei.qtd_devolvida, 0)) AS saldo
         FROM envio_item ei JOIN envio e ON e.envio_id = ei.envio_id
        WHERE ei.deleted_at IS NULL AND e.deleted_at IS NULL
        GROUP BY 1, 2
     ), novo AS (
       SELECT revendedor_id, modelo_id, SUM(delta) AS saldo
         FROM loja_movimento WHERE deleted_at IS NULL
        GROUP BY 1, 2
     )
     SELECT 1 FROM antigo a FULL JOIN novo n
       ON n.revendedor_id = a.revendedor_id AND n.modelo_id = a.modelo_id
      WHERE COALESCE(a.saldo, -1) <> COALESCE(n.saldo, -1)
   ) q) AS saldos_divergentes;
