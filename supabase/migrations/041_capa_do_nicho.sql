-- 041 — A foto de cada nicho em "O que você procura?", escolhida no sistema.
--
-- Hoje a Vitrine escolhe sozinha: o primeiro destaque com foto do nicho, ou o
-- primeiro produto com foto. O usuário quer escolher (2026-12-20), e o único
-- jeito era marcar um destaque — que também leva o produto para o topo da
-- página inicial. Agora cada categoria pode apontar o produto da sua foto, e
-- sem escolha continua o automático.
--
-- A escolha vai para uma VIEW NOVA (`capas_publicas`), e não para uma coluna
-- a mais na `categorias_publicas`: toda migration da 025 em diante precisa
-- rodar de novo (há teste), e a 025 recriaria a `categorias_publicas` sem a
-- coluna — o CREATE OR REPLACE VIEW não tira coluna. Mesmo motivo da
-- `fotos_publicas` (037).
--
-- A view só mostra a escolha que vale de verdade: produto que está no site
-- (na `catalogo_publico`) e ainda está NAQUELE nicho. Produto que mudou de
-- categoria ou saiu do site deixa o nicho no automático, sem ninguém mexer.
--
-- Não depende de nenhuma migration depois da 025. Roda de novo sem efeito.
-- Ordem: ANTES do código do sistema que grava a escolha. A Vitrine lê a view
-- sem exigir, então ela pode ir antes ou depois.

ALTER TABLE vitrine_categoria
  ADD COLUMN IF NOT EXISTS capa_modelo_id UUID REFERENCES modelo(modelo_id) ON DELETE SET NULL;

COMMENT ON COLUMN vitrine_categoria.capa_modelo_id IS
  'O produto cuja foto representa o nicho em "O que você procura?" no site. '
  'NULL: a Vitrine escolhe sozinha (destaque com foto, depois qualquer um com foto).';

CREATE OR REPLACE VIEW capas_publicas AS
SELECT
  cfg.loja_slug,
  c.slug AS categoria,
  m.slug AS produto
FROM vitrine_categoria c
JOIN vitrine_config cfg
  ON cfg.user_id = c.user_id AND cfg.publicado
JOIN modelo m
  ON m.modelo_id = c.capa_modelo_id
 AND m.user_id = c.user_id
 AND m.categoria_id = c.categoria_id
 AND m.deleted_at IS NULL
JOIN catalogo_publico p
  ON p.loja_slug = cfg.loja_slug AND p.slug = m.slug
WHERE c.ativo AND c.deleted_at IS NULL;

COMMENT ON VIEW capas_publicas IS
  'A foto escolhida para cada nicho do site. Só aparece quando o produto '
  'está no site e no nicho; sem linha, a Vitrine escolhe sozinha.';

GRANT SELECT ON capas_publicas TO anon, authenticated;

-- ─── De passagem: o texto da coluna de entrega ──────────────────────────────
-- A descrição que a 025 gravou usava uma palavra que o usuário tirou do
-- projeto inteiro (2026-12-20). O arquivo da 025 já traz o texto novo; esta
-- linha leva o mesmo texto para o banco que já tinha rodado a 025.
COMMENT ON COLUMN modelo.disponibilidade IS
  'Quando chega: PRONTA_ENTREGA (impresso e embalado), EM_PRODUCAO (na '
  'impressora agora) ou SOB_ENCOMENDA (feito depois do pedido). Não existe '
  '"esgotado": numa produção sob demanda o que acabou volta a ser feito, e o '
  'que muda é o prazo. A lista é a mesma de apps/vitrine/src/dados/loja.ts.';
