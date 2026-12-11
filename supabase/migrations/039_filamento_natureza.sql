-- ============================================================================
-- 039 — Como é a cor do filamento: lisa, outlet, bicolor ou degradê
-- ============================================================================
-- "Troca de cor" queria dizer duas coisas diferentes no cadastro, e o sistema
-- tratava as duas como multicolor:
--
--   * OUTLET — a sobra que o fabricante vende quando troca a cor da máquina.
--     É UMA cor só (o rolo que chegou é laranja), mas nunca mais se compra
--     igual. O usuário explicou isso em 2026-12-11 sobre os dois rolos
--     "Laranja, troca de cor" (nº 43 e 92, PLA Volt), que a semente da 026
--     pintava de laranja e vermelho como se mudassem de cor.
--   * BICOLOR / DEGRADÊ — o filamento que muda de cor de verdade: duas ou
--     três cores lado a lado no fio (bicolor, tricolor), ou a cor que muda
--     ao longo do rolo (degradê, arco-íris). Esses precisam estar bem claros,
--     porque a peça sai com mais de uma cor.
--
-- O que muda:
--
-- 1. `filamento_tom.natureza` diz qual dos quatro é o tom. LISA é o padrão,
--    então todo tom que já existe continua igual até alguém dizer o contrário.
-- 2. Os tons que a semente da 026 trouxe são classificados pelo nome, e os
--    dois "troca de cor" mudam de nome para não confundir mais:
--      "Laranja, troca de cor"      → "Laranja outlet"        (OUTLET)
--      "Azul e verde, troca de cor" → "Azul e verde, bicolor" (BICOLOR,
--                                     resposta do usuário em 2026-12-11)
--      "... dual color"             → BICOLOR
--      "Arco-íris"                  → DEGRADE
--    "Roxo galáxia" e "Branco translúcido" continuam LISA: a segunda cor
--    deles só desenha o efeito na amostra, o fio é de uma cor.
-- 3. Compra de outlet sem cor: o pacote de outlet chega com a cor que o
--    fabricante tinha. `filamento_compra.tom_id` passa a aceitar nulo, e só
--    quando `outlet` é verdadeiro. A cor é dita no recebimento, e aí o tom
--    é gravado na compra.
-- 4. `cores_publicas` deixa o outlet de fora (decisão do usuário,
--    2026-12-11): o site mostra só a cor que o cliente pode pedir de novo.
--    As COLUNAS da view são as mesmas da 036 — `CREATE OR REPLACE VIEW` não
--    tira coluna, e a 036 precisa poder rodar de novo depois desta.
--
-- Compatível com o código anterior: coluna nova com padrão, uma restrição a
-- menos e a mesma view com um filtro a mais. O código antigo não lê
-- `natureza` e nunca cria compra sem tom.
--
-- Rodar de novo não muda nada: cada passo confere antes de mexer.
-- ============================================================================

-- ─── 1. A natureza do tom ────────────────────────────────────────────────

ALTER TABLE filamento_tom
  ADD COLUMN IF NOT EXISTS natureza TEXT NOT NULL DEFAULT 'LISA'
    CHECK (natureza IN ('LISA', 'OUTLET', 'BICOLOR', 'DEGRADE'));

COMMENT ON COLUMN filamento_tom.natureza IS
  'LISA: uma cor, recomprável. OUTLET: uma cor, sobra de troca de cor na '
  'fábrica — não volta. BICOLOR: duas ou três cores lado a lado no fio. '
  'DEGRADE: a cor muda ao longo do rolo. Rótulos e regras em '
  'src/modules/filamento/natureza.ts.';

-- ─── 2. Os tons da semente, classificados ────────────────────────────────

-- O laranja de outlet é uma cor só: sai a segunda cor que o pintava de
-- vermelho. Primeiro a natureza e a cor, depois o nome — se já existir um
-- "Laranja outlet" no workspace, o nome fica, mas a classificação entra.
UPDATE filamento_tom
   SET natureza = 'OUTLET', cor_hex2 = NULL, cor_hex3 = NULL
 WHERE nome = 'Laranja, troca de cor'
   AND natureza = 'LISA'  -- rodar de novo não desfaz o que a pessoa escolheu depois
   AND deleted_at IS NULL;

UPDATE filamento_tom t
   SET nome = 'Laranja outlet'
 WHERE t.nome = 'Laranja, troca de cor'
   AND t.deleted_at IS NULL
   AND NOT EXISTS (
     SELECT 1 FROM filamento_tom o
      WHERE o.user_id IS NOT DISTINCT FROM t.user_id
        AND o.nome = 'Laranja outlet'
        AND o.deleted_at IS NULL
   );

UPDATE filamento_tom
   SET natureza = 'BICOLOR'
 WHERE nome = 'Azul e verde, troca de cor'
   AND natureza = 'LISA'
   AND deleted_at IS NULL;

UPDATE filamento_tom t
   SET nome = 'Azul e verde, bicolor'
 WHERE t.nome = 'Azul e verde, troca de cor'
   AND t.deleted_at IS NULL
   AND NOT EXISTS (
     SELECT 1 FROM filamento_tom o
      WHERE o.user_id IS NOT DISTINCT FROM t.user_id
        AND o.nome = 'Azul e verde, bicolor'
        AND o.deleted_at IS NULL
   );

-- Só mexe no que ainda está no padrão: se alguém já classificou à mão, vale
-- o que a pessoa escolheu.
UPDATE filamento_tom
   SET natureza = 'BICOLOR'
 WHERE natureza = 'LISA'
   AND deleted_at IS NULL
   AND (nome ILIKE '%dual color%' OR nome ILIKE '%bicolor%' OR nome ILIKE '%tricolor%');

UPDATE filamento_tom
   SET natureza = 'DEGRADE'
 WHERE natureza = 'LISA'
   AND deleted_at IS NULL
   AND nome = 'Arco-íris';

-- ─── 3. Compra de outlet, com a cor definida na chegada ──────────────────

ALTER TABLE filamento_compra
  ADD COLUMN IF NOT EXISTS outlet BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN filamento_compra.outlet IS
  'Compra de outlet: a cor só se sabe quando o pacote chega. Enquanto não '
  'chega, tom_id fica nulo; no recebimento a pessoa diz a cor e o tom é '
  'gravado aqui.';

ALTER TABLE filamento_compra ALTER COLUMN tom_id DROP NOT NULL;

-- Sem tom, só se for outlet. Uma compra comum sem cor seria um buraco: não
-- entra em conta nenhuma e não vira rolo com cor.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'filamento_compra_tom_ou_outlet'
       AND conrelid = 'filamento_compra'::regclass
  ) THEN
    ALTER TABLE filamento_compra
      ADD CONSTRAINT filamento_compra_tom_ou_outlet
      CHECK (tom_id IS NOT NULL OR outlet);
  END IF;
END;
$$;

-- ─── 4. O site não mostra outlet ─────────────────────────────────────────
-- A mesma definição da 036, com o filtro de natureza a mais. Ver o
-- cabeçalho da 036 para o resto do recorte.

CREATE OR REPLACE VIEW cores_publicas AS
SELECT
  cfg.loja_slug,
  t.nome                                   AS nome,
  g.nome                                   AS grupo,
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
  -- Outlet não volta: no site viraria uma cor que o cliente escolhe hoje e
  -- não consegue repetir no próximo pedido.
  AND t.natureza <> 'OUTLET'
  AND EXISTS (
    SELECT 1 FROM filamento_rolo r
     WHERE r.tom_id = t.tom_id
       AND r.status = 'ATIVO'
       AND r.deleted_at IS NULL
  );

COMMENT ON VIEW cores_publicas IS
  'Cores de filamento com rolo ativo, para o leque da Vitrine. Só nome, '
  'grupo, cores da amostra, ordem e tipos — nada de gramas, marca ou preço. '
  'Outlet fica de fora (039). Qualquer coluna nova aqui vai para a internet.';

GRANT SELECT ON cores_publicas TO anon, authenticated;
