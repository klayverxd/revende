-- =============================================================
-- 032_pedido_anexos.sql — o lugar onde as imagens do card ficam
-- =============================================================
-- A tabela `pedido_anexo` existe desde a `023`, e nunca teve onde guardar o
-- arquivo: faltava o bucket. Sem ele a referência do cliente — a foto que a
-- pessoa manda no WhatsApp dizendo "quero assim" — continuava só na conversa,
-- e quem ia imprimir tinha de voltar lá para achar.
--
-- O bucket é PRIVADO. São fotos de clientes e de peças ainda não lançadas;
-- link público é link que vaza. A tela assina uma URL de curta duração na
-- hora de mostrar, como já se faz com as fotos de visita do consignado.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'pedido-anexos',
  'pedido-anexos',
  FALSE,
  10485760, -- 10 MB: foto de celular passa de 5 MB com frequência
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE
  SET file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "auth users manage pedido anexos" ON storage.objects;
CREATE POLICY "auth users manage pedido anexos" ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'pedido-anexos')
  WITH CHECK (bucket_id = 'pedido-anexos');

-- O caminho dentro do bucket. A `023` guardou só a URL, que num bucket
-- privado não é permanente — é por ele que se assina e se apaga.
ALTER TABLE pedido_anexo
  ADD COLUMN IF NOT EXISTS caminho TEXT;

-- Miniatura do card: a primeira imagem anexada vira a capa, e a `023` já
-- previu `capa_url`. Marca qual anexo é ela, para trocar sem adivinhação.
ALTER TABLE pedido_anexo
  ADD COLUMN IF NOT EXISTS eh_capa BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_anexo_capa
  ON pedido_anexo (pedido_id) WHERE eh_capa AND deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_anexo_pedido
  ON pedido_anexo (pedido_id) WHERE deleted_at IS NULL;

-- ─── Avisa a camada de API que o schema mudou ────────────────────────────
NOTIFY pgrst, 'reload schema';
