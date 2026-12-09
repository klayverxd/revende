-- =============================================================
-- 038_avisos.sql — avisar quem foi marcado num card
-- =============================================================
-- Duas pessoas tocam a esteira, e o "olha isso aqui" acontecia fora dela:
-- comenta no card, depois manda no WhatsApp "comentei no pedido da Ana".
-- Esta migration guarda o que falta para o próprio sistema avisar, no
-- celular e no computador, em dois casos:
--
--   • alguém escreve @nome num comentário;
--   • alguém passa o card para outra pessoa (vira responsável).
--
-- Quatro peças:
--
--   1. `pedido_comentario.mencoes` — quem foi marcado em cada comentário.
--      O servidor lê o texto uma vez, na hora de salvar, e guarda os ids:
--      reler o texto depois daria outra resposta se alguém trocar de e-mail.
--   2. `notificacao` — o aviso, que é o que o sininho lista. Guarda o texto
--      pronto (snapshot): o card pode mudar de título, o aviso diz o que
--      aconteceu quando aconteceu.
--   3. `push_inscricao` — cada aparelho que aceitou receber aviso. Um
--      endereço por navegador; a mesma pessoa pode ter o celular e o
--      computador.
--   4. `pessoas_do_workspace()` — o dono e os membros, com e-mail. Até aqui
--      um membro NÃO enxergava o dono: `membro_equipe` só mostra a ele a
--      própria linha, e o dono não tem linha. Sem isto, quem não é dono não
--      conseguiria nem marcar o dono nem passar um card para ele.
--
-- O envio do aviso para o aparelho é feito pelo servidor (Server Action),
-- com as chaves VAPID que ficam na Vercel. Para cifrar a mensagem ele
-- precisa das chaves do aparelho de OUTRA pessoa, que a RLS de
-- `push_inscricao` esconde de propósito. `inscricoes_para_aviso()` entrega
-- só isso, e só de quem é do mesmo workspace — assim o envio não precisa da
-- service_role, que ignora RLS em tudo.
--
-- Pode rodar de novo sem estrago. Não depende da 037.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

-- ─── 1. Quem foi marcado em cada comentário ──────────────────────────────

ALTER TABLE pedido_comentario
  ADD COLUMN IF NOT EXISTS mencoes UUID[] NOT NULL DEFAULT '{}';

-- ─── 2. As pessoas do workspace ──────────────────────────────────────────
-- SECURITY DEFINER porque precisa ler `auth.users` (o e-mail do dono) e as
-- linhas de `membro_equipe` que a RLS esconde de um membro. Devolve só o
-- workspace de quem chama: `workspace_owner_id()` é calculado a partir de
-- `auth.uid()`, que vem do token da sessão, não de um parâmetro.
--
-- Convite ainda não aceito (`membro_id` nulo) não entra: não há conta para
-- avisar nem para virar responsável.

CREATE OR REPLACE FUNCTION pessoas_do_workspace()
RETURNS TABLE (id UUID, email TEXT, eu BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT DISTINCT ON (p.id) p.id, p.email, p.id = auth.uid()
    FROM (
      SELECT u.id, u.email::TEXT AS email
        FROM auth.users u
       WHERE u.id = workspace_owner_id()
      UNION ALL
      SELECT m.membro_id, COALESCE(u.email::TEXT, m.email_convidado)
        FROM membro_equipe m
        LEFT JOIN auth.users u ON u.id = m.membro_id
       WHERE m.dono_id = workspace_owner_id()
         AND m.membro_id IS NOT NULL
    ) p
   WHERE auth.uid() IS NOT NULL
   ORDER BY p.id;
$$;

REVOKE ALL ON FUNCTION pessoas_do_workspace() FROM PUBLIC;
REVOKE ALL ON FUNCTION pessoas_do_workspace() FROM anon;
GRANT EXECUTE ON FUNCTION pessoas_do_workspace() TO authenticated;

-- ─── 3. O aviso ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS notificacao (
  notificacao_id  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  destinatario_id UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- A lista espelha TIPOS_DE_AVISO em src/modules/aviso/aviso.ts, e há
  -- teste que confere as duas.
  tipo            TEXT        NOT NULL,
  pedido_id       UUID        REFERENCES pedido(pedido_id) ON DELETE CASCADE,
  comentario_id   UUID        REFERENCES pedido_comentario(comentario_id) ON DELETE SET NULL,
  titulo          TEXT        NOT NULL,
  corpo           TEXT,
  -- Para onde o toque leva. Sempre um caminho do próprio sistema.
  url             TEXT        NOT NULL,
  lida_em         TIMESTAMPTZ,

  user_id         UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por      UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE notificacao ALTER COLUMN user_id    SET DEFAULT workspace_owner_id();
ALTER TABLE notificacao ALTER COLUMN criado_por SET DEFAULT auth.uid();

ALTER TABLE notificacao DROP CONSTRAINT IF EXISTS notificacao_tipo_check;
ALTER TABLE notificacao ADD CONSTRAINT notificacao_tipo_check
  CHECK (tipo IN ('MENCAO', 'RESPONSAVEL'));

-- Caminho interno, nunca endereço de fora: o toque no aviso não pode virar
-- um link para outro site.
ALTER TABLE notificacao DROP CONSTRAINT IF EXISTS notificacao_url_check;
ALTER TABLE notificacao ADD CONSTRAINT notificacao_url_check
  CHECK (url LIKE '/%' AND url NOT LIKE '//%');

-- O sininho pergunta sempre "os meus, do mais novo para trás".
CREATE INDEX IF NOT EXISTS idx_notificacao_destinatario
  ON notificacao(destinatario_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notificacao_user_id
  ON notificacao(user_id);

-- ─── RLS do aviso ────────────────────────────────────────────────────────
-- Cada um vê e marca como lido só o que é SEU — nem o dono do workspace lê
-- o aviso dos outros. Criar, qualquer pessoa do workspace cria, mas só para
-- quem também é do workspace, e sempre em nome próprio.
-- Sem política de DELETE: aviso lido fica, como o histórico do card.

ALTER TABLE notificacao ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Destinatario le os seus" ON notificacao;
CREATE POLICY "Destinatario le os seus" ON notificacao
  FOR SELECT TO authenticated
  USING (destinatario_id = auth.uid() AND user_id = workspace_owner_id());

DROP POLICY IF EXISTS "Destinatario marca como lido" ON notificacao;
CREATE POLICY "Destinatario marca como lido" ON notificacao
  FOR UPDATE TO authenticated
  USING (destinatario_id = auth.uid() AND user_id = workspace_owner_id())
  WITH CHECK (destinatario_id = auth.uid() AND user_id = workspace_owner_id());

DROP POLICY IF EXISTS "Workspace avisa os seus" ON notificacao;
CREATE POLICY "Workspace avisa os seus" ON notificacao
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = workspace_owner_id()
    AND criado_por = auth.uid()
    AND destinatario_id IN (SELECT p.id FROM pessoas_do_workspace() p)
  );

-- ─── 4. Os aparelhos ─────────────────────────────────────────────────────
-- `endpoint` é o endereço que o serviço de push do navegador deu a ESTE
-- navegador; `p256dh` e `auth` são as chaves com que a mensagem é cifrada.
-- O endpoint é único: se outra pessoa entrar no mesmo navegador e ativar os
-- avisos, o aparelho passa a ser dela (ver registrar_inscricao).

CREATE TABLE IF NOT EXISTS push_inscricao (
  inscricao_id UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id   UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint     TEXT        NOT NULL,
  p256dh       TEXT        NOT NULL,
  auth         TEXT        NOT NULL,
  -- "Chrome no Windows", "Safari no iPhone": para a pessoa reconhecer.
  aparelho     TEXT,

  user_id      UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE push_inscricao ALTER COLUMN usuario_id SET DEFAULT auth.uid();
ALTER TABLE push_inscricao ALTER COLUMN user_id    SET DEFAULT workspace_owner_id();

CREATE UNIQUE INDEX IF NOT EXISTS idx_push_inscricao_endpoint
  ON push_inscricao(endpoint);

CREATE INDEX IF NOT EXISTS idx_push_inscricao_usuario
  ON push_inscricao(usuario_id);

DROP TRIGGER IF EXISTS trg_push_inscricao_updated_at ON push_inscricao;
CREATE TRIGGER trg_push_inscricao_updated_at
  BEFORE UPDATE ON push_inscricao
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

ALTER TABLE push_inscricao ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cada um cuida dos seus aparelhos" ON push_inscricao;
CREATE POLICY "Cada um cuida dos seus aparelhos" ON push_inscricao
  FOR ALL TO authenticated
  USING (usuario_id = auth.uid())
  WITH CHECK (usuario_id = auth.uid() AND user_id = workspace_owner_id());

-- ─── Funções do envio ────────────────────────────────────────────────────

-- Ativar os avisos num navegador. Apaga a inscrição anterior do mesmo
-- endpoint, que pode ser de outra pessoa (o navegador trocou de dono) e
-- que a RLS não deixaria nem ver. Quem tem o endpoint é o próprio
-- navegador: ele só sai de `pushManager.subscribe()`.
CREATE OR REPLACE FUNCTION registrar_inscricao(
  p_endpoint TEXT,
  p_p256dh   TEXT,
  p_auth     TEXT,
  p_aparelho TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'sem sessão';
  END IF;

  DELETE FROM push_inscricao WHERE endpoint = p_endpoint;

  INSERT INTO push_inscricao (usuario_id, endpoint, p256dh, auth, aparelho, user_id)
  VALUES (auth.uid(), p_endpoint, p_p256dh, p_auth, p_aparelho, workspace_owner_id());
END;
$$;

REVOKE ALL ON FUNCTION registrar_inscricao(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION registrar_inscricao(TEXT, TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION registrar_inscricao(TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- Os aparelhos de quem vai ser avisado — só de quem é do workspace de quem
-- pede. Um id de fora na lista simplesmente não devolve nada.
CREATE OR REPLACE FUNCTION inscricoes_para_aviso(p_destinatarios UUID[])
RETURNS TABLE (endpoint TEXT, p256dh TEXT, auth TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.endpoint, i.p256dh, i.auth
    FROM push_inscricao i
   WHERE i.usuario_id = ANY (p_destinatarios)
     AND i.usuario_id IN (SELECT p.id FROM pessoas_do_workspace() p);
$$;

REVOKE ALL ON FUNCTION inscricoes_para_aviso(UUID[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION inscricoes_para_aviso(UUID[]) FROM anon;
GRANT EXECUTE ON FUNCTION inscricoes_para_aviso(UUID[]) TO authenticated;

-- O serviço de push respondeu que o endereço morreu (a pessoa desinstalou o
-- app, limpou os dados do navegador, revogou a permissão). Apagar evita
-- tentar de novo a cada aviso. Mesmo limite: só aparelho do workspace.
CREATE OR REPLACE FUNCTION remover_inscricao_expirada(p_endpoint TEXT)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM push_inscricao i
   WHERE i.endpoint = p_endpoint
     AND i.usuario_id IN (SELECT p.id FROM pessoas_do_workspace() p);
$$;

REVOKE ALL ON FUNCTION remover_inscricao_expirada(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION remover_inscricao_expirada(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION remover_inscricao_expirada(TEXT) TO authenticated;
