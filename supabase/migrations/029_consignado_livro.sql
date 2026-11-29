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
