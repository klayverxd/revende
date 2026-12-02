-- =============================================================
-- 035_pedido_atividade.sql — quem fez o quê no card
-- =============================================================
-- O card já guarda o ESTADO: está em Imprimindo, é do Fulano, entrega dia 9.
-- O que ele nunca guardou é COMO chegou aí. Numa esteira de duas pessoas isso
-- vira pergunta de WhatsApp toda semana: "quem moveu isso para Pronto?",
-- "quem tirou o prazo?", "desde quando é urgente?". Sem resposta, a conversa
-- termina em memória — e memória de duas pessoas sobre doze cards não existe.
--
-- O registro é feito por GATILHO, não por chamada dentro de cada Server
-- Action. São quinze lugares que escrevem no pedido hoje (esteira, card, menu
-- rápido, venda direta, itens, anexos) e haverá mais; um registro que depende
-- de alguém lembrar de chamá-lo é um registro com buracos, e um buraco no
-- histórico é pior que não ter histórico, porque parece completo. No banco,
-- todo caminho passa pelo mesmo lugar — inclusive um UPDATE feito à mão no
-- SQL Editor.
--
-- O gatilho NUNCA derruba quem o disparou: `registrar_atividade` engole
-- qualquer erro. Histórico é o rastro, não o resultado. Perder uma linha do
-- rastro é ruim; perder o salvamento do card é inaceitável.
--
-- O que NÃO entra, de propósito:
--   • `ordem_esteira` — arrastar um card e ordenar a coluna pela entrega
--     mexem nela o tempo todo. Ordenar uma coluna de doze cards escreveria
--     doze linhas de histórico que não dizem nada.
--   • o TEXTO da descrição e dos comentários — o card já os mostra; guardar
--     cópia a cada edição faria o histórico crescer mais que o próprio card.
--   • marcar item de checklist — é dezenas de toques por card, e nenhum deles
--     é assunto de discussão depois.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

-- ─── A tabela ────────────────────────────────────────────────────────────
-- Sem `updated_at` e sem `deleted_at`: registro não se edita nem se apaga.
-- É o que diferencia um histórico de mais uma tabela de dados.

CREATE TABLE IF NOT EXISTS pedido_atividade (
  atividade_id UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  pedido_id    UUID        NOT NULL REFERENCES pedido(pedido_id) ON DELETE CASCADE,

  -- O que aconteceu. A lista espelha ACOES_ATIVIDADE em
  -- src/modules/pedido/atividade.ts, e há teste que confere as duas.
  acao         TEXT        NOT NULL,
  -- Em que campo, quando a ação é uma mudança ('status', 'prioridade'…).
  campo        TEXT,
  de           TEXT,
  para         TEXT,
  -- O nome de quem sofreu a ação: o item, o arquivo anexado.
  alvo         TEXT,

  user_id      UUID        REFERENCES auth.users(id) ON DELETE CASCADE,
  criado_por   UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE pedido_atividade ALTER COLUMN user_id    SET DEFAULT workspace_owner_id();
ALTER TABLE pedido_atividade ALTER COLUMN criado_por SET DEFAULT auth.uid();

ALTER TABLE pedido_atividade DROP CONSTRAINT IF EXISTS pedido_atividade_acao_check;
ALTER TABLE pedido_atividade ADD CONSTRAINT pedido_atividade_acao_check
  CHECK (acao IN ('CRIOU', 'MUDOU', 'ADICIONOU', 'REMOVEU', 'ARQUIVOU', 'RESTAUROU'));

-- A pergunta é sempre "o que aconteceu neste card, do mais recente para trás".
CREATE INDEX IF NOT EXISTS idx_atividade_pedido
  ON pedido_atividade(pedido_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_atividade_user_id
  ON pedido_atividade(user_id);

-- ─── RLS ─────────────────────────────────────────────────────────────────
-- Só LER e INSERIR. Sem política de UPDATE e sem política de DELETE: o que
-- não tem política não passa, então nem o dono do workspace reescreve o
-- próprio histórico pela API. É a única tabela do sistema assim, e é de
-- propósito — um histórico editável não serve para resolver discussão.

ALTER TABLE pedido_atividade ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own data" ON pedido_atividade;
CREATE POLICY "Users read own data" ON pedido_atividade
  FOR SELECT TO authenticated
  USING (user_id = workspace_owner_id());

DROP POLICY IF EXISTS "Users insert own data" ON pedido_atividade;
CREATE POLICY "Users insert own data" ON pedido_atividade
  FOR INSERT TO authenticated
  WITH CHECK (user_id = workspace_owner_id());

-- ─── Como se escreve uma linha ───────────────────────────────────────────
-- O `EXCEPTION WHEN OTHERS` é o coração desta migration. Qualquer coisa que
-- dê errado aqui dentro — RLS, FK, uma coluna que mudou de tipo — some, e o
-- UPDATE que disparou o gatilho segue em frente.

CREATE OR REPLACE FUNCTION registrar_atividade(
  p_pedido UUID,
  p_user   UUID,
  p_acao   TEXT,
  p_campo  TEXT DEFAULT NULL,
  p_de     TEXT DEFAULT NULL,
  p_para   TEXT DEFAULT NULL,
  p_alvo   TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- `criado_por` fica de fora da lista para o DEFAULT auth.uid() valer: é a
  -- PESSOA que fez, enquanto `user_id` é o workspace a que a linha pertence.
  INSERT INTO pedido_atividade (pedido_id, user_id, acao, campo, de, para, alvo)
  VALUES (
    p_pedido,
    COALESCE(p_user, workspace_owner_id()),
    p_acao, p_campo, p_de, p_para, p_alvo
  );
EXCEPTION
  WHEN OTHERS THEN
    NULL;
END;
$$;

-- ─── O card ──────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION registrar_atividade_pedido()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id, 'CRIOU');
    RETURN NULL;
  END IF;

  -- Arquivar é soft delete: o card sai da esteira e volta por aqui.
  IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at THEN
    PERFORM registrar_atividade(
      NEW.pedido_id, NEW.user_id,
      CASE WHEN NEW.deleted_at IS NULL THEN 'RESTAUROU' ELSE 'ARQUIVOU' END
    );
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'status', OLD.status, NEW.status);
  END IF;

  IF NEW.prioridade IS DISTINCT FROM OLD.prioridade THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'prioridade', OLD.prioridade, NEW.prioridade);
  END IF;

  IF NEW.responsavel_id IS DISTINCT FROM OLD.responsavel_id THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'responsavel_id', OLD.responsavel_id::TEXT, NEW.responsavel_id::TEXT);
  END IF;

  -- `data_prazo` é DATE: o ::TEXT já sai em YYYY-MM-DD, que é o formato que
  -- o resto do sistema trata como data pura.
  IF NEW.data_prazo IS DISTINCT FROM OLD.data_prazo THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'data_prazo', OLD.data_prazo::TEXT, NEW.data_prazo::TEXT);
  END IF;

  IF NEW.prazo_concluido IS DISTINCT FROM OLD.prazo_concluido THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'prazo_concluido', OLD.prazo_concluido::TEXT, NEW.prazo_concluido::TEXT);
  END IF;

  IF NEW.status_pagamento IS DISTINCT FROM OLD.status_pagamento THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'status_pagamento', OLD.status_pagamento, NEW.status_pagamento);
  END IF;

  IF NEW.titulo IS DISTINCT FROM OLD.titulo THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'MUDOU', 'titulo', OLD.titulo, NEW.titulo);
  END IF;

  -- Sem o texto: o card já mostra a descrição, e dez edições guardariam dez
  -- cópias dela dentro do histórico.
  IF NEW.descricao_md IS DISTINCT FROM OLD.descricao_md THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id, 'MUDOU', 'descricao_md');
  END IF;

  IF NEW.capa_url IS DISTINCT FROM OLD.capa_url THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id, 'MUDOU', 'capa');
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_pedido_atividade
  AFTER INSERT OR UPDATE ON pedido
  FOR EACH ROW EXECUTE FUNCTION registrar_atividade_pedido();

-- ─── Os itens ────────────────────────────────────────────────────────────
-- Item é dinheiro: entra ou sai da receita do pedido. É a mudança que mais
-- vale saber de quem partiu.

CREATE OR REPLACE FUNCTION registrar_atividade_item()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  rotulo TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    rotulo := COALESCE(
      OLD.produto_nome_snapshot,
      OLD.descricao_custom,
      (SELECT m.nome FROM modelo m WHERE m.modelo_id = OLD.modelo_id)
    );
    PERFORM registrar_atividade(OLD.pedido_id, OLD.user_id,
      'REMOVEU', 'item', NULL, OLD.quantidade::TEXT, rotulo);
    RETURN NULL;
  END IF;

  rotulo := COALESCE(
    NEW.produto_nome_snapshot,
    NEW.descricao_custom,
    (SELECT m.nome FROM modelo m WHERE m.modelo_id = NEW.modelo_id)
  );
  PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
    'ADICIONOU', 'item', NULL, NEW.quantidade::TEXT, rotulo);
  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_pedido_item_atividade
  AFTER INSERT OR DELETE ON pedido_item
  FOR EACH ROW EXECUTE FUNCTION registrar_atividade_item();

-- ─── Os anexos ───────────────────────────────────────────────────────────
-- Anexo é prova: a foto que o cliente mandou dizendo "quero assim". Saber
-- quem a trouxe (e quem a tirou) é o mesmo tipo de pergunta.

CREATE OR REPLACE FUNCTION registrar_atividade_anexo()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'ADICIONOU', 'anexo', NULL, NULL, NEW.nome);
  ELSIF OLD.deleted_at IS NULL AND NEW.deleted_at IS NOT NULL THEN
    PERFORM registrar_atividade(NEW.pedido_id, NEW.user_id,
      'REMOVEU', 'anexo', NULL, NULL, OLD.nome);
  END IF;

  RETURN NULL;
END;
$$;

CREATE OR REPLACE TRIGGER trg_pedido_anexo_atividade
  AFTER INSERT OR UPDATE ON pedido_anexo
  FOR EACH ROW EXECUTE FUNCTION registrar_atividade_anexo();

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
NOTIFY pgrst, 'reload schema';
