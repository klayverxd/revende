-- =============================================================
-- alinhar_filamentos.sql — põe uma 026 antiga em dia
-- =============================================================
-- Para quem aplicou a `026_filamentos.sql` ANTES de 2026-11-29 e viu a tela
-- continuar pedindo a migration mesmo com as tabelas e os 113 rolos no lugar.
--
-- O QUE ACONTECEU: a 026 ganhou depois as colunas de cor do tom e do grupo —
-- são elas que fazem um filamento dual color aparecer em degradê em vez de
-- virar a mesma bolinha rosa de todos os multicolores. O sistema lê essas
-- colunas; sem elas a leitura falha inteira, e o erro que chega é o mesmo de
-- "tabela não existe". Daí a tela acusar o motivo errado.
--
-- É SEGURO RODAR EM QUALQUER CASO. Tudo é `IF NOT EXISTS` ou idempotente: se
-- você já está em dia, não muda nada.
-- =============================================================

-- ─── As colunas que faltam ───────────────────────────────────────────────

ALTER TABLE filamento_grupo_cor
  ADD COLUMN IF NOT EXISTS cor_hex2 TEXT
    CHECK (cor_hex2 IS NULL OR cor_hex2 ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS cor_hex3 TEXT
    CHECK (cor_hex3 IS NULL OR cor_hex3 ~ '^#[0-9A-Fa-f]{6}$');

ALTER TABLE filamento_tom
  ADD COLUMN IF NOT EXISTS cor_hex  TEXT
    CHECK (cor_hex  IS NULL OR cor_hex  ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS cor_hex2 TEXT
    CHECK (cor_hex2 IS NULL OR cor_hex2 ~ '^#[0-9A-Fa-f]{6}$'),
  ADD COLUMN IF NOT EXISTS cor_hex3 TEXT
    CHECK (cor_hex3 IS NULL OR cor_hex3 ~ '^#[0-9A-Fa-f]{6}$');

-- O limite da tela "Comprar": quanto de UMA COR, somando os rolos dela, é
-- pouco. Entrou na 026 em 2026-12-02. Sem ele a aba Comprar não carrega.
ALTER TABLE filamento_config
  ADD COLUMN IF NOT EXISTS limite_compra INTEGER NOT NULL DEFAULT 1500;

-- ─── As cores dos filamentos que são mais de uma cor ─────────────────────
-- Vale para todos os workspaces que já tenham estes tons cadastrados.

UPDATE filamento_tom t SET cor_hex = v.c1, cor_hex2 = v.c2, cor_hex3 = v.c3
FROM (VALUES
  ('Azul e verde, troca de cor',  '#1E63C8', '#2E9E44', NULL),
  ('Azul e roxo, dual color',     '#1E63C8', '#7B4BC4', NULL),
  ('Verde e roxo, dual color',    '#2E9E44', '#7B4BC4', NULL),
  ('Arco-íris',                   '#D32F2F', '#F2C200', '#1E63C8'),
  ('Laranja, troca de cor',       '#F07820', '#D32F2F', NULL),
  ('Roxo galáxia',                '#7B4BC4', '#1A1A1A', NULL),
  ('Branco translúcido',          '#F2F2F0', '#D8E6EE', NULL)
) AS v(nome, c1, c2, c3)
WHERE t.nome = v.nome AND t.cor_hex IS DISTINCT FROM v.c1;

UPDATE filamento_grupo_cor
   SET cor_hex = '#1E63C8', cor_hex2 = '#C2185B', cor_hex3 = '#2E9E44'
 WHERE nome = 'Multicolor' AND cor_hex2 IS NULL;

-- ─── A coluna que SAIU ───────────────────────────────────────────────────
-- `filamento_rolo.ultimo_peso` guardava o peso que o estoque mostrava na hora
-- da baixa. Saiu porque rolo que acabou está com 0 g, e aquele número não era
-- sobra: era o erro da estimativa. O código não lê mais, então ela é
-- inofensiva — fica aqui comentada para quando você quiser limpar.
--
--   ALTER TABLE filamento_rolo DROP COLUMN IF EXISTS ultimo_peso;

-- ─── Avisa a camada de API ───────────────────────────────────────────────

NOTIFY pgrst, 'reload schema';
