/**
 * O motor de custo do sistema. Calculadora, venda direta, pedido, orçamento e
 * produto usam daqui — nenhuma tela calcula custo por conta própria.
 */
export {
	calcularCusto,
	custoRepassado,
	lucroPorHoraDeMaquina,
	markupDoPreco,
	normalizarQuantidade,
	precoPorPeca,
	type BaseFalhas,
	type EntradaCusto,
	type MaterialDaPlaca,
	type ModoExtra,
	type ParcelasDeCusto,
	type PlacaDeCusto,
	type PrecoCalculado,
	type ResultadoCusto,
} from "./calcular";

export {
	precosDeCatalogo,
	MARKUP_ATACADO_PADRAO,
	MARKUP_VAREJO_PADRAO,
	QTD_MINIMA_ATACADO_PADRAO,
	type PrecosDeCatalogo,
} from "./preco";

export {
	mensagemWhatsApp,
	montarOrcamento,
	type EntradaOrcamento,
	type LinhaOrcamento,
	type Orcamento,
} from "./orcamento";

/**
 * Sobre o que o percentual de falhas incide, para o sistema inteiro.
 *
 * Decidido pelo usuário em 2026-11-29: **sobre tudo**. Uma impressão que falha
 * perde o filamento, mas perde também as horas de máquina e a energia que já
 * foram gastas — os 5% são a chance de perder o que está em risco, e o que
 * está em risco é a produção inteira da placa.
 *
 * Fica numa constante, e não espalhado pelas telas, porque mudar isto move
 * todo preço do catálogo: tem de mudar num lugar só.
 */
export const BASE_FALHAS = "tudo" as const;
