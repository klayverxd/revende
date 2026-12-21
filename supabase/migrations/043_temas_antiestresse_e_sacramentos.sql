-- 043_temas_antiestresse_e_sacramentos.sql — mais dois temas para as seções
--
-- Pedido do usuário em 2026-12-21: a seção "Para mexer e relaxar" (os
-- brinquedos antiestresse) ganha tema próprio, e "Primeira comunhão e
-- batizado" deixa de ter a mesma cor de "Fé dentro de casa" — as duas
-- usavam 'religioso'.
--
-- Entram 'antiestresse' (laranja, um fidget spinner) e 'sacramentos'
-- (azul-manto, um cálice com a hóstia). 'religioso' continua, com a cruz e
-- o violeta. A lista é a mesma de src/modules/vitrine/estrutura.ts e de
-- apps/vitrine/src/dados/tema.ts, e há teste que confere as três.
--
-- Pode rodar de novo: tira qualquer CHECK de tema que a tabela tenha, pelo
-- nome que tiver, e põe o novo. Não depende de nada depois da 025.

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
  CHECK (tema IN (
    'neutro', 'natal', 'professores', 'religioso', 'sacramentos',
    'confeitaria', 'negocios', 'personalizado', 'antiestresse'
  ));

COMMENT ON COLUMN vitrine_secao.tema IS
  'A cor e o desenho da capa da seção: as épocas (natal, professores, '
  'religioso, sacramentos), os nichos (confeitaria, negocios, personalizado, '
  'antiestresse) ou neutro, o azul da marca. O resto do site não muda com ele.';
