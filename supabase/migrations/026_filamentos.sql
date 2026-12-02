-- =============================================================
-- 026_filamentos.sql — controle de filamentos por rolo numerado
-- =============================================================
-- Substitui a planilha de 9 abas (`docs/referencias/filamentos-planilha-base.xlsx`).
-- A estrutura segue o documento de especificação do usuário e a skill
-- `regras-filamentos`.
--
-- A DECISÃO QUE MUDA TUDO: **um registro por rolo, do começo ao fim.**
--
-- Na planilha, um rolo era copiado de aba em aba — nascia em "Compras", era
-- transcrito em "Estoque completo" e depois recortado para "Acabados". Três
-- linhas para a mesma coisa física, e nenhuma delas sabia das outras: por isso
-- quatro registros antigos estão sem data, e por isso não dá para saber quanto
-- tempo um rolo durou.
--
-- Aqui o rolo é uma linha só, com `status` (ATIVO ou ACABADO) e as datas de
-- cada passo. O Nº fica com ele a vida inteira, e **nunca é reaproveitado**:
-- é o número escrito na etiqueta do carretel.
--
-- `filamento_pesagem` é novidade em relação à planilha: cada atualização de
-- peso vira uma linha. É o que permite ver o ritmo de consumo de cada cor, em
-- vez de só o peso de hoje — e é também a memória que deixa desfazer uma baixa
-- feita por engano, devolvendo o rolo com o peso que ele tinha.
--
-- O QUE NÃO EXISTE AQUI, e existia na planilha: "último peso registrado".
-- Rolo que acabou está com 0 g. O número que o estoque mostrava na hora da
-- baixa não é sobra — é o erro da estimativa — e guardá-lo com nome de sobra
-- faria a tela dizer que se joga filamento fora, o que não acontece.
--
-- TUDO É ADITIVO. Nenhuma tabela ou coluna existente é tocada.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase. Os **dados** da planilha
-- (109 rolos, 6 compras, 4 acabados) não estão aqui — ficam em
-- `supabase/consultas/importar_filamentos.sql`, que roda uma vez só.
-- =============================================================

-- ─── Listas de apoio ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS filamento_tipo (
  tipo_id    UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome       TEXT             NOT NULL,
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo      BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filamento_tipo_nome
  ON filamento_tipo (user_id, nome) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS filamento_grupo_cor (
  grupo_id   UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome       TEXT             NOT NULL,
  -- Amostra de cor da interface. Validada aqui para a tela não tratar lixo.
  cor_hex    TEXT             NOT NULL DEFAULT '#9AA0A6'
                              CHECK (cor_hex ~ '^#[0-9A-Fa-f]{6}$'),
  -- Segunda e terceira cor: com elas a amostra vira degradê. É o que faz
  -- "Multicolor" não ser mais uma bolinha rosa chapada.
  cor_hex2   TEXT             CHECK (cor_hex2 IS NULL OR cor_hex2 ~ '^#[0-9A-Fa-f]{6}$'),
  cor_hex3   TEXT             CHECK (cor_hex3 IS NULL OR cor_hex3 ~ '^#[0-9A-Fa-f]{6}$'),
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo      BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filamento_grupo_nome
  ON filamento_grupo_cor (user_id, nome) WHERE deleted_at IS NULL;

-- O tom é o que se lê no rolo ("Vermelho bordô", "Azul e roxo, dual color").
-- O grupo não é digitado: vem daqui, pelo tom escolhido.
CREATE TABLE IF NOT EXISTS filamento_tom (
  tom_id     UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  grupo_id   UUID             NOT NULL REFERENCES filamento_grupo_cor(grupo_id) ON DELETE CASCADE,
  nome       TEXT             NOT NULL,
  -- Cor própria do tom. Nula na maioria: aí vale a do grupo, e é por isso que
  -- não tem DEFAULT. Com `cor_hex2` (e `cor_hex3`) a amostra vira degradê —
  -- é o que um filamento dual color ou tricolor precisa para não ficar igual
  -- a todos os outros multicolores.
  cor_hex    TEXT             CHECK (cor_hex  IS NULL OR cor_hex  ~ '^#[0-9A-Fa-f]{6}$'),
  cor_hex2   TEXT             CHECK (cor_hex2 IS NULL OR cor_hex2 ~ '^#[0-9A-Fa-f]{6}$'),
  cor_hex3   TEXT             CHECK (cor_hex3 IS NULL OR cor_hex3 ~ '^#[0-9A-Fa-f]{6}$'),
  -- Dentro do grupo, do mais claro ao mais escuro.
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo      BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filamento_tom_nome
  ON filamento_tom (user_id, nome) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_filamento_tom_grupo ON filamento_tom(grupo_id);

CREATE TABLE IF NOT EXISTS filamento_marca (
  marca_id   UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome       TEXT        NOT NULL,
  -- Peso do carretel vazio, para pesar o rolo na balança e descontar.
  -- Opcional: só algumas marcas publicam, e dá para medir com um rolo que
  -- acabou.
  peso_carretel_g INTEGER CHECK (peso_carretel_g IS NULL OR peso_carretel_g BETWEEN 0 AND 2000),
  ativo      BOOLEAN     NOT NULL DEFAULT TRUE,
  user_id    UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filamento_marca_nome
  ON filamento_marca (user_id, nome) WHERE deleted_at IS NULL;

-- ─── Compras ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS filamento_compra (
  compra_id       UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  data_compra     DATE,
  tipo_id         UUID        NOT NULL REFERENCES filamento_tipo(tipo_id),
  tom_id          UUID        NOT NULL REFERENCES filamento_tom(tom_id),
  marca_id        UUID        NOT NULL REFERENCES filamento_marca(marca_id),
  rolos           INTEGER     NOT NULL DEFAULT 1 CHECK (rolos > 0 AND rolos <= 200),
  gramas_por_rolo INTEGER     NOT NULL DEFAULT 1000 CHECK (gramas_por_rolo > 0 AND gramas_por_rolo <= 20000),
  loja            TEXT,
  previsao        DATE,
  status          TEXT        NOT NULL DEFAULT 'COMPRADO'
                              CHECK (status IN ('COMPRADO', 'ENVIADO', 'RECEBIDO')),
  -- Valor pago com frete, para o custo por kg da calculadora. Opcional: boa
  -- parte das compras antigas não tem nota à mão.
  valor_pago      NUMERIC(10,2) CHECK (valor_pago IS NULL OR valor_pago >= 0),
  recebida_em     DATE,
  observacao      TEXT,
  user_id         UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por      UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_filamento_compra_status
  ON filamento_compra(status) WHERE deleted_at IS NULL;

COMMENT ON COLUMN filamento_compra.status IS
  'COMPRADO → ENVIADO → RECEBIDO. "A caminho" e "Atrasado" não são status: '
  'são situações calculadas a partir daqui e da previsão. Ver '
  'src/modules/filamento/estoque.ts.';

-- ─── O rolo, do começo ao fim ────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS filamento_rolo (
  rolo_id      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  -- O número da etiqueta no carretel. Sequencial, único e nunca reaproveitado
  -- depois que o rolo acaba — é por ele que se confere o rolo na mão.
  numero       INTEGER     NOT NULL CHECK (numero > 0),
  tipo_id      UUID        NOT NULL REFERENCES filamento_tipo(tipo_id),
  tom_id       UUID        NOT NULL REFERENCES filamento_tom(tom_id),
  marca_id     UUID        NOT NULL REFERENCES filamento_marca(marca_id),
  gramas       INTEGER     NOT NULL DEFAULT 1000 CHECK (gramas >= 0 AND gramas <= 20000),
  status       TEXT        NOT NULL DEFAULT 'ATIVO'
                           CHECK (status IN ('ATIVO', 'ACABADO')),
  -- Quando entrou na prateleira. A planilha não guardava, e sem isso não dá
  -- para saber quanto tempo um rolo dura.
  data_entrada DATE        NOT NULL DEFAULT CURRENT_DATE,
  data_fim     DATE,
  observacao   TEXT,
  compra_id    UUID        REFERENCES filamento_compra(compra_id) ON DELETE SET NULL,
  user_id      UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por   UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Acabado tem data; ativo não tem. O CHECK existe porque o "consumo por
  -- mês" depende disso, e foi exatamente onde a planilha escorregou.
  CONSTRAINT rolo_acabado_tem_data
    CHECK ((status = 'ACABADO') = (data_fim IS NOT NULL))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filamento_rolo_numero
  ON filamento_rolo (user_id, numero) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_filamento_rolo_status
  ON filamento_rolo (status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_filamento_rolo_tom ON filamento_rolo(tom_id);
CREATE INDEX IF NOT EXISTS idx_filamento_rolo_marca ON filamento_rolo(marca_id);

-- ─── Histórico de pesagens ───────────────────────────────────────────────
-- Cada ajuste de peso vira uma linha. É o que mostra o ritmo de consumo —
-- a planilha só guardava o peso de hoje, e o de ontem se perdia.

CREATE TABLE IF NOT EXISTS filamento_pesagem (
  pesagem_id UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  rolo_id    UUID        NOT NULL REFERENCES filamento_rolo(rolo_id) ON DELETE CASCADE,
  gramas     INTEGER     NOT NULL CHECK (gramas >= 0),
  origem     TEXT        NOT NULL DEFAULT 'MANUAL'
                         CHECK (origem IN ('MANUAL', 'BAIXA_RAPIDA', 'PRODUCAO', 'IMPORTACAO')),
  user_id    UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_filamento_pesagem_rolo
  ON filamento_pesagem(rolo_id, created_at DESC);

-- ─── Configuração ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS filamento_config (
  config_id        UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  limite_acabando  INTEGER     NOT NULL DEFAULT 200 CHECK (limite_acabando > 0),
  limite_medio     INTEGER     NOT NULL DEFAULT 500 CHECK (limite_medio > 0),
  -- O corte da COR, não o do rolo. Os dois de cima pintam um carretel; este
  -- soma todos os carretéis daquela cor e diz se vale comprar.
  --
  -- São perguntas diferentes e uma não cobre a outra: três rolos de 400 g de
  -- PLA vermelho não acendem nada (400 > limite_acabando) e mesmo assim o
  -- vermelho está acabando; um rolo de 150 g ao lado de outro cheio acende
  -- vermelho e não precisa de compra nenhuma.
  limite_compra    INTEGER     NOT NULL DEFAULT 1500 CHECK (limite_compra > 0),
  user_id          UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- "Acabando" precisa ser mais apertado que "médio", senão a faixa amarela
  -- não existe e todo rolo pula de vermelho para verde.
  CONSTRAINT limites_coerentes CHECK (limite_acabando < limite_medio)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_filamento_config_user
  ON filamento_config(user_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────
-- ENABLE ROW LEVEL SECURITY em todas as tabelas novas.

ALTER TABLE filamento_tipo      ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_grupo_cor ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_tom       ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_marca     ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_compra    ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_rolo      ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_pesagem   ENABLE ROW LEVEL SECURITY;
ALTER TABLE filamento_config    ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'filamento_tipo', 'filamento_grupo_cor', 'filamento_tom', 'filamento_marca',
      'filamento_compra', 'filamento_rolo', 'filamento_pesagem', 'filamento_config'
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
  END LOOP;

  FOR t IN
    SELECT unnest(ARRAY['filamento_compra', 'filamento_rolo', 'filamento_pesagem'])
  LOOP
    EXECUTE format('ALTER TABLE %I ALTER COLUMN criado_por SET DEFAULT auth.uid()', t);
  END LOOP;

  -- `filamento_pesagem` não tem updated_at: uma pesagem é um fato datado,
  -- não um registro que se corrige.
  FOR t IN
    SELECT unnest(ARRAY[
      'filamento_tipo', 'filamento_grupo_cor', 'filamento_tom', 'filamento_marca',
      'filamento_compra', 'filamento_rolo', 'filamento_config'
    ])
  LOOP
    EXECUTE format(
      'CREATE OR REPLACE TRIGGER trg_%s_updated_at
         BEFORE UPDATE ON %I
         FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t, t
    );
  END LOOP;
END;
$$;

-- ─── Semente: as listas da planilha ──────────────────────────────────────
-- Os 3 tipos, os 21 grupos na ordem do usuário, os tons que a planilha usa e
-- as 15 marcas. Só para quem ainda não tem nada: rodar de novo não duplica.
--
-- Os **dados** (rolos, compras, acabados) não entram aqui — ver
-- `supabase/consultas/importar_filamentos.sql`.

DO $$
DECLARE
  dono    UUID;
  g       RECORD;
  grupo   UUID;
BEGIN
  FOR dono IN SELECT DISTINCT user_id FROM modelo WHERE user_id IS NOT NULL
  LOOP
    IF EXISTS (SELECT 1 FROM filamento_grupo_cor WHERE user_id = dono) THEN
      CONTINUE;
    END IF;

    INSERT INTO filamento_tipo (nome, ordem, user_id) VALUES
      ('PLA', 1, dono), ('Silk', 2, dono), ('PETG', 3, dono);

    INSERT INTO filamento_marca (nome, user_id) VALUES
      ('3D Brothers', dono), ('BambuLab', dono), ('Cliever', dono),
      ('Creality', dono), ('Elegoo', dono), ('eSUN', dono), ('F3D', dono),
      ('GTMax 3D', dono), ('Masterprint', dono), ('Multfila', dono),
      ('Onyon 3D', dono), ('PrintPulse', dono), ('Sol 3D', dono),
      ('Sunlu', dono), ('Volt', dono);

    -- Grupo e seus tons, na ordem em que o usuário os lista. A ordem importa:
    -- é a ordem da prateleira na tela.
    FOR g IN
      SELECT * FROM (VALUES
        ( 1, 'Amarelo',       '#F2C200', ARRAY['Amarelo']),
        ( 2, 'Dourado',       '#C9A227', ARRAY['Dourado']),
        ( 3, 'Bronze',        '#A9742F', ARRAY['Bronze']),
        ( 4, 'Laranja',       '#F07820', ARRAY['Laranja', 'Laranja, troca de cor']),
        ( 5, 'Vermelho',      '#D32F2F', ARRAY['Vermelho', 'Vermelho bordô']),
        ( 6, 'Rosa',          '#E8558F', ARRAY['Rosa']),
        ( 7, 'Roxo',          '#7B4BC4', ARRAY['Lilás', 'Roxo', 'Roxo galáxia']),
        ( 8, 'Azul',          '#1E63C8', ARRAY['Azul claro', 'Azul', 'Azul royal', 'Azul escuro']),
        ( 9, 'Verde',         '#2E9E44', ARRAY['Verde neon', 'Verde menta', 'Verde', 'Verde oliva']),
        (10, 'Multicolor',    '#C2185B', ARRAY['Azul e verde, troca de cor', 'Azul e roxo, dual color', 'Verde e roxo, dual color', 'Arco-íris']),
        (11, 'Pele',          '#E8B48E', ARRAY['Pele']),
        (12, 'Bege',          '#D9C29A', ARRAY['Bege', 'Bege caucasiano']),
        (13, 'Marrom',        '#7A4B2A', ARRAY['Marrom', 'Chocolate', 'Marrom escuro']),
        (14, 'Madeira',       '#B0824A', ARRAY['Madeira']),
        (15, 'Branco',        '#F2F2F0', ARRAY['Branco', 'Branco pérola']),
        (16, 'Transparente',  '#D8E6EE', ARRAY['Transparente', 'Branco translúcido']),
        (17, 'Prata',         '#BFC4C9', ARRAY['Prata']),
        (18, 'Cinza',         '#8A9098', ARRAY['Cinza']),
        (19, 'Granito',       '#6E6A66', ARRAY['Granito']),
        (20, 'Preto',         '#1A1A1A', ARRAY['Preto', 'Preto HS matte']),
        (21, 'Não informado', '#9AA0A6', ARRAY['Não informado'])
      ) AS v(ordem, nome, cor, tons)
    LOOP
      INSERT INTO filamento_grupo_cor (nome, cor_hex, ordem, user_id)
      VALUES (g.nome, g.cor, g.ordem, dono)
      RETURNING grupo_id INTO grupo;

      INSERT INTO filamento_tom (grupo_id, nome, ordem, user_id)
      SELECT grupo, t.nome, t.i, dono
      FROM unnest(g.tons) WITH ORDINALITY AS t(nome, i);
    END LOOP;

    -- Os tons que são, de fato, mais de uma cor. Sem isto a bolinha deles
    -- viria do grupo, e os quatro multicolores ficariam idênticos.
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
    WHERE t.nome = v.nome AND t.user_id = dono;

    -- O próprio grupo Multicolor deixa de ser uma cor chapada.
    UPDATE filamento_grupo_cor
       SET cor_hex = '#1E63C8', cor_hex2 = '#C2185B', cor_hex3 = '#2E9E44'
     WHERE nome = 'Multicolor' AND user_id = dono;

    INSERT INTO filamento_config (limite_acabando, limite_medio, user_id)
    VALUES (200, 500, dono);
  END LOOP;
END;
$$;

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
-- O Supabase fala com o banco pelo PostgREST, que guarda em memória a lista
-- de tabelas e colunas. Ela costuma se atualizar sozinha depois de um DDL —
-- e quando não se atualiza, a tabela existe no banco e a aplicação jura que
-- não, com o erro `PGRST205`. Uma linha barata que tira essa dúvida do
-- caminho de quem aplica a migration à mão.
NOTIFY pgrst, 'reload schema';
