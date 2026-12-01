-- =============================================================
-- 034_pedido_item_calculo.sql — o item do pedido guarda COMO o custo saiu
-- =============================================================
-- Um pedido pode ter item que não está no catálogo: `pedido_item.tipo =
-- 'CORINGA'`, com descrição livre. É o caso de "20 chaveiros de bola de
-- esporte" — uma venda real, que precisa entrar no financeiro, e um produto
-- que não vale cadastrar (catálogo poluído estraga busca, esteira e preço de
-- todo mundo, e não dá para despoluir depois).
--
-- Hoje esse item guarda o custo como um NÚMERO digitado à mão. Daqui a seis
-- meses ninguém sabe por que era R$1,73: qual impressora, quanto de
-- filamento, se a argola estava dentro. O lucro do pedido vira um palpite
-- com duas casas decimais.
--
-- `calculo_custo` já guarda o cálculo inteiro — só que apenas quando ele é
-- salvo NUM PRODUTO (`salvo_em_modelo_id`). Esta coluna abre o outro
-- caminho: o snapshot existe sem modelo nenhum, e quem o encontra é o item.
--
-- Aditiva e anulável: o código anterior não lê esta coluna, então a ordem
-- "migration primeiro, deploy depois" continua valendo mas não é fatal — sem
-- ela o item simplesmente não mostra o rastro.
--
-- ATENÇÃO: aplicar à mão, no SQL Editor do Supabase.
-- =============================================================

ALTER TABLE pedido_item
  ADD COLUMN IF NOT EXISTS calculo_id UUID REFERENCES calculo_custo(calculo_id);

COMMENT ON COLUMN pedido_item.calculo_id IS
  'O cálculo que originou custo_unit. Preenchido quando o custo veio da '
  'calculadora, por qualquer das duas portas: do card para a calculadora, ou '
  'da calculadora para um pedido novo ou existente. NULL quando o custo foi '
  'digitado à mão ou herdado do catálogo.';

-- O índice serve à pergunta inversa: "este cálculo foi parar em que pedido?".
-- Sem ele, apagar um snapshot varre pedido_item inteiro para checar a FK.
CREATE INDEX IF NOT EXISTS idx_pedido_item_calculo
  ON pedido_item(calculo_id)
  WHERE calculo_id IS NOT NULL;
