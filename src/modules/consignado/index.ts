/**
 * O consignado centrado na LOJA.
 *
 * O modelo antigo era centrado no envio: toda conferência pertencia a um
 * envio, e devolver uma peça exigia dizer de qual envio ela tinha vindo.
 * Aqui a loja tem um livro de movimentações, e o saldo é a soma dele.
 *
 * Nada neste diretório conhece Supabase, React ou Next.
 */

export {
	afetaEstoqueDeCasa,
	deltaDoTipo,
	exigeMotivo,
	movimentosAteData,
	movimentosDepoisDe,
	resumoDaLoja,
	resumoPorTipo,
	ROTULO_MOVIMENTO,
	saldoDoModelo,
	saldoPorModelo,
	SINAL,
	TIPOS_MOVIMENTO,
	valorParado,
	type Movimento,
	type ResumoDaLoja,
	type ResumoPorTipo,
	type TipoMovimento,
	type ValorParado,
} from "./saldo";

export {
	conferirContagem,
	conferirLinha,
	conferirSaldoInicial,
	MENSAGEM_PROBLEMA,
	movimentosDaConferencia,
	movimentosDoSaldoInicial,
	type LinhaConferida,
	type LinhaContagem,
	type MovimentoGerado,
	type ProblemaConferencia,
	type ResultadoConferencia,
	type ResultadoSaldoInicial,
} from "./conferencia";

export {
	precoDoPeriodoAberto,
	precoVigente,
	proximaVigencia,
	REGRA_PADRAO,
	REGRAS_SEM_CONTAGEM,
	ROTULO_REGRA,
	vigenciaEm,
	type PrecoDoPeriodoAberto,
	type RegraSemContagem,
	type Vigencia,
} from "./vigencia";

export {
	avisoDeComissaoFixa,
	divergenciaDePix,
	montarAcerto,
	QUEM_RECEBE,
	ROTULO_QUEM_RECEBE,
	type ConfigAcerto,
	type DivergenciaPix,
	type ItemVendido,
	type QuemRecebe,
	type ResultadoAcerto,
} from "./acerto";

export {
	diasDeAtraso,
	diasEntre,
	ordenarPorVisita,
	proximaVisitaSugerida,
	ROTULO_VISITA,
	SITUACOES_VISITA,
	situacaoDaVisita,
	somarDias,
	type LojaNaAgenda,
	type LojaOrdenada,
	type SituacaoVisita,
} from "./visita";
