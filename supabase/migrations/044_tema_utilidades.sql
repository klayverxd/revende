-- 044_tema_utilidades.sql — o tema das utilidades para as seções
--
-- Pedido do usuário em 2026-12-24: um nicho e um tema para as peças de usar
-- no dia a dia — suporte de celular, de fone e de carregador, organizador de
-- mesa, porta-canetas, porta-chaves, aparador de livros, marca-página, capa
-- de campainha e anti-bip de cinto.
--
-- Entra 'utilidades' (verde-oliva, um celular no suporte). O nicho em si é
-- uma linha de vitrine_categoria, não precisa de migration. A lista é a
-- mesma de src/modules/vitrine/estrutura.ts e de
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
    'confeitaria', 'negocios', 'personalizado', 'antiestresse', 'utilidades'
  ));

COMMENT ON COLUMN vitrine_secao.tema IS
  'A cor e o desenho da capa da seção: as épocas (natal, professores, '
  'religioso, sacramentos), os nichos (confeitaria, negocios, personalizado, '
  'antiestresse, utilidades) ou neutro, o azul da marca. O resto do site não '
  'muda com ele.';
