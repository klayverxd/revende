-- ============================================================================
-- 037 — Várias fotos por produto
-- ============================================================================
-- Até aqui um produto tinha UMA foto (`modelo.foto_url`). O site já sabia
-- mostrar galeria — quem não sabia guardar era o banco. Pedido do usuário em
-- 2026-12-08: um kit com a árvore "à escolha" mostra cada árvore numa foto, e
-- o mesmo produto ganha a foto de frente, de lado, na mão.
--
-- O DESENHO:
--   * `modelo_foto` guarda TODAS as fotos, em ordem. A primeira é a capa.
--   * `modelo.foto_url` continua existindo e passa a ser DERIVADA: um gatilho
--     copia para ela a URL da primeira foto a cada mudança na tabela. Assim
--     nada do que lê `foto_url` hoje muda — esteira, portal do lojista, aviso
--     de produto incompleto, e a Vitrine quando a galeria não vem.
--   * As fotos que já existem entram na tabela como capa (o "backfill").
--
-- Por que gatilho e não a action: a capa é um fato derivado, e derivado que
-- depende de alguém lembrar de atualizar é derivado com buraco. É a mesma
-- razão do histórico do card (035).
--
-- COMPATÍVEL COM O CÓDIGO ANTERIOR: só cria tabela, funções, gatilho e uma
-- view nova (`fotos_publicas`). Nenhuma view existente muda. O código de
-- antes continua gravando `foto_url` direto (o `FotoUpload` antigo).
--
-- E FECHA O BUCKET. A 009 deixava qualquer usuário logado enviar, trocar e
-- APAGAR qualquer arquivo de `produto-fotos` — inclusive os de outro
-- workspace. Agora só se mexe em arquivo dentro da pasta de um produto do
-- próprio workspace (o caminho é sempre `<modelo_id>/<arquivo>`). A leitura
-- continua pública: é o que o site mostra.
-- ============================================================================

-- ─── A tabela ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS modelo_foto (
  foto_id    UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  modelo_id  UUID        NOT NULL REFERENCES modelo(modelo_id) ON DELETE CASCADE,
  -- A URL pública, do jeito que o site e as telas usam.
  url        TEXT        NOT NULL CHECK (length(url) BETWEEN 1 AND 1000),
  -- Onde o arquivo mora no bucket, para apagá-lo. NULL quando a URL não é
  -- do bucket (foto antiga apontando para fora): aí não há o que apagar.
  caminho    TEXT,
  -- 0 é a capa. Buracos na sequência são normais (foto removida).
  ordem      INTEGER     NOT NULL DEFAULT 0,
  user_id    UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

ALTER TABLE modelo_foto ALTER COLUMN user_id    SET DEFAULT workspace_owner_id();
ALTER TABLE modelo_foto ALTER COLUMN criado_por SET DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_modelo_foto_modelo
  ON modelo_foto (modelo_id, ordem) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_modelo_foto_user_id ON modelo_foto (user_id);

ALTER TABLE modelo_foto ENABLE ROW LEVEL SECURITY;

-- O WITH CHECK vai além do padrão das outras tabelas: além de a linha ser do
-- workspace, o PRODUTO tem de ser. Sem isso, qualquer conta logada poderia
-- pendurar uma foto no produto de outra — a linha seria dela, mas o
-- `modelo_id` apontaria para o produto alheio, e a foto iria para o site.
DROP POLICY IF EXISTS "Users manage own data" ON modelo_foto;
CREATE POLICY "Users manage own data" ON modelo_foto
  FOR ALL TO authenticated
  USING      (user_id = workspace_owner_id())
  WITH CHECK (
    user_id = workspace_owner_id()
    AND EXISTS (
      SELECT 1 FROM modelo m
       WHERE m.modelo_id = modelo_foto.modelo_id
         AND m.user_id = workspace_owner_id()
    )
  );

DROP TRIGGER IF EXISTS trg_modelo_foto_updated_at ON modelo_foto;
CREATE TRIGGER trg_modelo_foto_updated_at
  BEFORE UPDATE ON modelo_foto
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── As fotos que já existem viram a capa ───────────────────────────────────
-- `user_id` vai explícito: no SQL Editor não há sessão, e o DEFAULT
-- (workspace_owner_id()) daria NULL. O caminho sai da própria URL pública
-- (`.../object/public/produto-fotos/<caminho>`), sem o `?t=` que o upload
-- antigo às vezes deixava na tela.
--
-- O NOT EXISTS deixa a migration rodar de novo sem duplicar nada.

INSERT INTO modelo_foto (modelo_id, user_id, url, caminho, ordem)
SELECT
  m.modelo_id,
  m.user_id,
  m.foto_url,
  NULLIF(split_part(split_part(m.foto_url, '/object/public/produto-fotos/', 2), '?', 1), ''),
  0
FROM modelo m
WHERE m.foto_url IS NOT NULL
  AND m.foto_url <> ''
  AND NOT EXISTS (SELECT 1 FROM modelo_foto f WHERE f.modelo_id = m.modelo_id);

-- ─── A capa acompanha a primeira foto ───────────────────────────────────────
-- Roda como quem mexeu (sem SECURITY DEFINER): a RLS de `modelo` vale aqui
-- dentro também, e ninguém atualiza produto de outro workspace por tabela.
-- O IS DISTINCT FROM evita escrever o mesmo valor (e disparar o
-- `updated_at` do produto) a cada reordenação que não mexeu na capa.

CREATE OR REPLACE FUNCTION modelo_foto_capa()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  alvo UUID := COALESCE(NEW.modelo_id, OLD.modelo_id);
  capa TEXT;
BEGIN
  -- Só as fotos do mesmo workspace do produto: a RLS já garante, e a
  -- condição repete por escrito para a regra não depender de quem chamou.
  SELECT f.url INTO capa
    FROM modelo_foto f
    JOIN modelo m ON m.modelo_id = f.modelo_id AND m.user_id = f.user_id
   WHERE f.modelo_id = alvo AND f.deleted_at IS NULL
   ORDER BY f.ordem, f.created_at
   LIMIT 1;

  UPDATE modelo
     SET foto_url = capa
   WHERE modelo_id = alvo
     AND foto_url IS DISTINCT FROM capa;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_modelo_foto_capa ON modelo_foto;
CREATE TRIGGER trg_modelo_foto_capa
  AFTER INSERT OR UPDATE OR DELETE ON modelo_foto
  FOR EACH ROW EXECUTE FUNCTION modelo_foto_capa();

-- ─── A galeria do site: uma view à parte ───────────────────────────────────
-- Não é uma coluna nova na `catalogo_publico`, de propósito: a 025 recria
-- aquela view com CREATE OR REPLACE, e o Postgres recusa o REPLACE que
-- "tira" coluna. Com `fotos` lá dentro, colar a 025 de novo — o erro mais
-- fácil de cometer, aplicando à mão — passaria a falhar. Em view própria,
-- toda migration continua podendo rodar de novo.
--
-- Ela se apoia na `catalogo_publico` e por isso herda as regras dela sem
-- repeti-las: só produto ativo, visível no site, com slug e preço, de loja
-- publicada. Só a URL sai daqui — nem caminho no bucket, nem quem enviou —
-- e só foto do mesmo workspace do produto (`f.user_id = m.user_id`).
-- Produto sem foto na tabela não aparece: o site usa a `foto_url`.

CREATE OR REPLACE VIEW fotos_publicas AS
SELECT
  c.loja_slug,
  c.slug,
  g.fotos
FROM catalogo_publico c
JOIN vitrine_config cfg
  ON cfg.loja_slug = c.loja_slug AND cfg.publicado
JOIN modelo m
  ON m.user_id = cfg.user_id AND m.slug = c.slug AND m.deleted_at IS NULL
JOIN LATERAL (
  SELECT array_agg(f.url ORDER BY f.ordem, f.created_at) AS fotos
    FROM modelo_foto f
   WHERE f.modelo_id = m.modelo_id
     AND f.user_id = m.user_id
     AND f.deleted_at IS NULL
) g ON g.fotos IS NOT NULL;

COMMENT ON VIEW fotos_publicas IS
  'A galeria de cada produto do site, capa primeiro. Apoiada na '
  'catalogo_publico: só produto que já é público aparece aqui.';

GRANT SELECT ON fotos_publicas TO anon, authenticated;

-- ─── O bucket: cada workspace mexe só nas fotos dele ────────────────────────
-- O caminho de toda foto de produto começa pelo id do produto. A função diz
-- se aquela pasta é de um produto deste workspace. `split_part`, e não
-- `storage.foldername()`, para funcionar igual no banco de teste.

CREATE OR REPLACE FUNCTION foto_de_produto_do_workspace(caminho TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM modelo m
     WHERE m.modelo_id::TEXT = split_part(caminho, '/', 1)
       AND m.user_id = workspace_owner_id()
  );
$$;

DROP POLICY IF EXISTS "auth users can upload produto fotos" ON storage.objects;
DROP POLICY IF EXISTS "auth users can update produto fotos" ON storage.objects;
DROP POLICY IF EXISTS "auth users can delete produto fotos" ON storage.objects;

DROP POLICY IF EXISTS "workspace envia fotos dos seus produtos" ON storage.objects;
CREATE POLICY "workspace envia fotos dos seus produtos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'produto-fotos' AND foto_de_produto_do_workspace(name));

DROP POLICY IF EXISTS "workspace troca fotos dos seus produtos" ON storage.objects;
CREATE POLICY "workspace troca fotos dos seus produtos" ON storage.objects
  FOR UPDATE TO authenticated
  USING      (bucket_id = 'produto-fotos' AND foto_de_produto_do_workspace(name))
  WITH CHECK (bucket_id = 'produto-fotos' AND foto_de_produto_do_workspace(name));

DROP POLICY IF EXISTS "workspace apaga fotos dos seus produtos" ON storage.objects;
CREATE POLICY "workspace apaga fotos dos seus produtos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'produto-fotos' AND foto_de_produto_do_workspace(name));

-- "public can read produto fotos" (009) fica como está: a foto é do site.
