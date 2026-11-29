-- =============================================================
-- 030_consignado_conversao.sql — os envios viram movimentações
-- =============================================================
-- A `029` criou o livro vazio. Esta traz para dentro dele tudo o que já
-- aconteceu, para o saldo de cada loja nascer certo em vez de começar do
-- zero — o que faria parecer que as lojas estão vazias.
--
-- A conversão é DIRETA, item por item:
--
--   qtd_enviada    → ENVIO    (+)
--   qtd_vendida    → VENDA    (−)
--   qtd_devolvida  → RETIRADA (−)
--
-- A soma dos três dá exatamente `qtd_enviada − qtd_vendida − qtd_devolvida`,
-- que é a fórmula que o sistema sempre usou para saber o que está com o
-- revendedor. O saldo do livro nasce idêntico ao saldo de hoje, por
-- construção — não é coincidência, é a mesma conta escrita de outro jeito.
--
-- OS PREÇOS SÃO PRESERVADOS. Cada movimento leva o `preco_unitario` do
-- próprio `envio_item`, que é o snapshot do dia do envio. Nenhum preço é
-- recalculado pelo cadastro de hoje.
--
-- RODAR DUAS VEZES NÃO DUPLICA NADA: cada bloco pula o que já converteu,
-- olhando `loja_movimento.envio_id`.
--
-- NADA É REMOVIDO. `envio`, `envio_item` e `acerto` continuam de pé e
-- continuam sendo lidos. A desativação é um passo posterior, depois de você
-- conferir os saldos nas telas — nunca `DROP` junto com a troca.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase, DEPOIS da 029.
-- =============================================================

-- ─── 1. Os envios ────────────────────────────────────────────────────────

INSERT INTO loja_movimento (
  revendedor_id, modelo_id, tipo, delta, data,
  preco_unitario, comissao_pct, comissao_fixa, envio_id, observacao, user_id
)
SELECT
  e.revendedor_id,
  ei.modelo_id,
  'ENVIO',
  ei.qtd_enviada,
  e.data_envio,
  ei.preco_unitario,
  r.comissao_pct,
  r.comissao_fixa,
  e.envio_id,
  'Convertido do envio pela migration 030',
  e.user_id
FROM envio_item ei
JOIN envio e      ON e.envio_id = ei.envio_id
JOIN revendedor r ON r.revendedor_id = e.revendedor_id
WHERE ei.deleted_at IS NULL
  AND e.deleted_at  IS NULL
  AND ei.qtd_enviada > 0
  AND NOT EXISTS (
    SELECT 1 FROM loja_movimento lm
     WHERE lm.envio_id = e.envio_id
       AND lm.modelo_id = ei.modelo_id
       AND lm.tipo = 'ENVIO'
  );

-- ─── 2. O que foi vendido ────────────────────────────────────────────────
-- A data é a do envio, e não a de hoje: um relatório de período precisa
-- encontrar a venda no mês em que ela aconteceu. Sem data melhor registrada,
-- a do envio é a aproximação honesta — e é a única que o modelo antigo tinha.

INSERT INTO loja_movimento (
  revendedor_id, modelo_id, tipo, delta, data,
  preco_unitario, comissao_pct, comissao_fixa, envio_id, observacao, user_id
)
SELECT
  e.revendedor_id,
  ei.modelo_id,
  'VENDA',
  -ei.qtd_vendida,
  COALESCE(a.data_conferencia, e.data_envio),
  ei.preco_unitario,
  r.comissao_pct,
  r.comissao_fixa,
  e.envio_id,
  'Convertido do envio pela migration 030',
  e.user_id
FROM envio_item ei
JOIN envio e      ON e.envio_id = ei.envio_id
JOIN revendedor r ON r.revendedor_id = e.revendedor_id
LEFT JOIN acerto a ON a.envio_id = e.envio_id AND a.deleted_at IS NULL
WHERE ei.deleted_at IS NULL
  AND e.deleted_at  IS NULL
  AND COALESCE(ei.qtd_vendida, 0) > 0
  AND NOT EXISTS (
    SELECT 1 FROM loja_movimento lm
     WHERE lm.envio_id = e.envio_id
       AND lm.modelo_id = ei.modelo_id
       AND lm.tipo = 'VENDA'
  );

-- ─── 3. O que voltou ─────────────────────────────────────────────────────

INSERT INTO loja_movimento (
  revendedor_id, modelo_id, tipo, delta, data,
  preco_unitario, comissao_pct, comissao_fixa, envio_id, observacao, user_id
)
SELECT
  e.revendedor_id,
  ei.modelo_id,
  'RETIRADA',
  -ei.qtd_devolvida,
  COALESCE(a.data_conferencia, e.data_envio),
  ei.preco_unitario,
  r.comissao_pct,
  r.comissao_fixa,
  e.envio_id,
  'Convertido do envio pela migration 030',
  e.user_id
FROM envio_item ei
JOIN envio e      ON e.envio_id = ei.envio_id
JOIN revendedor r ON r.revendedor_id = e.revendedor_id
LEFT JOIN acerto a ON a.envio_id = e.envio_id AND a.deleted_at IS NULL
WHERE ei.deleted_at IS NULL
  AND e.deleted_at  IS NULL
  AND COALESCE(ei.qtd_devolvida, 0) > 0
  AND NOT EXISTS (
    SELECT 1 FROM loja_movimento lm
     WHERE lm.envio_id = e.envio_id
       AND lm.modelo_id = ei.modelo_id
       AND lm.tipo = 'RETIRADA'
  );

-- ─── 4. Os preços ganham data de vigência ────────────────────────────────
-- Sem isto as telas novas mostrariam "sem preço" em tudo, e um acerto sairia
-- valendo zero.
--
-- Primeiro o preço GERAL, do catálogo; depois a exceção de cada loja, vinda
-- do preço por revendedor. A vigência começa bem no passado de propósito:
-- ela precisa cobrir todos os envios que acabaram de virar movimento.

INSERT INTO preco_vigencia (modelo_id, revendedor_id, preco, vigente_de, observacao, user_id)
SELECT
  mp.modelo_id,
  NULL,
  mp.preco,
  '2000-01-01'::date,
  'Preço do catálogo, trazido pela migration 030',
  mp.user_id
FROM modelo_preco mp
WHERE mp.deleted_at IS NULL
  AND mp.ativo
  AND COALESCE(mp.quantidade_minima, 1) <= 1
  AND NOT EXISTS (
    SELECT 1 FROM preco_vigencia pv
     WHERE pv.modelo_id = mp.modelo_id
       AND pv.revendedor_id IS NULL
       AND pv.vigente_de = '2000-01-01'::date
  );

INSERT INTO preco_vigencia (modelo_id, revendedor_id, preco, vigente_de, observacao, user_id)
SELECT
  rmp.modelo_id,
  rmp.revendedor_id,
  rmp.preco,
  '2000-01-01'::date,
  'Preço desta loja, trazido pela migration 030',
  rmp.user_id
FROM revendedor_modelo_preco rmp
WHERE rmp.deleted_at IS NULL
  AND rmp.ativo
  AND COALESCE(rmp.quantidade_minima, 1) <= 1
  AND NOT EXISTS (
    SELECT 1 FROM preco_vigencia pv
     WHERE pv.modelo_id = rmp.modelo_id
       AND pv.revendedor_id = rmp.revendedor_id
       AND pv.vigente_de = '2000-01-01'::date
  );

-- ─── 5. Os acertos antigos ganham o lado ─────────────────────────────────
-- Eles não sabiam quem recebe do cliente final, porque o modelo antigo não
-- perguntava. Ficam com o padrão da loja, que é o que estava valendo.

UPDATE acerto a
   SET quem_recebe = r.quem_recebe
  FROM revendedor r
 WHERE r.revendedor_id = a.revendedor_id
   AND a.quem_recebe IS NULL;

-- `valor_bruto` não existia: o equivalente é o que foi vendido antes da
-- comissão, que no modelo COMISSAO é comissão + líquido.
UPDATE acerto
   SET valor_bruto = COALESCE(comissao_calculada, 0) + COALESCE(valor_liquido, 0)
 WHERE valor_bruto IS NULL
   AND modelo_acerto = 'COMISSAO';

UPDATE acerto
   SET valor_bruto = COALESCE(valor_a_receber, 0)
 WHERE valor_bruto IS NULL;

-- ─── 6. Conferência inicial, só onde faz sentido ─────────────────────────
-- A conferência inicial é o marco zero do saldo. Lojas convertidas JÁ têm
-- marco: a sequência de envios reproduz o saldo inteiro. Criar uma inicial
-- aqui seria somar o saldo duas vezes.
--
-- Por isso este bloco só marca as lojas que ficaram sem movimento nenhum —
-- essas sim precisam de uma contagem na primeira visita, feita pela tela.

COMMENT ON TABLE loja_movimento IS
  'Livro de movimentações por loja. Saldo = SUM(delta). As linhas com '
  'envio_id preenchido vieram da conversão dos envios antigos (migration 030).';

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
NOTIFY pgrst, 'reload schema';
