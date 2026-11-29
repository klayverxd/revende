-- =============================================================
-- 028_calculadora.sql — o que a calculadora precisa parar de chutar
-- =============================================================
-- Fecha as pendências de configuração da calculadora, todas registradas na
-- skill `regras-calculadora`:
--
--   · impressora e matéria-prima PADRÃO — hoje a tela usa "o primeiro da
--     lista", e qual é o primeiro depende da ordenação da consulta;
--   · as faixas da Shopee, que estavam fixas no código;
--   · o PISO de preço, que não existia: promoção e negociação furavam o custo
--     sem nenhum aviso;
--   · mão de obra, insumos não impressos e embalagem, que o custo unitário
--     ignorava;
--   · faixas de atacado por quantidade.
--
-- TUDO É ADITIVO. As duas colunas novas em tabelas existentes nascem com
-- DEFAULT, e o código anterior continua funcionando.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

-- ─── Padrão da calculadora ───────────────────────────────────────────────
-- A tela abre com estes. Antes era `lista[0]`, e bastava alguém renomear um
-- equipamento para a calculadora abrir com outro sem ninguém notar.

ALTER TABLE config_equipamento
  ADD COLUMN IF NOT EXISTS padrao BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE config_materia_prima
  ADD COLUMN IF NOT EXISTS padrao BOOLEAN NOT NULL DEFAULT FALSE;

-- Um padrão por workspace, no máximo. O índice parcial é o que impede dois
-- "padrão" ao mesmo tempo sem precisar de trigger.
CREATE UNIQUE INDEX IF NOT EXISTS idx_equipamento_padrao
  ON config_equipamento (user_id) WHERE padrao AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_materia_padrao
  ON config_materia_prima (user_id) WHERE padrao AND deleted_at IS NULL;

-- ─── O snapshot passa a guardar as parcelas novas ────────────────────────
-- `calculo_custo` reproduz um cálculo depois. Sem estas colunas, um cálculo
-- com acabamento gravaria um `custo_total` que as parcelas não somam — e a
-- tela de histórico mostraria uma composição que não fecha com o próprio
-- total.

ALTER TABLE calculo_custo
  ADD COLUMN IF NOT EXISTS custo_mao_de_obra NUMERIC(10,4) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS custo_insumos     NUMERIC(10,4) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS custo_embalagem   NUMERIC(10,4) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS custo_modelagem   NUMERIC(10,4) DEFAULT 0;

-- ─── Canais de venda ─────────────────────────────────────────────────────
-- A tabela da Shopee estava escrita no código (`FAIXAS_SHOPEE`). Comissão de
-- marketplace muda por anúncio da plataforma, não por deploy nosso.

CREATE TABLE IF NOT EXISTS config_canal (
  canal_id       UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome           TEXT             NOT NULL,
  slug           TEXT             NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  comissao_pct   NUMERIC(6,3)     NOT NULL DEFAULT 0 CHECK (comissao_pct >= 0 AND comissao_pct <= 95),
  taxa_fixa      NUMERIC(10,2)    NOT NULL DEFAULT 0 CHECK (taxa_fixa >= 0),
  -- Como o preço fecha neste canal: inteiro na feira, ,90 no site.
  arredondamento TEXT             NOT NULL DEFAULT 'nenhum'
                                  CHECK (arredondamento IN ('nenhum', 'redondo', 'quebrado')),
  ordem          DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo          BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id        UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_config_canal_slug
  ON config_canal (user_id, slug) WHERE deleted_at IS NULL;

-- Faixas por valor, que é como a Shopee cobra: a comissão muda conforme o
-- preço do anúncio. Canal sem faixa usa a comissão do próprio canal.
CREATE TABLE IF NOT EXISTS config_canal_faixa (
  faixa_id     UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  canal_id     UUID          NOT NULL REFERENCES config_canal(canal_id) ON DELETE CASCADE,
  -- NULL = "daqui para cima", a última faixa.
  ate_valor    NUMERIC(10,2) CHECK (ate_valor IS NULL OR ate_valor > 0),
  comissao_pct NUMERIC(6,3)  NOT NULL DEFAULT 0 CHECK (comissao_pct >= 0 AND comissao_pct <= 95),
  taxa_fixa    NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (taxa_fixa >= 0),
  user_id      UUID          REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_canal_faixa_canal ON config_canal_faixa(canal_id, ate_valor);

-- ─── Preço: markups e o piso ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS config_preco (
  config_id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  markup_varejo_pct  NUMERIC(6,2)  NOT NULL DEFAULT 300 CHECK (markup_varejo_pct >= 0),
  markup_atacado_pct NUMERIC(6,2)  NOT NULL DEFAULT 175 CHECK (markup_atacado_pct >= 0),
  -- O chão. Abaixo disto não se vende, nem em promoção.
  markup_minimo_pct  NUMERIC(6,2)  NOT NULL DEFAULT 80 CHECK (markup_minimo_pct >= 0),
  user_id            UUID          REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT markups_coerentes CHECK (markup_minimo_pct <= markup_atacado_pct)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_config_preco_user ON config_preco(user_id);

COMMENT ON COLUMN config_preco.markup_varejo_pct IS
  'Markup sobre o CUSTO, não margem sobre o preço: 300 quer dizer preço = '
  'custo × 4, que é 75% de margem. Confundir os dois é o erro clássico de '
  'precificação, e é por isso que a tela mostra os dois.';

CREATE TABLE IF NOT EXISTS config_faixa_atacado (
  faixa_id    UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  a_partir_de INTEGER       NOT NULL CHECK (a_partir_de > 0),
  markup_pct  NUMERIC(6,2)  NOT NULL CHECK (markup_pct >= 0),
  user_id     UUID          REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_faixa_atacado_qtd
  ON config_faixa_atacado (user_id, a_partir_de);

-- ─── Mão de obra ─────────────────────────────────────────────────────────
-- As etapas manuais: tirar suporte, lixar, pintar, montar, embalar. O custo
-- unitário as ignorava, e elas são a maior parte do tempo de uma peça.

CREATE TABLE IF NOT EXISTS config_mao_de_obra (
  tipo_id    UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome       TEXT             NOT NULL,
  valor_hora NUMERIC(10,2)    NOT NULL DEFAULT 0 CHECK (valor_hora >= 0),
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo      BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_mao_de_obra_nome
  ON config_mao_de_obra (user_id, nome) WHERE deleted_at IS NULL;

-- ─── Insumos não impressos ───────────────────────────────────────────────
-- Argola, corrente, ímã, switch, LED, velinha, tubete. É o que deve
-- SUBSTITUIR o "custo extra" genérico: aqui o valor é POR UNIDADE da peça, e
-- entra na margem como qualquer custo do produto.

CREATE TABLE IF NOT EXISTS config_insumo (
  insumo_id      UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome           TEXT          NOT NULL,
  custo_unitario NUMERIC(10,4) NOT NULL DEFAULT 0 CHECK (custo_unitario >= 0),
  unidade        TEXT          NOT NULL DEFAULT 'un',
  ativo          BOOLEAN       NOT NULL DEFAULT TRUE,
  user_id        UUID          REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_insumo_nome
  ON config_insumo (user_id, nome) WHERE deleted_at IS NULL;

-- ─── Embalagem ───────────────────────────────────────────────────────────
-- Por unidade, e varia com o canal: o que vai para o correio não é o que vai
-- para a prateleira da loja parceira.

CREATE TABLE IF NOT EXISTS config_embalagem (
  embalagem_id UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome         TEXT          NOT NULL,
  custo        NUMERIC(10,4) NOT NULL DEFAULT 0 CHECK (custo >= 0),
  canal_id     UUID          REFERENCES config_canal(canal_id) ON DELETE SET NULL,
  padrao       BOOLEAN       NOT NULL DEFAULT FALSE,
  ativo        BOOLEAN       NOT NULL DEFAULT TRUE,
  user_id      UUID          REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_embalagem_nome
  ON config_embalagem (user_id, nome) WHERE deleted_at IS NULL;

-- ─── RLS ─────────────────────────────────────────────────────────────────
-- ENABLE ROW LEVEL SECURITY em todas as tabelas novas.

ALTER TABLE config_canal          ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_canal_faixa    ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_preco          ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_faixa_atacado  ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_mao_de_obra    ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_insumo         ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_embalagem      ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'config_canal', 'config_canal_faixa', 'config_preco', 'config_faixa_atacado',
      'config_mao_de_obra', 'config_insumo', 'config_embalagem'
    ])
  LOOP
    EXECUTE format(
      'ALTER TABLE %I ALTER COLUMN user_id SET DEFAULT workspace_owner_id()', t
    );
    EXECUTE format('CREATE INDEX IF NOT EXISTS idx_%s_user_id ON %I(user_id)', t, t);
    EXECUTE format('DROP POLICY IF EXISTS "Users manage own data" ON %I', t);
    EXECUTE format(
      'CREATE POLICY "Users manage own data" ON %I
       FOR ALL TO authenticated
       USING  (user_id = workspace_owner_id())
       WITH CHECK (user_id = workspace_owner_id())', t
    );
    EXECUTE format(
      'CREATE OR REPLACE TRIGGER trg_%s_updated_at
         BEFORE UPDATE ON %I
         FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t
    );
  END LOOP;
END;
$$;

-- ─── Semente ─────────────────────────────────────────────────────────────
-- Os canais que o código já conhecia, com a tabela da Shopee que estava
-- escrita nele; os tipos de mão de obra do dia a dia; e o padrão de preço.

DO $$
DECLARE
  dono   UUID;
  shopee UUID;
BEGIN
  -- Quem já tem workspace: quem cadastrou equipamento, matéria-prima ou
  -- produto. Um workspace novo nasce com estes mesmos padrões pela tela.
  FOR dono IN
    SELECT user_id FROM config_equipamento   WHERE user_id IS NOT NULL
    UNION
    SELECT user_id FROM config_materia_prima WHERE user_id IS NOT NULL
    UNION
    SELECT user_id FROM modelo               WHERE user_id IS NOT NULL
  LOOP
    IF EXISTS (SELECT 1 FROM config_canal WHERE user_id = dono) THEN
      CONTINUE;
    END IF;

    INSERT INTO config_canal (nome, slug, comissao_pct, taxa_fixa, arredondamento, ordem, user_id)
    VALUES
      ('Venda direta',  'direto',     0,  0, 'redondo',  1, dono),
      ('Instagram',     'instagram',  0,  0, 'quebrado', 2, dono),
      ('Shopee',        'shopee',    20,  4, 'quebrado', 3, dono),
      ('Mercado Livre', 'mercado-livre', 14, 0, 'quebrado', 4, dono),
      ('Consignado',    'consignado', 30, 0, 'redondo',  5, dono),
      ('Feira',         'feira',       0, 0, 'redondo',  6, dono);

    SELECT canal_id INTO shopee FROM config_canal WHERE slug = 'shopee' AND user_id = dono;

    -- A tabela que estava em `FAIXAS_SHOPEE`, no código.
    INSERT INTO config_canal_faixa (canal_id, ate_valor, comissao_pct, taxa_fixa, user_id)
    VALUES
      (shopee,  8.00, 20, 0, dono),
      (shopee, NULL,  20, 4, dono);

    INSERT INTO config_mao_de_obra (nome, valor_hora, ordem, user_id) VALUES
      ('Remoção de suporte', 20, 1, dono),
      ('Acabamento (lixa, maçarico)', 20, 2, dono),
      ('Pintura', 25, 3, dono),
      ('Montagem e colagem', 20, 4, dono),
      ('Embalagem', 20, 5, dono),
      ('Modelagem', 50, 6, dono);

    INSERT INTO config_insumo (nome, custo_unitario, unidade, user_id) VALUES
      ('Argola', 0.15, 'un', dono),
      ('Corrente de chaveiro', 0.45, 'un', dono),
      ('Ímã', 0.30, 'un', dono),
      ('LED com bateria', 2.50, 'un', dono),
      ('Fita dupla-face', 0.10, 'un', dono);

    INSERT INTO config_preco (markup_varejo_pct, markup_atacado_pct, markup_minimo_pct, user_id)
    VALUES (300, 175, 80, dono);

    INSERT INTO config_faixa_atacado (a_partir_de, markup_pct, user_id) VALUES
      (10, 200, dono),
      (50, 175, dono),
      (100, 150, dono);

    -- O primeiro equipamento e a primeira matéria-prima viram o padrão, que
    -- é o que a tela já usava na prática — agora dito, e mudável.
    UPDATE config_equipamento SET padrao = TRUE
     WHERE equipamento_id = (
       SELECT equipamento_id FROM config_equipamento
        WHERE user_id = dono AND deleted_at IS NULL AND ativa
        ORDER BY created_at LIMIT 1
     );
    UPDATE config_materia_prima SET padrao = TRUE
     WHERE materia_prima_id = (
       SELECT materia_prima_id FROM config_materia_prima
        WHERE user_id = dono AND deleted_at IS NULL AND ativo
        ORDER BY created_at LIMIT 1
     );
  END LOOP;
END;
$$;

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
NOTIFY pgrst, 'reload schema';
