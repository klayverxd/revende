/**
 * A rolagem lateral da esteira.
 *
 * O quadro é mais largo que a tela — oito colunas de 264px não cabem em
 * 1440px — e arrastar um card da primeira para a última exige mover o quadro
 * durante o arrasto. O gesto do Trello: encostar o ponteiro na borda e o
 * quadro anda sozinho.
 *
 * A conta mora aqui, fora do componente, porque é a parte que decide o
 * comportamento e a única que dá para testar sem navegador.
 */

/** A faixa, em px a partir da borda, onde a rolagem automática liga. */
export const ZONA_BORDA = 96;

/**
 * Velocidade máxima, em px por SEGUNDO.
 *
 * Por segundo, e não por quadro: atrelada ao quadro, a rolagem corre 2,4×
 * mais rápido num monitor de 144 Hz do que num de 60 Hz, e engasga junto com
 * a página. Quem usa não tem como saber por que o mesmo gesto anda diferente
 * em duas máquinas.
 *
 * 1100 px/s atravessa um quadro de oito colunas em menos de dois segundos —
 * o tempo que alguém aguenta segurando um card parado na borda.
 */
export const VELOCIDADE_MAX = 1100;

export interface OpcoesBorda {
	zona?: number;
	max?: number;
}

/**
 * A que velocidade rolar, em px por segundo — negativo para a esquerda.
 *
 * A rampa é QUADRÁTICA, não linear. Com rampa linear, entrar um pixel na
 * zona já empurra o quadro visivelmente, e o simples ato de mirar numa coluna
 * perto da borda fazia tudo escorregar debaixo do cursor. Ao quadrado, a
 * metade de fora da zona quase não anda e a aceleração acontece onde a pessoa
 * de fato quer: colada na borda.
 *
 * Fora do trilho a velocidade é máxima — quem passou da borda está pedindo
 * para andar, não para parar.
 */
export function velocidadeDaBorda(
	ponteiroX: number,
	esquerda: number,
	largura: number,
	opcoes: OpcoesBorda = {}
): number {
	const zona = opcoes.zona ?? ZONA_BORDA;
	const max = opcoes.max ?? VELOCIDADE_MAX;
	if (zona <= 0 || largura <= 0) return 0;

	const daEsquerda = ponteiroX - esquerda;
	const daDireita = esquerda + largura - ponteiroX;

	/*
	 * As duas bordas puxam, e o resultado é a SOMA.
	 *
	 * Num trilho largo só uma delas vale por vez e a soma é a própria. Num
	 * trilho estreito — uma coluna só na tela — as zonas se sobrepõem, e
	 * somar faz elas se cancelarem no meio. A alternativa ("ganha a mais
	 * próxima") deixava o quadro andando sozinho com o cursor parado no
	 * centro, que é o pior defeito possível aqui.
	 */
	const puxaEsquerda =
		daEsquerda < zona ? -max * rampa((zona - daEsquerda) / zona) : 0;
	const puxaDireita =
		daDireita < zona ? max * rampa((zona - daDireita) / zona) : 0;

	return puxaEsquerda + puxaDireita;
}

/** 0 na entrada da zona, 1 na borda — e devagar no começo. */
function rampa(proporcao: number): number {
	const p = Math.min(1, Math.max(0, proporcao));
	return p * p;
}

/**
 * O arrasto do ponteiro já andou o bastante para virar rolagem?
 *
 * Sem essa folga, um clique com a mão trêmula vira um arrastão de 2px e o
 * clique se perde — e o clique na parte vazia da coluna é como se recolhe
 * uma coluna. Quatro pixels é o número que separa clicar de arrastar sem
 * exigir firmeza de ninguém.
 */
export const FOLGA_ARRASTO = 4;

export function virouArrasto(dx: number, folga = FOLGA_ARRASTO): boolean {
	return Math.abs(dx) > folga;
}
