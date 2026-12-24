-- =============================================================
-- conferir_migrations_aplicadas.sql — o que já rodou em produção
-- =============================================================
-- NÃO é migration: só lê. Fica fora de supabase/migrations/.
--
-- POR QUE EXISTE: as migrations deste projeto são aplicadas à mão no SQL
--   Editor, e a produção não tem histórico confiável — a tabela
--   supabase_migrations.schema_migrations existe, mas foi criada por uma
--   tentativa da integração com o GitHub que falhou e não reflete o que
--   está aplicado. Esta consulta verifica a "impressão digital" de cada
--   migration: um objeto que só ela cria.
--
-- Em produção, em 2026-11-02, deu 12 de 12 — mas a consulta parava na `024`.
--
-- ESSE FOI O BURACO: o aviso logo abaixo ("ao criar uma migration nova,
--   acrescente a impressão digital dela") não foi seguido da `025` em diante.
--   Resultado: o CLAUDE.md afirmou por três dias que a `025` estava aplicada,
--   a consulta não tinha como desmentir, e em 2026-12-02 o usuário descobriu
--   que não estava — aplicando-a. Daí a `025`…`035` entrarem aqui.
--
-- `019` e `022` têm trava de segurança: com dado sujo, rodam mas pulam o
--   índice/CHECK e só avisam por WARNING. Um `false` nelas não significa
--   "não rodou", e sim "achou duplicata ou valor inválido".
--
-- `030` e `031` não criam objeto nenhum: só mexem em dados. A impressão
--   digital delas é o efeito, e por isso estão na SEGUNDA consulta, no fim
--   do arquivo — rodar a primeira é sempre seguro, a segunda só depois de
--   `028` e `029` darem true.
--
-- AO CRIAR UMA MIGRATION NOVA, ACRESCENTE AQUI A IMPRESSÃO DIGITAL DELA.
-- Uma consulta que para numa migration antiga é pior que consulta nenhuma:
-- ela responde "12 de 12" com ar de quem conferiu tudo.
-- =============================================================

SELECT m.migration, m.verificacao, m.ok
FROM (VALUES
  ('018', 'acerto.data_conferencia',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'acerto' AND column_name = 'data_conferencia')),
  ('019', 'indice unico: preco por revendedor', to_regclass('public.idx_rmp_revendedor_modelo_qtd_unique') IS NOT NULL),
  ('019', 'indice unico: config_energia',       to_regclass('public.idx_config_energia_user_unique') IS NOT NULL),
  ('019', 'indice unico: numero do pedido',     to_regclass('public.idx_pedido_numero_user_unique') IS NOT NULL),
  ('020', 'revendedor.extrato_token',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'revendedor' AND column_name = 'extrato_token')),
  ('021', 'criado_por nas 9 tabelas',
    (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'criado_por'
       AND table_name IN ('pedido','pedido_item','envio','envio_item','acerto','producao','venda_direta','venda_direta_item','calculo_custo')) = 9),
  ('022', 'CHECK do status do pedido',
    EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'pedido_status_check')),
  ('022', 'demais CHECKs (5)',
    (SELECT count(*) FROM pg_constraint WHERE conname IN ('pedido_canal_check','pedido_prioridade_check','pedido_status_pagamento_check','pedido_forma_pagamento_check','pedido_item_tipo_check')) = 5),
  ('023', 'pedido.ordem_esteira',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pedido' AND column_name = 'ordem_esteira')),
  ('023', 'tabelas do card (6)',
    (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'
       AND table_name IN ('pedido_checklist','pedido_checklist_item','etiqueta','pedido_etiqueta','pedido_comentario','pedido_anexo')) = 6),
  ('024', 'modelo.is_coringa',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'modelo' AND column_name = 'is_coringa')),
  ('024', 'funcao feita a mao removida', to_regproc('public.trigger_set_updated_at') IS NULL),

  ('025', 'tabelas da vitrine (5)',
    (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'
       AND table_name IN ('vitrine_categoria','vitrine_tag','modelo_tag','vitrine_secao','vitrine_config')) = 5),
  ('025', 'views publicas (4)',
    (SELECT count(*) FROM information_schema.views WHERE table_schema = 'public'
       AND table_name IN ('catalogo_publico','secoes_publicas','categorias_publicas','tags_publicas')) = 4),

  ('026', 'tabelas de filamento (8)',
    (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'
       AND table_name IN ('filamento_tipo','filamento_grupo_cor','filamento_tom','filamento_marca',
                          'filamento_rolo','filamento_compra','filamento_pesagem','filamento_config')) = 8),
  -- Coluna que entrou na 026 em 2026-12-02, depois de a 026 já existir no
  -- repositório. False aqui com a linha de cima true = 026 antiga: rode
  -- supabase/consultas/alinhar_filamentos.sql.
  ('026', 'filamento_config.limite_compra',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'filamento_config' AND column_name = 'limite_compra')),
  -- As cores do tom também chegaram depois (2026-11-29). A 036 lê as três:
  -- false aqui = rode alinhar_filamentos.sql ANTES da 036, senão ela falha.
  ('026', 'filamento_tom.cor_hex/2/3 (3)',
    (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'filamento_tom'
       AND column_name IN ('cor_hex','cor_hex2','cor_hex3')) = 3),

  ('027', 'tabelas da identidade (2)',
    (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'
       AND table_name IN ('marca_arquivo','marca_config')) = 2),

  ('028', 'tabelas de preco e canal (7)',
    (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'
       AND table_name IN ('config_canal','config_canal_faixa','config_preco','config_faixa_atacado',
                          'config_mao_de_obra','config_insumo','config_embalagem')) = 7),

  ('029', 'tabelas do livro da loja (5)',
    (SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'
       AND table_name IN ('loja_movimento','conferencia','conferencia_item','preco_vigencia','config_pix')) = 5),
  ('029', 'revendedor.quem_recebe',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'revendedor' AND column_name = 'quem_recebe')),

  ('032', 'pedido_anexo.eh_capa',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pedido_anexo' AND column_name = 'eh_capa')),

  -- Atenção: também dá true num banco onde o UNIQUE global nunca existiu.
  -- Aqui ele existia (veio da 010b), então false = 033 não rodou.
  ('033', 'UNIQUE global de numero_pedido removido',
    NOT EXISTS (
      SELECT 1 FROM pg_constraint c
      JOIN pg_class t ON t.oid = c.conrelid
      JOIN pg_namespace n ON n.oid = t.relnamespace
      JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
      WHERE n.nspname = 'public' AND t.relname = 'pedido' AND c.contype = 'u'
        AND array_length(c.conkey, 1) = 1 AND a.attname = 'numero_pedido')),

  ('034', 'pedido_item.calculo_id',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pedido_item' AND column_name = 'calculo_id')),

  ('035', 'tabela pedido_atividade',
    to_regclass('public.pedido_atividade') IS NOT NULL),
  -- A tabela sem os gatilhos é o pior cenário: o histórico fica vazio e nada
  -- reclama, porque os gatilhos engolem erro de propósito.
  ('035', 'gatilhos de atividade (3)',
    (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal
       AND tgname IN ('trg_pedido_atividade','trg_pedido_item_atividade','trg_pedido_anexo_atividade')) = 3),

  ('036', 'view cores_publicas',
    to_regclass('public.cores_publicas') IS NOT NULL),

  ('037', 'tabela modelo_foto', to_regclass('public.modelo_foto') IS NOT NULL),
  ('037', 'view fotos_publicas', to_regclass('public.fotos_publicas') IS NOT NULL),
  ('037', 'bucket fechado por workspace (3 regras)',
    (SELECT count(*) FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
       AND policyname IN ('workspace envia fotos dos seus produtos','workspace troca fotos dos seus produtos','workspace apaga fotos dos seus produtos')) = 3),

  ('038', 'pedido_comentario.mencoes',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'pedido_comentario' AND column_name = 'mencoes')),
  ('038', 'tabela notificacao', to_regclass('public.notificacao') IS NOT NULL),
  ('038', 'tabela push_inscricao', to_regclass('public.push_inscricao') IS NOT NULL),
  ('038', 'funcoes do aviso (4)',
    (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
      WHERE n.nspname = 'public'
        AND p.proname IN ('pessoas_do_workspace','registrar_inscricao','inscricoes_para_aviso','remover_inscricao_expirada')) = 4),

  ('039', 'filamento_tom.natureza',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'filamento_tom' AND column_name = 'natureza')),
  ('039', 'filamento_compra.outlet',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'filamento_compra' AND column_name = 'outlet')),
  ('039', 'compra de outlet sem cor (regra)',
    EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'filamento_compra_tom_ou_outlet')),

  ('040', 'catalogo_publico aceita produto sem preço',
    pg_get_viewdef('catalogo_publico'::regclass) NOT LIKE '%base.preco) IS NOT NULL%'),

  ('041', 'vitrine_categoria.capa_modelo_id',
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vitrine_categoria' AND column_name = 'capa_modelo_id')),
  ('041', 'view capas_publicas', to_regclass('public.capas_publicas') IS NOT NULL),

  ('042', 'seção aceita os temas de nicho',
    EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'vitrine_secao'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%personalizado%')),

  ('043', 'seção aceita antiestresse e sacramentos',
    EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'vitrine_secao'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%antiestresse%' AND pg_get_constraintdef(oid) LIKE '%sacramentos%')),

  ('044', 'seção aceita utilidades',
    EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'vitrine_secao'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) LIKE '%utilidades%'))
) AS m(migration, verificacao, ok)
ORDER BY 1, 2;


-- =============================================================
-- SEGUNDA CONSULTA — só depois de a 028 e a 029 darem true acima
-- =============================================================
-- A `030` e a `031` não criam objeto nenhum: mexem em dados. Como leem
-- tabelas que só existem depois da 029 e da 028, ficam separadas — num banco
-- sem elas, esta consulta dá erro de "relation does not exist", e é isso
-- mesmo que ela deve dizer.
--
-- As duas são as ÚNICAS daqui em que `false` é ambíguo:
--   `030` dá false num workspace que nunca teve envio para converter;
--   `031` dá false se alguém reativou Feira ou Instagram à mão.
-- =============================================================

-- SELECT m.migration, m.verificacao, m.ok
-- FROM (VALUES
--   ('030', 'conversao dos envios antigos deixou rastro',
--     EXISTS (SELECT 1 FROM loja_movimento WHERE envio_id IS NOT NULL)),
--   ('031', 'canais Feira e Instagram arquivados',
--     NOT EXISTS (SELECT 1 FROM config_canal WHERE slug IN ('feira','instagram') AND deleted_at IS NULL))
-- ) AS m(migration, verificacao, ok)
-- ORDER BY 1, 2;
