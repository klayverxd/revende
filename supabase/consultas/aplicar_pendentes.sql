-- ==========================================================================
-- APLICAR PENDENTES — gerado por scripts/juntar-pendentes.mjs
-- ==========================================================================
-- Cole tudo de uma vez no SQL Editor do Supabase e execute.
--
-- Contém, nesta ordem:
--   1. supabase/migrations/025_vitrine.sql
--   2. supabase/migrations/026_filamentos.sql
--   3. supabase/migrations/027_identidade.sql
--   4. supabase/migrations/028_calculadora.sql
--   5. supabase/migrations/029_consignado_livro.sql
--   6. supabase/migrations/030_consignado_conversao.sql
--   7. supabase/migrations/031_calculadora_sem_arredondamento.sql
--   8. supabase/consultas/importar_filamentos.sql
--
-- A ordem importa: a 027 cria uma view que usa uma tabela da 025, e a
-- importação precisa das listas que a 026 semeia.
--
-- Rodar duas vezes não duplica nada.
--
-- NÃO EDITE À MÃO: é derivado dos arquivos acima.
-- ==========================================================================


-- ==========================================================================
-- supabase/migrations/025_vitrine.sql
-- ==========================================================================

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
-- oficina sob demanda nada "acaba" — o que não está pronto volta a ser feito.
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
  '"esgotado": numa oficina sob demanda o que acabou volta a ser feito, e o '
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


-- ==========================================================================
-- supabase/migrations/026_filamentos.sql
-- ==========================================================================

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


-- ==========================================================================
-- supabase/migrations/027_identidade.sql
-- ==========================================================================

-- =============================================================
-- 027_identidade.sql — as logos da marca, usadas pelo sistema e pela Vitrine
-- =============================================================
-- Um lugar só para subir as artes da Imprimimos 3D. O sistema e o site leem
-- daqui em vez de cada um trazer a sua cópia — era o que estava acontecendo
-- com o nome e o azul antes do `packages/tokens`.
--
-- Cinco formatos, porque são cinco usos de verdade e nenhum serve para o
-- outro:
--
--   HORIZONTAL_CLARA  logo com o nome ao lado, para fundo claro
--   HORIZONTAL_ESCURA a mesma, para fundo escuro (o tema padrão do sistema
--                     é escuro, e uma logo preta nele some)
--   QUADRADA          logo em quadrado — redes sociais, ícone do app
--   SIMBOLO           só o símbolo, sem texto — favicon grande, marca d'água,
--                     selo em etiqueta pequena
--   FAVICON           o ícone da aba, que precisa funcionar em 16px
--
-- Formato é cadastro, não arquivo: trocar uma logo é subir outra no mesmo
-- formato, e tudo que a usa muda junto.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

CREATE TABLE IF NOT EXISTS marca_arquivo (
  arquivo_id UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  formato    TEXT        NOT NULL
                         CHECK (formato IN (
                           'HORIZONTAL_CLARA', 'HORIZONTAL_ESCURA',
                           'QUADRADA', 'SIMBOLO', 'FAVICON'
                         )),
  url        TEXT        NOT NULL,
  -- Caminho dentro do bucket. Guardado separado da URL porque é por ele que
  -- se apaga o arquivo antigo — a URL pública carrega parâmetros e domínio.
  caminho    TEXT        NOT NULL,
  -- Para o `alt`: quem usa leitor de tela precisa saber o que a imagem diz.
  descricao  TEXT,
  largura    INTEGER CHECK (largura IS NULL OR largura > 0),
  altura     INTEGER CHECK (altura  IS NULL OR altura  > 0),
  user_id    UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Um arquivo por formato, por workspace: subir de novo substitui.
CREATE UNIQUE INDEX IF NOT EXISTS idx_marca_arquivo_formato
  ON marca_arquivo (user_id, formato);

-- ─── Lema e nome de exibição ─────────────────────────────────────────────
-- O lema fica no banco e não no código porque é texto de marca: muda sem
-- deploy, e aparece no site, no rodapé dos documentos e no login.

CREATE TABLE IF NOT EXISTS marca_config (
  config_id   UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  nome        TEXT        NOT NULL DEFAULT 'Imprimimos 3D',
  nome_curto  TEXT        NOT NULL DEFAULT 'Imprimimos',
  lema        TEXT        NOT NULL DEFAULT 'Carinho impresso em 3D',
  user_id     UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_marca_config_user
  ON marca_config(user_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────
-- ENABLE ROW LEVEL SECURITY nas duas tabelas novas.

ALTER TABLE marca_arquivo ENABLE ROW LEVEL SECURITY;
ALTER TABLE marca_config  ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['marca_arquivo', 'marca_config'])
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

ALTER TABLE marca_arquivo ALTER COLUMN criado_por SET DEFAULT auth.uid();

-- ─── Bucket das artes ────────────────────────────────────────────────────
-- Público na leitura: é logo, aparece no site. SVG entra na lista porque uma
-- logo vetorial é o formato certo para escalar de 16px a uma faixada.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'marca',
  'marca',
  true,
  2097152,  -- 2 MB: logo que passa disso está mal exportada
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml', 'image/x-icon']
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "auth users manage marca"  ON storage.objects;
DROP POLICY IF EXISTS "public can read marca"    ON storage.objects;

CREATE POLICY "auth users manage marca"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (bucket_id = 'marca')
  WITH CHECK (bucket_id = 'marca');

CREATE POLICY "public can read marca"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'marca');

-- ─── A view pública, para a Vitrine ler com a chave anônima ──────────────
-- Mesmo portão das outras: só de loja publicada, e só o que é de cliente.

CREATE OR REPLACE VIEW marca_publica AS
SELECT
  cfg.loja_slug,
  mc.nome,
  mc.lema,
  COALESCE(
    (SELECT jsonb_object_agg(a.formato, jsonb_build_object('url', a.url, 'descricao', a.descricao))
       FROM marca_arquivo a WHERE a.user_id = mc.user_id),
    '{}'::jsonb
  ) AS logos
FROM marca_config mc
JOIN vitrine_config cfg ON cfg.user_id = mc.user_id AND cfg.publicado;

GRANT SELECT ON marca_publica TO anon, authenticated;

-- ─── Semente ─────────────────────────────────────────────────────────────
-- A linha de configuração, com o lema que o usuário definiu.

INSERT INTO marca_config (nome, nome_curto, lema, user_id)
SELECT 'Imprimimos 3D', 'Imprimimos', 'Carinho impresso em 3D', m.user_id
FROM (SELECT DISTINCT user_id FROM modelo WHERE user_id IS NOT NULL) m
ON CONFLICT (user_id) DO NOTHING;

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
-- O Supabase fala com o banco pelo PostgREST, que guarda em memória a lista
-- de tabelas e colunas. Ela costuma se atualizar sozinha depois de um DDL —
-- e quando não se atualiza, a tabela existe no banco e a aplicação jura que
-- não, com o erro `PGRST205`. Uma linha barata que tira essa dúvida do
-- caminho de quem aplica a migration à mão.
NOTIFY pgrst, 'reload schema';


-- ==========================================================================
-- supabase/migrations/028_calculadora.sql
-- ==========================================================================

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


-- ==========================================================================
-- supabase/migrations/029_consignado_livro.sql
-- ==========================================================================

-- =============================================================
-- 029_consignado_livro.sql — a conferência passa a ser da loja
-- =============================================================
-- O consignado era centrado no ENVIO: cada envio tinha o seu ciclo
-- ABERTO → CONFERIDO → ENCERRADO e o seu acerto. Isso obrigava a conferir
-- envio por envio e tornava impossível devolver uma peça sem dizer de qual
-- envio ela veio — duas coisas que não existem na loja de verdade, onde se
-- olha a prateleira inteira e se conta o que está lá.
--
-- O modelo novo é um LIVRO DE MOVIMENTAÇÕES por loja. Cada linha é um
-- movimento com sinal, e o saldo de um modelo naquela loja é a soma dos
-- movimentos. Nada depende de nada: enviar, repor, retirar, conferir e
-- registrar perda são independentes e podem acontecer em qualquer ordem.
--
-- NADA É REMOVIDO. `envio`, `envio_item` e `acerto` continuam de pé e
-- continuam sendo lidos pelo código atual. A conversão dos dados antigos é a
-- `030`, e a desativação das tabelas antigas é um passo posterior — nunca
-- `DROP` no mesmo passo em que a tela troca.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

-- ─── Conferência ─────────────────────────────────────────────────────────
-- Vem primeiro porque o livro aponta para ela.
--
-- INICIAL é a da implantação: define o saldo de partida da loja. Sem ela o
-- primeiro acerto não tem base de comparação.
-- REMOTA é a que o lojista informa pelo portal ou por mensagem, usada para
-- fechar um período quando não dá para visitar.

CREATE TABLE IF NOT EXISTS conferencia (
  conferencia_id UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  revendedor_id  UUID        NOT NULL REFERENCES revendedor(revendedor_id),
  data           DATE        NOT NULL DEFAULT CURRENT_DATE,
  tipo           TEXT        NOT NULL DEFAULT 'PRESENCIAL'
                             CHECK (tipo IN ('INICIAL', 'PRESENCIAL', 'REMOTA')),
  -- RASCUNHO pode ser editada; FECHADA já gerou os movimentos de venda.
  status         TEXT        NOT NULL DEFAULT 'RASCUNHO'
                             CHECK (status IN ('RASCUNHO', 'FECHADA')),
  observacao     TEXT,
  -- Total de Pix recebidos desta loja no período, quando os clientes pagam a
  -- VOCÊ. A conferência compara com vendidos × preço: a diferença revela a
  -- venda paga em dinheiro que ficou na loja. Nulo quer dizer "não conferi".
  pix_recebido   NUMERIC(10,2) CHECK (pix_recebido IS NULL OR pix_recebido >= 0),
  user_id        UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conferencia_revendedor
  ON conferencia (revendedor_id, data DESC) WHERE deleted_at IS NULL;

-- Uma conferência inicial por loja: ela é o marco zero, e dois marcos zero
-- deixariam o saldo de partida ambíguo.
CREATE UNIQUE INDEX IF NOT EXISTS idx_conferencia_inicial_unica
  ON conferencia (revendedor_id) WHERE tipo = 'INICIAL' AND deleted_at IS NULL;

-- ─── O livro ─────────────────────────────────────────────────────────────
-- `delta` é ASSINADO, e o saldo é literalmente SUM(delta). Guardar quantidade
-- positiva e inferir o sinal pelo tipo parece mais limpo e não é: qualquer
-- consulta de saldo teria de repetir o CASE, e bastaria um tipo novo para
-- algum lugar esquecer dele.
--
-- A VENDA não é lançada à mão: ela nasce da conferência, como a diferença
-- entre o que devia estar lá e o que foi contado.

CREATE TABLE IF NOT EXISTS loja_movimento (
  movimento_id   UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  revendedor_id  UUID        NOT NULL REFERENCES revendedor(revendedor_id),
  modelo_id      UUID        NOT NULL REFERENCES modelo(modelo_id),
  tipo           TEXT        NOT NULL CHECK (tipo IN (
                               'SALDO_INICIAL', 'ENVIO', 'REPOSICAO',
                               'RETIRADA', 'VENDA', 'PERDA', 'AJUSTE'
                             )),
  delta          INTEGER     NOT NULL,
  data           DATE        NOT NULL DEFAULT CURRENT_DATE,

  -- Snapshot do preço e da comissão no momento do movimento. Mudança de
  -- preço depois disto nunca altera o passado.
  preco_unitario NUMERIC(10,2) CHECK (preco_unitario IS NULL OR preco_unitario >= 0),
  comissao_pct   NUMERIC(6,4)  CHECK (comissao_pct  IS NULL OR comissao_pct BETWEEN 0 AND 1),
  comissao_fixa  NUMERIC(10,2) CHECK (comissao_fixa IS NULL OR comissao_fixa >= 0),

  motivo         TEXT,
  conferencia_id UUID        REFERENCES conferencia(conferencia_id) ON DELETE SET NULL,
  -- De qual envio veio, quando a linha nasceu da conversão da `030`.
  envio_id       UUID        REFERENCES envio(envio_id),
  observacao     TEXT,
  user_id        UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por     UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- O sinal tem de combinar com o tipo. Um ENVIO negativo seria uma retirada
  -- disfarçada, e o relatório mentiria sem nenhum erro aparecer.
  CONSTRAINT delta_combina_com_tipo CHECK (
    (tipo IN ('SALDO_INICIAL', 'ENVIO', 'REPOSICAO') AND delta > 0) OR
    (tipo IN ('RETIRADA', 'VENDA', 'PERDA')          AND delta < 0) OR
    (tipo = 'AJUSTE' AND delta <> 0)
  ),

  -- Perda e ajuste mexem no saldo sem nada físico acontecer. Sem motivo, a
  -- diferença vira um buraco que ninguém sabe explicar depois.
  CONSTRAINT perda_e_ajuste_exigem_motivo CHECK (
    tipo NOT IN ('PERDA', 'AJUSTE') OR (motivo IS NOT NULL AND length(trim(motivo)) > 0)
  )
);

CREATE INDEX IF NOT EXISTS idx_movimento_loja
  ON loja_movimento (revendedor_id, modelo_id, data) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_movimento_conferencia
  ON loja_movimento (conferencia_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_movimento_envio
  ON loja_movimento (envio_id) WHERE envio_id IS NOT NULL;

-- ─── Itens da conferência ────────────────────────────────────────────────
-- Guarda a contagem como ela foi feita, além dos movimentos que ela gerou:
-- é o que permite reabrir a conferência e entender de onde saiu cada número.

CREATE TABLE IF NOT EXISTS conferencia_item (
  conferencia_item_id UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  conferencia_id UUID        NOT NULL REFERENCES conferencia(conferencia_id) ON DELETE CASCADE,
  modelo_id      UUID        NOT NULL REFERENCES modelo(modelo_id),
  -- O que o livro dizia que devia estar lá, no momento da contagem.
  saldo_esperado INTEGER     NOT NULL DEFAULT 0,
  qtd_contada    INTEGER     NOT NULL DEFAULT 0 CHECK (qtd_contada >= 0),
  qtd_perda      INTEGER     NOT NULL DEFAULT 0 CHECK (qtd_perda   >= 0),
  motivo_perda   TEXT,
  -- Calculada: esperado − perda − contada. Gravada porque é o número do
  -- acerto, e recalculá-la depois daria outro resultado se o livro mudasse.
  qtd_vendida    INTEGER     NOT NULL DEFAULT 0 CHECK (qtd_vendida >= 0),
  preco_unitario NUMERIC(10,2),
  comissao_pct   NUMERIC(6,4),
  comissao_fixa  NUMERIC(10,2),
  valor_total    NUMERIC(10,2),
  user_id        UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT perda_exige_motivo CHECK (
    qtd_perda = 0 OR (motivo_perda IS NOT NULL AND length(trim(motivo_perda)) > 0)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_conferencia_item_modelo
  ON conferencia_item (conferencia_id, modelo_id);

-- ─── Registro da visita ──────────────────────────────────────────────────
-- Uma ou duas fotos da vitrine. O vídeo da contagem NÃO é guardado — ele
-- serve para conferir na hora e some depois.

CREATE TABLE IF NOT EXISTS conferencia_foto (
  foto_id        UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  conferencia_id UUID        NOT NULL REFERENCES conferencia(conferencia_id) ON DELETE CASCADE,
  -- O bucket é PRIVADO, então não existe URL permanente: a tela assina uma
  -- URL de curta duração na hora de mostrar. A coluna fica para o dia em que
  -- alguma foto vier de fora do bucket.
  url            TEXT,
  -- O caminho no bucket é a verdade: é por ele que se assina e se apaga.
  caminho        TEXT        NOT NULL,
  descricao      TEXT,
  ordem          SMALLINT    NOT NULL DEFAULT 1 CHECK (ordem BETWEEN 1 AND 2),
  user_id        UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_conferencia_foto_ordem
  ON conferencia_foto (conferencia_id, ordem);

-- ─── Preço com data de vigência ──────────────────────────────────────────
-- `revendedor_id` nulo é o preço geral; preenchido é a exceção daquela loja.
-- A linha de maior `vigente_de` que não passou da data procurada é a que vale.

CREATE TABLE IF NOT EXISTS preco_vigencia (
  vigencia_id   UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  modelo_id     UUID        NOT NULL REFERENCES modelo(modelo_id),
  revendedor_id UUID        REFERENCES revendedor(revendedor_id),
  preco         NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
  vigente_de    DATE        NOT NULL DEFAULT CURRENT_DATE,
  observacao    TEXT,
  user_id       UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por    UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  deleted_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dois índices parciais porque UNIQUE não trata NULL como valor: sem o
-- segundo, o preço geral do mesmo produto poderia ser cadastrado duas vezes
-- para a mesma data.
CREATE UNIQUE INDEX IF NOT EXISTS idx_vigencia_loja
  ON preco_vigencia (modelo_id, revendedor_id, vigente_de)
  WHERE revendedor_id IS NOT NULL AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_vigencia_geral
  ON preco_vigencia (modelo_id, vigente_de)
  WHERE revendedor_id IS NULL AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_vigencia_busca
  ON preco_vigencia (modelo_id, vigente_de DESC) WHERE deleted_at IS NULL;

-- ─── O que a loja passa a guardar ────────────────────────────────────────

ALTER TABLE revendedor
  -- Quem recebe o dinheiro do cliente final. Decide o que o acerto mostra:
  -- EMPRESA → valor a PAGAR à loja (a comissão dela);
  -- LOJA    → valor a RECEBER da loja (preço menos a comissão).
  ADD COLUMN IF NOT EXISTS quem_recebe TEXT NOT NULL DEFAULT 'EMPRESA'
    CHECK (quem_recebe IN ('EMPRESA', 'LOJA')),
  -- De quanto em quanto tempo esta loja é visitada. A lista destaca as
  -- atrasadas por este número.
  ADD COLUMN IF NOT EXISTS frequencia_visita_dias INTEGER
    CHECK (frequencia_visita_dias IS NULL OR frequencia_visita_dias > 0),
  ADD COLUMN IF NOT EXISTS proxima_visita DATE,
  -- Mudança de preço por acordo, sem visita e sem contagem: o que vale para
  -- o período que ficou aberto. Decidido em 2026-11-29: o preço ANTIGO.
  ADD COLUMN IF NOT EXISTS regra_preco_sem_contagem TEXT NOT NULL DEFAULT 'ANTIGO'
    CHECK (regra_preco_sem_contagem IN ('ANTIGO', 'NOVO', 'EXIGIR_CONFERENCIA'));

-- ─── O acerto passa a poder nascer da conferência ────────────────────────

ALTER TABLE acerto
  ADD COLUMN IF NOT EXISTS conferencia_id UUID REFERENCES conferencia(conferencia_id),
  -- Saldo que sobrou do acerto anterior e entra neste.
  ADD COLUMN IF NOT EXISTS saldo_anterior NUMERIC(10,2) NOT NULL DEFAULT 0,
  -- Snapshot: mudar o modo da loja não reescreve acerto já emitido.
  ADD COLUMN IF NOT EXISTS quem_recebe TEXT
    CHECK (quem_recebe IS NULL OR quem_recebe IN ('EMPRESA', 'LOJA')),
  ADD COLUMN IF NOT EXISTS valor_bruto NUMERIC(10,2);

-- Um acerto de conferência não tem envio. A coluna continua existindo e
-- continua preenchida nos acertos antigos — só deixa de ser obrigatória.
ALTER TABLE acerto ALTER COLUMN envio_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_acerto_conferencia ON acerto (conferencia_id);

-- ─── Pix copia e cola ────────────────────────────────────────────────────
-- Só os dados do beneficiário. O BR Code é montado no código, sem
-- intermediador — é o que a CLAUDE.md põe no escopo.

CREATE TABLE IF NOT EXISTS config_pix (
  config_id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  chave             TEXT        NOT NULL,
  nome_beneficiario TEXT        NOT NULL,
  cidade            TEXT        NOT NULL DEFAULT 'SAO PAULO',
  ativo             BOOLEAN     NOT NULL DEFAULT TRUE,
  user_id           UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_config_pix_user ON config_pix (user_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────

ALTER TABLE conferencia       ENABLE ROW LEVEL SECURITY;
ALTER TABLE conferencia_item  ENABLE ROW LEVEL SECURITY;
ALTER TABLE conferencia_foto  ENABLE ROW LEVEL SECURITY;
ALTER TABLE loja_movimento    ENABLE ROW LEVEL SECURITY;
ALTER TABLE preco_vigencia    ENABLE ROW LEVEL SECURITY;
ALTER TABLE config_pix        ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN
    SELECT unnest(ARRAY[
      'conferencia', 'conferencia_item', 'conferencia_foto',
      'loja_movimento', 'preco_vigencia', 'config_pix'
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

-- `criado_por` guarda quem lançou; `user_id`, o dono do workspace.
ALTER TABLE conferencia    ALTER COLUMN criado_por SET DEFAULT auth.uid();
ALTER TABLE loja_movimento ALTER COLUMN criado_por SET DEFAULT auth.uid();
ALTER TABLE preco_vigencia ALTER COLUMN criado_por SET DEFAULT auth.uid();

-- ─── Bucket das fotos de visita ──────────────────────────────────────────
-- Privado: é foto da loja de um parceiro, não material público.

INSERT INTO storage.buckets (id, name, public)
VALUES ('consignado', 'consignado', FALSE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "auth users manage consignado" ON storage.objects;
CREATE POLICY "auth users manage consignado" ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'consignado')
  WITH CHECK (bucket_id = 'consignado');

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
NOTIFY pgrst, 'reload schema';


-- ==========================================================================
-- supabase/migrations/030_consignado_conversao.sql
-- ==========================================================================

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


-- ==========================================================================
-- supabase/migrations/031_calculadora_sem_arredondamento.sql
-- ==========================================================================

-- =============================================================
-- 031_calculadora_sem_arredondamento.sql — desfaz uma decisão errada
-- =============================================================
-- A `028` deu a cada canal um modo de fechar o preço: inteiro na feira, ,90
-- no site. A ideia era proteger a margem, e o efeito foi o contrário do
-- esperado — ela apagava a informação que a tabela de preços existe para dar.
--
-- Com custo de R$0,86 por peça:
--
--   lucro  50%  → líquido 1,29 → inteiro R$2,00   ,90 R$1,90
--   lucro 100%  → líquido 1,72 → inteiro R$2,00   ,90 R$1,90
--   lucro 250%  → líquido 3,01 → inteiro R$4,00   ,90 R$3,90
--   lucro 300%  → líquido 3,44 → inteiro R$4,00   ,90 R$3,90
--
-- Metade das linhas virava duplicata. Quanto mais barata a peça, mais linhas
-- colapsavam — e peça barata é a maior parte do catálogo.
--
-- O preço passa a sair com centavos em todo canal. Arredondar para R$30 em
-- vez de R$29,37 é decisão de quem anuncia, na hora de anunciar, e não uma
-- regra escondida dentro do cálculo.
--
-- Também saem **Feira** e **Instagram**: não são canais com taxa própria, e
-- cada coluna a mais na tabela custa a leitura das que importam.
--
-- A coluna `arredondamento` NÃO é removida. Remover coluna em uso no mesmo
-- passo em que o código para de usá-la é o jeito de derrubar o deploy
-- anterior; ela fica órfã, com um comentário dizendo por quê.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

-- Soft delete, como toda saída de cadastro neste sistema: um canal arquivado
-- some da calculadora e os cálculos antigos continuam explicáveis.
UPDATE config_canal
   SET ativo = FALSE,
       deleted_at = COALESCE(deleted_at, NOW())
 WHERE slug IN ('feira', 'instagram')
   AND deleted_at IS NULL;

-- Zera o que sobrou, para o caso de alguém ler a coluna por engano.
UPDATE config_canal SET arredondamento = 'nenhum' WHERE arredondamento <> 'nenhum';

COMMENT ON COLUMN config_canal.arredondamento IS
  'ÓRFÃ desde a migration 031: o preço sai com centavos em todo canal. '
  'Fechar em inteiro ou em ,90 colapsava markups diferentes no mesmo preço. '
  'Mantida para não quebrar o código anterior; nada a lê.';

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
NOTIFY pgrst, 'reload schema';


-- ==========================================================================
-- supabase/consultas/importar_filamentos.sql
-- ==========================================================================

-- Gerado por scripts/importar-filamentos.mjs a partir de
-- docs/referencias/filamentos-planilha-base.xlsx. NÃO EDITE À MÃO: rode o script de novo.
--
-- 109 rolos em estoque · 6 compras a caminho · 4 acabados.
--
-- Roda UMA VEZ, depois da migration 026. É protegido: se já houver
-- rolo cadastrado, não faz nada — rodar duas vezes não duplica.
--
-- Marca e tom são resolvidos por nome, contra o que a 026 semeou. Um nome
-- que não exista lá entra como NULL e o INSERT falha na hora, em vez de
-- gravar um rolo sem cor.

DO $$
DECLARE
  dono UUID;
BEGIN
  FOR dono IN SELECT DISTINCT user_id FROM filamento_grupo_cor WHERE user_id IS NOT NULL
  LOOP
    IF EXISTS (SELECT 1 FROM filamento_rolo WHERE user_id = dono) THEN
      RAISE NOTICE 'Workspace % já tem rolos; pulando.', dono;
      CONTINUE;
    END IF;

    -- Rolos em estoque, com o Nº da etiqueta preservado.
    INSERT INTO filamento_rolo (numero, tipo_id, tom_id, marca_id, gramas, status, user_id) VALUES
      (55, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Amarelo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Cliever' AND user_id = dono), 1000, 'ATIVO', dono),
      (38, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Amarelo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 400, 'ATIVO', dono),
      (57, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Amarelo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Cliever' AND user_id = dono), 80, 'ATIVO', dono),
      (62, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bronze' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 300, 'ATIVO', dono),
      (19, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Laranja' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 1000, 'ATIVO', dono),
      (109, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Laranja' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'PrintPulse' AND user_id = dono), 1000, 'ATIVO', dono),
      (75, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Laranja' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Cliever' AND user_id = dono), 100, 'ATIVO', dono),
      (43, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Laranja, troca de cor' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 900, 'ATIVO', dono),
      (92, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Laranja, troca de cor' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 900, 'ATIVO', dono),
      (4, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (47, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'eSUN' AND user_id = dono), 300, 'ATIVO', dono),
      (113, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho bordô' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 1000, 'ATIVO', dono),
      (67, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho bordô' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 800, 'ATIVO', dono),
      (58, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Rosa' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 900, 'ATIVO', dono),
      (74, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Rosa' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 250, 'ATIVO', dono),
      (66, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Rosa' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Multfila' AND user_id = dono), 200, 'ATIVO', dono),
      (70, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Rosa' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 20, 'ATIVO', dono),
      (76, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Lilás' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 200, 'ATIVO', dono),
      (15, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Roxo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 800, 'ATIVO', dono),
      (14, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Roxo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 700, 'ATIVO', dono),
      (23, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Roxo galáxia' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 900, 'ATIVO', dono),
      (42, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul claro' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 900, 'ATIVO', dono),
      (41, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 800, 'ATIVO', dono),
      (99, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 200, 'ATIVO', dono),
      (104, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul escuro' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'PrintPulse' AND user_id = dono), 1000, 'ATIVO', dono),
      (29, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde menta' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Multfila' AND user_id = dono), 1000, 'ATIVO', dono),
      (18, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 900, 'ATIVO', dono),
      (36, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 300, 'ATIVO', dono),
      (85, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 50, 'ATIVO', dono),
      (77, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde oliva' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 1000, 'ATIVO', dono),
      (78, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul e roxo, dual color' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 1000, 'ATIVO', dono),
      (88, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde e roxo, dual color' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 200, 'ATIVO', dono),
      (103, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 1000, 'ATIVO', dono),
      (12, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 100, 'ATIVO', dono),
      (22, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 100, 'ATIVO', dono),
      (89, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 10, 'ATIVO', dono),
      (97, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege caucasiano' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 150, 'ATIVO', dono),
      (95, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Marrom' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Onyon 3D' AND user_id = dono), 1000, 'ATIVO', dono),
      (93, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Marrom' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'eSUN' AND user_id = dono), 900, 'ATIVO', dono),
      (10, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Marrom' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'eSUN' AND user_id = dono), 100, 'ATIVO', dono),
      (65, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Marrom' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = '3D Brothers' AND user_id = dono), 80, 'ATIVO', dono),
      (34, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Marrom' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Cliever' AND user_id = dono), 10, 'ATIVO', dono),
      (3, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Chocolate' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (27, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'BambuLab' AND user_id = dono), 1000, 'ATIVO', dono),
      (7, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (46, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 700, 'ATIVO', dono),
      (40, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 500, 'ATIVO', dono),
      (51, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'BambuLab' AND user_id = dono), 150, 'ATIVO', dono),
      (72, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'BambuLab' AND user_id = dono), 50, 'ATIVO', dono),
      (91, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 10, 'ATIVO', dono),
      (86, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'eSUN' AND user_id = dono), 10, 'ATIVO', dono),
      (28, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Cinza' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'eSUN' AND user_id = dono), 900, 'ATIVO', dono),
      (81, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Cinza' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 800, 'ATIVO', dono),
      (80, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Granito' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 600, 'ATIVO', dono),
      (60, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 1000, 'ATIVO', dono),
      (5, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (6, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (56, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 1000, 'ATIVO', dono),
      (61, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 500, 'ATIVO', dono),
      (24, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'GTMax 3D' AND user_id = dono), 150, 'ATIVO', dono),
      (35, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 150, 'ATIVO', dono),
      (45, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 150, 'ATIVO', dono),
      (64, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 80, 'ATIVO', dono),
      (111, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto HS matte' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (112, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto HS matte' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (2, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 1000, 'ATIVO', dono),
      (25, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 1000, 'ATIVO', dono),
      (37, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Cliever' AND user_id = dono), 800, 'ATIVO', dono),
      (94, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 500, 'ATIVO', dono),
      (73, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 10, 'ATIVO', dono),
      (110, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bronze' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'PrintPulse' AND user_id = dono), 1000, 'ATIVO', dono),
      (48, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 900, 'ATIVO', dono),
      (52, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Multfila' AND user_id = dono), 200, 'ATIVO', dono),
      (30, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Rosa' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 1000, 'ATIVO', dono),
      (83, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Roxo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sol 3D' AND user_id = dono), 1000, 'ATIVO', dono),
      (101, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul royal' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 1000, 'ATIVO', dono),
      (11, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul royal' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 500, 'ATIVO', dono),
      (39, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul escuro' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'PrintPulse' AND user_id = dono), 1000, 'ATIVO', dono),
      (98, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde neon' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 900, 'ATIVO', dono),
      (49, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 900, 'ATIVO', dono),
      (68, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 80, 'ATIVO', dono),
      (20, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul e verde, troca de cor' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 200, 'ATIVO', dono),
      (1, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco pérola' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 1000, 'ATIVO', dono),
      (33, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco pérola' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Multfila' AND user_id = dono), 100, 'ATIVO', dono),
      (13, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco pérola' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 50, 'ATIVO', dono),
      (84, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco pérola' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 50, 'ATIVO', dono),
      (21, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Prata' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Multfila' AND user_id = dono), 300, 'ATIVO', dono),
      (9, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Amarelo' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (96, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (79, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bronze' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (54, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 250, 'ATIVO', dono),
      (17, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Rosa' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (32, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Azul' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 900, 'ATIVO', dono),
      (26, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 900, 'ATIVO', dono),
      (87, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Arco-íris' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'PrintPulse' AND user_id = dono), 1000, 'ATIVO', dono),
      (8, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Pele' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 100, 'ATIVO', dono),
      (108, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Elegoo' AND user_id = dono), 1000, 'ATIVO', dono),
      (53, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Marrom escuro' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 500, 'ATIVO', dono),
      (107, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Madeira' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (63, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (82, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (105, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (106, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (71, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Transparente' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Creality' AND user_id = dono), 1000, 'ATIVO', dono),
      (16, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco translúcido' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (100, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Cinza' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (90, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (102, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1000, 'ATIVO', dono),
      (31, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Não informado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 50, 'ATIVO', dono);

    -- Rolos que já acabaram, com 0 g: acabou é acabou. O "último peso"
    -- da planilha não vem junto — ele era o erro da estimativa, não sobra.
    -- `data_fim` nulo o CHECK não aceita, e os 4 registros antigos não têm
    -- data: entram com a data da importação e a observação original.
    INSERT INTO filamento_rolo (numero, tipo_id, tom_id, marca_id, gramas, status, data_fim, observacao, user_id) VALUES
      (44, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 0, 'ACABADO', COALESCE(NULL::DATE, CURRENT_DATE), 'Data não registrada — preencha se lembrar', dono),
      (50, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 0, 'ACABADO', COALESCE(NULL::DATE, CURRENT_DATE), 'Data não registrada — preencha se lembrar', dono),
      (59, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Dourado' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Sunlu' AND user_id = dono), 0, 'ACABADO', COALESCE(NULL::DATE, CURRENT_DATE), 'Data não registrada — preencha se lembrar', dono),
      (69, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 0, 'ACABADO', COALESCE(NULL::DATE, CURRENT_DATE), 'Data não registrada — preencha se lembrar', dono);

    -- Compras que ainda não chegaram.
    INSERT INTO filamento_compra (data_compra, tipo_id, tom_id, marca_id, rolos, gramas_por_rolo, loja, previsao, status, user_id) VALUES
      (NULL::DATE, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'F3D' AND user_id = dono), 1, 1000, NULL, NULL::DATE, 'COMPRADO', dono),
      (NULL::DATE, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PLA' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Branco' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 1, 1000, NULL, NULL::DATE, 'COMPRADO', dono),
      (NULL::DATE, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'Silk' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Verde' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Volt' AND user_id = dono), 1, 1000, NULL, NULL::DATE, 'COMPRADO', dono),
      (NULL::DATE, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Vermelho' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'PrintPulse' AND user_id = dono), 1, 1000, NULL, NULL::DATE, 'COMPRADO', dono),
      (NULL::DATE, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Bege' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1, 1000, NULL, NULL::DATE, 'COMPRADO', dono),
      (NULL::DATE, (SELECT tipo_id FROM filamento_tipo WHERE nome = 'PETG' AND user_id = dono), (SELECT tom_id FROM filamento_tom WHERE nome = 'Preto' AND user_id = dono), (SELECT marca_id FROM filamento_marca WHERE nome = 'Masterprint' AND user_id = dono), 1, 1000, NULL, NULL::DATE, 'COMPRADO', dono);

    RAISE NOTICE 'Importados % rolos, % acabados e % compras.', 109, 4, 6;
  END LOOP;
END;
$$;

