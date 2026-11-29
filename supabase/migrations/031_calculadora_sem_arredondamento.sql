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
