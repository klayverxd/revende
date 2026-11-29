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
