/**
 * A foto de cada nicho em "O que você procura?", vista do sistema.
 *
 * A Vitrine escolhe sozinha quando ninguém escolhe (`capaDoNicho`, em
 * `apps/vitrine/src/dados/nichos.ts`): o primeiro destaque com foto, na
 * ordem do nome, e sem destaque o primeiro com foto. Esta é a mesma regra,
 * do lado do sistema, para a tela dizer QUAL foto o site está mostrando —
 * "automática" sem o nome do produto não ajuda ninguém a decidir trocar.
 *
 * Só entram como candidatas as peças que o site mostra: ligadas, com foto e
 * naquele nicho.
 */

export interface CandidataCapa {
	readonly modelo_id: string;
	readonly nome: string;
	readonly destaque: boolean;
	readonly foto_url: string;
}

/** As candidatas na ordem do site: pelo nome, como o catálogo da Vitrine. */
export function ordenarCandidatas<T extends CandidataCapa>(lista: readonly T[]): T[] {
	return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** A que o site escolhe sozinho: o primeiro destaque, ou o primeiro de todos. */
export function capaAutomatica<T extends CandidataCapa>(lista: readonly T[]): T | undefined {
	const ordem = ordenarCandidatas(lista);
	return ordem.find(c => c.destaque) ?? ordem[0];
}

export interface CapaNoSite<T extends CandidataCapa> {
	/** A peça cuja foto o site mostra. `undefined`: o nicho não tem peça com foto no site. */
	readonly peca: T | undefined;
	/** Foi escolhida no sistema (e vale)? */
	readonly escolhida: boolean;
	/**
	 * Havia uma escolha, mas a peça saiu do site, perdeu a foto ou mudou de
	 * nicho. O site já voltou ao automático; a tela avisa.
	 */
	readonly escolhaPerdida: boolean;
}

export function capaNoSite<T extends CandidataCapa>(
	escolhidaId: string | null,
	candidatas: readonly T[],
): CapaNoSite<T> {
	const escolhida = escolhidaId ? candidatas.find(c => c.modelo_id === escolhidaId) : undefined;
	if (escolhida) return { peca: escolhida, escolhida: true, escolhaPerdida: false };
	return {
		peca: capaAutomatica(candidatas),
		escolhida: false,
		escolhaPerdida: escolhidaId !== null,
	};
}
