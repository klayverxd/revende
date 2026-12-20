-- 040 — Produto sem preço entra no site como "sob consulta".
--
-- A 025 tirava do site todo produto sem preço, porque a Vitrine só sabia
-- mostrar um número e "R$ 0,00" seria pior do que sumir. Agora a Vitrine
-- mostra "Sob consulta" no lugar do valor, e o pedido pelo WhatsApp pergunta
-- o preço (decisão do usuário em 2026-12-19: o catálogo vai ao ar antes dos
-- preços, e eles chegam um a um).
--
-- Só a última condição do WHERE muda: as colunas são as mesmas, na mesma
-- ordem — é o que o CREATE OR REPLACE VIEW exige, e o que mantém de pé a
-- fotos_publicas (037), que é montada em cima desta.
--
-- Não depende de nenhuma migration depois da 025. Roda de novo sem efeito.
-- Ordem: pode ir antes ou depois do deploy da Vitrine — sem ela o site só
-- continua escondendo o que não tem preço.

CREATE OR REPLACE VIEW catalogo_publico AS
SELECT
  cfg.loja_slug,
  m.slug,
  m.nome,
  m.descricao_site                        AS descricao,
  m.disponibilidade,
  m.personalizavel,
  m.destaque,
  m.atacado,
  m.prazo_producao                        AS prazo,
  m.medidas,
  m.forma,
  m.foto_url,
  cat.slug                                AS categoria,
  cat.nome                                AS categoria_nome,
  -- Preço de venda e, quando há promoção ativa, o preço cheio ao lado.
  COALESCE(promo.preco, base.preco)       AS preco,
  CASE WHEN promo.preco IS NOT NULL THEN base.preco END AS preco_de,
  COALESCE(
    (SELECT array_agg(t.slug ORDER BY t.ordem, t.nome)
       FROM modelo_tag mt
       JOIN vitrine_tag t ON t.tag_id = mt.tag_id
      WHERE mt.modelo_id = m.modelo_id AND t.ativo AND t.deleted_at IS NULL
        AND t.tipo = 'OCASIAO'),
    ARRAY[]::TEXT[]
  )                                       AS ocasioes,
  COALESCE(
    (SELECT array_agg(t.slug ORDER BY t.ordem, t.nome)
       FROM modelo_tag mt
       JOIN vitrine_tag t ON t.tag_id = mt.tag_id
      WHERE mt.modelo_id = m.modelo_id AND t.ativo AND t.deleted_at IS NULL
        AND t.tipo = 'TEMA'),
    ARRAY[]::TEXT[]
  )                                       AS temas
FROM modelo m
JOIN vitrine_config cfg
  ON cfg.user_id = m.user_id AND cfg.publicado
LEFT JOIN vitrine_categoria cat
  ON cat.categoria_id = m.categoria_id AND cat.ativo AND cat.deleted_at IS NULL
-- O preço de varejo: faixa de uma unidade, sem promoção.
LEFT JOIN LATERAL (
  SELECT mp.preco FROM modelo_preco mp
   WHERE mp.modelo_id = m.modelo_id AND mp.ativo AND mp.deleted_at IS NULL
     AND mp.quantidade_minima <= 1 AND NOT mp.eh_promocao
   ORDER BY mp.quantidade_minima DESC LIMIT 1
) base ON TRUE
LEFT JOIN LATERAL (
  SELECT mp.preco FROM modelo_preco mp
   WHERE mp.modelo_id = m.modelo_id AND mp.ativo AND mp.deleted_at IS NULL
     AND mp.quantidade_minima <= 1 AND mp.eh_promocao
   ORDER BY mp.quantidade_minima DESC LIMIT 1
) promo ON TRUE
WHERE m.ativo
  AND m.deleted_at IS NULL
  AND m.vitrine_visivel
  AND m.slug IS NOT NULL;

COMMENT ON VIEW catalogo_publico IS
  'Única porta de entrada da Vitrine. Só produtos com vitrine_visivel, de '
  'lojas com publicado = TRUE, e só colunas de cliente. Sem preço, o produto '
  'entra com preco NULL e o site mostra "sob consulta" (040). Qualquer coluna '
  'nova aqui vai para a internet — pense duas vezes antes de adicionar.';

GRANT SELECT ON catalogo_publico TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
