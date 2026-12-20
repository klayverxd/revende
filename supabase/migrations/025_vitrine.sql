-- =============================================================
-- 025_vitrine.sql — a estrutura do site de vendas, montada no sistema
-- =============================================================
-- O usuário pediu "uma área para montar a estrutura do site: seções,
-- produtos, tags de categorização, o que é sob encomenda". Esta migration
-- cria o que falta para isso, e nada além.
--
-- A divisão vem dos requisitos (5.2) e é de propósito:
--
--   CATEGORIA  — *o que a peça é*. Uma por produto, vira menu e grade.
--   TAG        — *para que serve* (ocasião) e *de que fala* (tema). Várias
--                por produto, viram filtro. Separá-las em duas tabelas
--                travaria o dia em que aparecer um terceiro tipo; o `tipo`
--                resolve com um CHECK.
--   SEÇÃO      — um trecho da home: capa + lista de produtos escolhidos à
--                mão. A chamada da capa abre o catálogo já filtrado, então a
--                seção guarda também o filtro que ela representa.
--
-- E a `disponibilidade`, que é regra de negócio antes de ser design: numa
-- produção sob demanda nada "acaba" — o que não está pronto volta a ser feito.
-- Por isso três estados de prazo, e nenhum estado de "esgotado".
--
-- TUDO É ADITIVO. Nenhuma coluna ou tabela em uso é removida ou renomeada, e
-- o código anterior continua funcionando com esta migration aplicada.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase, antes de publicar o
-- código que depende dela. Ver `fluxo-git-deploy`.
-- =============================================================

-- ─── Categorias ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS vitrine_categoria (
  categoria_id UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome         TEXT             NOT NULL,
  -- Pedaço da URL (`/produtos?categoria=chaveiros`). Minúsculas, sem acento
  -- e sem espaço: o CHECK existe para a URL nunca depender de quem digitou.
  slug         TEXT             NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  resumo       TEXT,
  ordem        DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo        BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id      UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vitrine_categoria_slug
  ON vitrine_categoria (user_id, slug)
  WHERE deleted_at IS NULL;

-- ─── Tags de ocasião e de tema ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS vitrine_tag (
  tag_id     UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome       TEXT             NOT NULL,
  slug       TEXT             NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  tipo       TEXT             NOT NULL DEFAULT 'OCASIAO'
                              CHECK (tipo IN ('OCASIAO', 'TEMA')),
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo      BOOLEAN          NOT NULL DEFAULT TRUE,
  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- O slug é único por tipo: "religioso" pode ser ocasião e tema ao mesmo
-- tempo, e são coisas diferentes na hora de filtrar.
CREATE UNIQUE INDEX IF NOT EXISTS idx_vitrine_tag_slug
  ON vitrine_tag (user_id, tipo, slug)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS modelo_tag (
  modelo_id  UUID        NOT NULL REFERENCES modelo(modelo_id) ON DELETE CASCADE,
  tag_id     UUID        NOT NULL REFERENCES vitrine_tag(tag_id) ON DELETE CASCADE,
  user_id    UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (modelo_id, tag_id)
);

CREATE INDEX IF NOT EXISTS idx_modelo_tag_tag ON modelo_tag(tag_id);

-- ─── O que o produto precisa para aparecer no site ───────────────────────

ALTER TABLE modelo
  ADD COLUMN IF NOT EXISTS categoria_id    UUID REFERENCES vitrine_categoria(categoria_id) ON DELETE SET NULL,
  -- Começa FALSE: um produto só vai ao ar quando alguém disser que vai.
  -- O contrário mandaria o catálogo inteiro para a rua na primeira migration.
  ADD COLUMN IF NOT EXISTS vitrine_visivel BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS disponibilidade TEXT NOT NULL DEFAULT 'SOB_ENCOMENDA'
                           CHECK (disponibilidade IN ('PRONTA_ENTREGA', 'EM_PRODUCAO', 'SOB_ENCOMENDA')),
  ADD COLUMN IF NOT EXISTS slug            TEXT CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- A descrição interna fala de material, bico e tempo; a do site fala com
  -- quem compra. São textos diferentes e não devem disputar o mesmo campo.
  ADD COLUMN IF NOT EXISTS descricao_site  TEXT,
  ADD COLUMN IF NOT EXISTS prazo_producao  TEXT,
  ADD COLUMN IF NOT EXISTS medidas         TEXT,
  ADD COLUMN IF NOT EXISTS personalizavel  BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS destaque        BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS atacado         BOOLEAN NOT NULL DEFAULT FALSE,
  -- Qual desenho de linha representa a peça enquanto não há foto real.
  ADD COLUMN IF NOT EXISTS forma           TEXT;

COMMENT ON COLUMN modelo.disponibilidade IS
  'Quando chega: PRONTA_ENTREGA (impresso e embalado), EM_PRODUCAO (na '
  'impressora agora) ou SOB_ENCOMENDA (feito depois do pedido). Não existe '
  '"esgotado": numa produção sob demanda o que acabou volta a ser feito, e o '
  'que muda é o prazo. A lista é a mesma de apps/vitrine/src/dados/loja.ts.';

COMMENT ON COLUMN modelo.vitrine_visivel IS
  'Marcação "exibir na vitrine pública" dos requisitos 5.2. É o único '
  'portão entre o catálogo interno e o site: a view catalogo_publico só '
  'devolve linha com isto TRUE.';

CREATE UNIQUE INDEX IF NOT EXISTS idx_modelo_slug
  ON modelo (user_id, slug)
  WHERE deleted_at IS NULL AND slug IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_modelo_categoria ON modelo(categoria_id);
CREATE INDEX IF NOT EXISTS idx_modelo_vitrine
  ON modelo(vitrine_visivel)
  WHERE deleted_at IS NULL;

-- ─── Seções da home ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS vitrine_secao (
  secao_id   UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  titulo     TEXT             NOT NULL,
  subtitulo  TEXT,
  chamada    TEXT             NOT NULL DEFAULT 'Ver a coleção',
  -- A "pele" da época. Trocar de estação é trocar isto, nunca o template.
  tema       TEXT             NOT NULL DEFAULT 'neutro'
                              CHECK (tema IN ('neutro', 'natal', 'professores', 'religioso')),
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  ativo      BOOLEAN          NOT NULL DEFAULT TRUE,

  -- O filtro que a chamada da capa abre no catálogo. Fica na seção porque a
  -- capa e o filtro são a mesma ideia dita duas vezes: separá-los garante
  -- que um dia a capa "Natal" leve para uma lista sem Natal nenhum.
  filtro_categoria_id    UUID REFERENCES vitrine_categoria(categoria_id) ON DELETE SET NULL,
  filtro_tag_id          UUID REFERENCES vitrine_tag(tag_id) ON DELETE SET NULL,
  filtro_disponibilidade TEXT CHECK (filtro_disponibilidade IN ('PRONTA_ENTREGA', 'EM_PRODUCAO', 'SOB_ENCOMENDA')),
  filtro_personalizavel  BOOLEAN NOT NULL DEFAULT FALSE,

  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

-- Os produtos da seção são escolhidos à mão, não derivados do filtro: a
-- vitrine da loja é curadoria, e a ordem em que as peças aparecem na capa é
-- decisão de quem vende.
CREATE TABLE IF NOT EXISTS vitrine_secao_item (
  secao_id   UUID             NOT NULL REFERENCES vitrine_secao(secao_id) ON DELETE CASCADE,
  modelo_id  UUID             NOT NULL REFERENCES modelo(modelo_id) ON DELETE CASCADE,
  ordem      DOUBLE PRECISION NOT NULL DEFAULT 0,
  user_id    UUID             REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  PRIMARY KEY (secao_id, modelo_id)
);

CREATE INDEX IF NOT EXISTS idx_vitrine_secao_item_modelo ON vitrine_secao_item(modelo_id);

-- ─── Configuração da loja ────────────────────────────────────────────────
-- Uma linha por workspace. Existe por dois motivos: dá à Vitrine um jeito de
-- dizer *de qual loja* ela é (sem expor o `user_id` numa URL pública) e tira
-- o número do WhatsApp do código.

CREATE TABLE IF NOT EXISTS vitrine_config (
  config_id  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  loja_slug  TEXT        NOT NULL CHECK (loja_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  whatsapp   TEXT        CHECK (whatsapp IS NULL OR whatsapp ~ '^[0-9]{10,15}$'),
  instagram  TEXT,
  -- Desligar isto tira a loja do ar sem mexer em produto nenhum.
  publicado  BOOLEAN     NOT NULL DEFAULT FALSE,
  user_id    UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_vitrine_config_slug ON vitrine_config(loja_slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vitrine_config_user ON vitrine_config(user_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────
-- ENABLE ROW LEVEL SECURITY em todas as tabelas novas.

ALTER TABLE vitrine_categoria  ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitrine_tag        ENABLE ROW LEVEL SECURITY;
ALTER TABLE modelo_tag         ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitrine_secao      ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitrine_secao_item ENABLE ROW LEVEL SECURITY;
ALTER TABLE vitrine_config     ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'vitrine_categoria', 'vitrine_tag', 'modelo_tag',
      'vitrine_secao', 'vitrine_secao_item', 'vitrine_config'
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

  -- Ligações (modelo_tag, vitrine_secao_item) não têm updated_at: existem
  -- ou não existem.
  FOR t IN
    SELECT unnest(ARRAY[
      'vitrine_categoria', 'vitrine_tag', 'vitrine_secao', 'vitrine_config'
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

-- ─── As views públicas ───────────────────────────────────────────────────
-- A Vitrine lê SÓ daqui, com a chave anônima. São views normais (sem
-- `security_invoker`), e isso é deliberado: o visitante não tem workspace,
-- então a RLS das tabelas de baixo nunca o deixaria ler nada. O portão
-- passa a ser a própria definição da view, e por isso ela precisa ser lida
-- com atenção — é a única coisa entre o catálogo interno e a internet.
--
-- O que NUNCA entra aqui: custo_producao, estoque, margem, user_id, qualquer
-- coluna de `calculo_custo`, `pedido`, `acerto` ou `revendedor`.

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
  AND m.slug IS NOT NULL
  -- Sem preço não há o que mostrar, e mostrar "R$ 0,00" é pior do que não
  -- aparecer: o produto some do site até alguém cadastrar o preço.
  AND COALESCE(promo.preco, base.preco) IS NOT NULL;

COMMENT ON VIEW catalogo_publico IS
  'Única porta de entrada da Vitrine. Só produtos com vitrine_visivel, de '
  'lojas com publicado = TRUE, e só colunas de cliente. Qualquer coluna '
  'nova aqui vai para a internet — pense duas vezes antes de adicionar.';

CREATE OR REPLACE VIEW secoes_publicas AS
SELECT
  cfg.loja_slug,
  s.secao_id,
  s.titulo,
  s.subtitulo,
  s.chamada,
  s.tema,
  s.ordem,
  fc.slug AS filtro_categoria,
  ft.slug AS filtro_tag,
  ft.tipo AS filtro_tag_tipo,
  s.filtro_disponibilidade,
  s.filtro_personalizavel,
  COALESCE(
    (SELECT array_agg(m.slug ORDER BY si.ordem)
       FROM vitrine_secao_item si
       JOIN modelo m ON m.modelo_id = si.modelo_id
      WHERE si.secao_id = s.secao_id
        AND m.ativo AND m.deleted_at IS NULL AND m.vitrine_visivel
        AND m.slug IS NOT NULL),
    ARRAY[]::TEXT[]
  ) AS produtos
FROM vitrine_secao s
JOIN vitrine_config cfg
  ON cfg.user_id = s.user_id AND cfg.publicado
LEFT JOIN vitrine_categoria fc ON fc.categoria_id = s.filtro_categoria_id
LEFT JOIN vitrine_tag ft       ON ft.tag_id = s.filtro_tag_id
WHERE s.ativo AND s.deleted_at IS NULL;

CREATE OR REPLACE VIEW categorias_publicas AS
SELECT cfg.loja_slug, c.slug, c.nome, c.resumo, c.ordem
FROM vitrine_categoria c
JOIN vitrine_config cfg ON cfg.user_id = c.user_id AND cfg.publicado
WHERE c.ativo AND c.deleted_at IS NULL;

CREATE OR REPLACE VIEW tags_publicas AS
SELECT cfg.loja_slug, t.slug, t.nome, t.tipo, t.ordem
FROM vitrine_tag t
JOIN vitrine_config cfg ON cfg.user_id = t.user_id AND cfg.publicado
WHERE t.ativo AND t.deleted_at IS NULL;

-- Leitura anônima só das views. As tabelas continuam fechadas pela RLS.
GRANT SELECT ON catalogo_publico, secoes_publicas, categorias_publicas, tags_publicas
  TO anon, authenticated;

-- ─── Semente: as categorias e tags dos requisitos (5.2) ──────────────────
-- Só para quem já tem workspace e ainda não tem categoria nenhuma. Sem isto,
-- a primeira tela da área de vitrine abre vazia e exige onze cadastros à mão
-- antes de qualquer coisa aparecer.

DO $$
DECLARE
  dono UUID;
BEGIN
  FOR dono IN SELECT DISTINCT user_id FROM modelo WHERE user_id IS NOT NULL
  LOOP
    IF EXISTS (SELECT 1 FROM vitrine_categoria WHERE user_id = dono) THEN
      CONTINUE;
    END IF;

    INSERT INTO vitrine_categoria (nome, slug, resumo, ordem, user_id)
    VALUES
      ('Chaveiros',                 'chaveiros',     'Nome, time, bichinho — o presente que cabe no bolso.', 1, dono),
      ('Lembrancinhas',             'lembrancinhas', 'Para a turma inteira, com o nome de cada um.',         2, dono),
      ('Letreiros',                 'letreiros',     'De mesa, de parede e de fachada.',                     3, dono),
      ('Decoração',                 'decoracao',     'Para a estante, a mesa e a parede de casa.',           4, dono),
      ('Luminárias',                'luminarias',    'Luz quente dentro de uma peça impressa.',              5, dono),
      ('Brinquedos',                'brinquedos',    'Articulados, sensoriais e de encaixe.',                6, dono),
      ('Miniaturas e colecionáveis','miniaturas',    'Pintadas à mão, uma de cada vez.',                     7, dono),
      ('Action figures',            'action-figures','Articuladas, em escala.',                              8, dono),
      ('Religioso',                 'religioso',     'Batizado, primeira comunhão, crisma e devoção.',       9, dono),
      ('Utilidades e organização',  'utilidades',    'Resolve uma coisa chata da casa ou do trabalho.',     10, dono),
      ('Carimbos e cortadores',     'cozinha',       'Para confeitaria, artesanato e pequenos negócios.',   11, dono);

    INSERT INTO vitrine_tag (nome, slug, tipo, ordem, user_id)
    VALUES
      ('Natal',              'natal',       'OCASIAO',  1, dono),
      ('Páscoa',             'pascoa',      'OCASIAO',  2, dono),
      ('Dia das Mães',       'maes',        'OCASIAO',  3, dono),
      ('Dia dos Pais',       'pais',        'OCASIAO',  4, dono),
      ('Dia dos Professores','professores', 'OCASIAO',  5, dono),
      ('Dia das Crianças',   'criancas',    'OCASIAO',  6, dono),
      ('Batizado',           'batizado',    'OCASIAO',  7, dono),
      ('Primeira comunhão',  'comunhao',    'OCASIAO',  8, dono),
      ('Crisma',             'crisma',      'OCASIAO',  9, dono),
      ('Aniversário',        'aniversario', 'OCASIAO', 10, dono),
      ('Casamento',          'casamento',   'OCASIAO', 11, dono),
      ('Infantil',           'infantil',    'TEMA',     1, dono),
      ('Geek',               'geek',        'TEMA',     2, dono),
      ('Games',              'games',       'TEMA',     3, dono),
      ('Anime',              'anime',       'TEMA',     4, dono),
      ('Super-heróis',       'herois',      'TEMA',     5, dono),
      ('Times',              'times',       'TEMA',     6, dono),
      ('Fé',                 'fe',          'TEMA',     7, dono),
      ('Para negócios',      'negocios',    'TEMA',     8, dono);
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
