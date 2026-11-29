-- =============================================================
-- 033_numero_pedido_por_workspace.sql — o número do pedido é por LOJA
-- =============================================================
-- `PED-2026-0001` é o número que o cliente vê e que a dona da loja procura.
-- Ele é gerado com MAX+1 sob RLS, ou seja, cada workspace conta sozinho — e
-- é assim que tem de ser: dois negócios diferentes começam ambos no 0001.
--
-- Produção, porém, carrega um UNIQUE GLOBAL em `numero_pedido`, criado à mão
-- no painel antes das migrations existirem. A 019 já tinha diagnosticado e
-- criado o índice CERTO (user_id, numero_pedido), mas deixou o global de pé
-- com o aviso: "um segundo workspace que gere PED-2026-0001 vai falhar ao
-- criar pedido".
--
-- Foi exatamente o que aconteceu: com uma segunda conta no sistema, criar um
-- card na esteira morria com
--   duplicate key value violates unique constraint "pedido_numero_pedido_key"
-- sem que nada no workspace de quem clicou estivesse repetido.
--
-- Esta migration remove o global. A proteção não diminui: o índice por
-- workspace da 019 continua impedindo dois pedidos com o mesmo número dentro
-- da MESMA loja, que é a duplicata que importa.
--
-- SEGURANÇA: o global só cai se o índice por workspace existir de verdade. Se
-- a 019 tiver passado em modo aviso (havia duplicatas), nada é removido e a
-- migration avisa — ficar sem nenhuma unicidade é pior do que ficar com a
-- errada.
-- =============================================================

DO $$
DECLARE
  tem_por_workspace BOOLEAN;
  nome_global       TEXT;
BEGIN
  -- O índice certo: (user_id, numero_pedido), criado pela 019.
  SELECT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename  = 'pedido'
      AND indexname  = 'idx_pedido_numero_user_unique'
  ) INTO tem_por_workspace;

  -- O global pode ter sido criado como constraint (UNIQUE na coluna, que é o
  -- caso de produção e o da 010b) ou como índice solto. Procura os dois.
  SELECT c.conname
    INTO nome_global
  FROM pg_constraint c
  JOIN pg_class t ON t.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = t.relnamespace
  WHERE n.nspname = 'public'
    AND t.relname = 'pedido'
    AND c.contype = 'u'
    AND (
      SELECT array_agg(a.attname::TEXT ORDER BY a.attname)
      FROM unnest(c.conkey) k(attnum)
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
    ) = ARRAY['numero_pedido']
  LIMIT 1;

  IF nome_global IS NULL THEN
    RAISE NOTICE 'pedido: não há UNIQUE global em numero_pedido — nada a fazer.';
  ELSIF NOT tem_por_workspace THEN
    RAISE WARNING
      'pedido: UNIQUE global % mantido — o índice por workspace (idx_pedido_numero_user_unique) NÃO existe. Rode a 019 e confira o aviso de duplicatas antes de repetir esta migration.',
      nome_global;
  ELSE
    EXECUTE format('ALTER TABLE pedido DROP CONSTRAINT %I', nome_global);
    RAISE NOTICE 'pedido: UNIQUE global % removido; a unicidade agora é por workspace.', nome_global;
  END IF;
END $$;

COMMENT ON COLUMN pedido.numero_pedido IS
  'PED-AAAA-NNNN, sequencial POR WORKSPACE. Único via idx_pedido_numero_user_unique (user_id, numero_pedido); nunca global — lojas diferentes começam ambas no 0001.';
