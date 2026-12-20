-- 042_temas_das_secoes.sql — um tema para cada seção da página inicial
--
-- O tema nasceu sazonal (Natal, Dia dos Professores, datas religiosas), e as
-- seções de nicho ficavam todas no azul da marca, iguais entre si. O usuário
-- pediu em 2026-12-20 um tema para cada seção da página inicial, a começar
-- pelas de confeitaria, brindes e personalizados.
--
-- Entram três temas: 'confeitaria', 'negocios' (brindes para empresas) e
-- 'personalizado'. Cada um é só uma cor e um desenho na capa da seção; nada
-- mais no site muda. A lista é a mesma de src/modules/vitrine/estrutura.ts e
-- de apps/vitrine/src/dados/tema.ts, e há teste que confere as três.
--
-- Pode rodar de novo: tira qualquer CHECK de tema que a tabela tenha, pelo
-- nome que tiver, e põe o novo.

DO $$
DECLARE
  c RECORD;
BEGIN
  FOR c IN
    SELECT conname
    FROM pg_constraint
    WHERE conrelid = 'vitrine_secao'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%tema%'
  LOOP
    EXECUTE format('ALTER TABLE vitrine_secao DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE vitrine_secao
  ADD CONSTRAINT vitrine_secao_tema_check
  CHECK (tema IN ('neutro', 'natal', 'professores', 'religioso', 'confeitaria', 'negocios', 'personalizado'));

COMMENT ON COLUMN vitrine_secao.tema IS
  'A cor e o desenho da capa da seção: as épocas (natal, professores, '
  'religioso), os nichos (confeitaria, negocios, personalizado) ou neutro, '
  'o azul da marca. O resto do site não muda com ele.';
