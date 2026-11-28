/**
 * Lista de placas do modo "placas diferentes" da calculadora.
 *
 * Mora aqui, e não dentro do componente, porque o bug que estas funções
 * corrigem só aparece na combinação "restaurar do localStorage + adicionar +
 * editar" — uma sequência que precisa de teste e que não dá para testar
 * dentro de um componente React.
 *
 * Não importa Supabase, React nem Next.
 */

export interface PlacaIndividual {
	id: string;
	/** Texto digitado, não número: o campo aceita vírgula e fica vazio ao apagar. */
	tempoH: string;
	tempoM: string;
	peso: string;
}

export type CampoPlaca = keyof Omit<PlacaIndividual, "id">;

export const PLACA_VAZIA: Omit<PlacaIndividual, "id"> = {
	tempoH: "0",
	tempoM: "0",
	peso: "0",
};

/**
 * Identificador de uma placa nova.
 *
 * Era `pl_${++contador}`, com o contador numa variável de módulo. O contador
 * reinicia a cada carregamento da página, mas as placas gravadas no
 * localStorage voltam com `pl_1`, `pl_2`… — então a primeira placa adicionada
 * depois de recarregar recebia um id que já existia. A partir daí
 * `atualizarPlaca` mudava as duas placas ao mesmo tempo, e o React recebia
 * `key` repetida.
 */
export function novoIdPlaca(): string {
	return globalThis.crypto.randomUUID();
}

export function placaNova(): PlacaIndividual {
	return { id: novoIdPlaca(), ...PLACA_VAZIA };
}

export function adicionarPlaca(placas: readonly PlacaIndividual[]): PlacaIndividual[] {
	return [...placas, placaNova()];
}

/** Remover a última placa deixaria a tela sem nenhuma, então a lista fica como está. */
export function removerPlaca(
	placas: readonly PlacaIndividual[],
	id: string
): PlacaIndividual[] {
	if (placas.length <= 1) return [...placas];
	return placas.filter(p => p.id !== id);
}

export function atualizarPlaca(
	placas: readonly PlacaIndividual[],
	id: string,
	campo: CampoPlaca,
	valor: string
): PlacaIndividual[] {
	return placas.map(p => (p.id === id ? { ...p, [campo]: valor } : p));
}

/**
 * Saneia a lista que veio do localStorage: descarta o que não é placa e
 * reemite o id de quem está sem id ou repetindo o de outra placa.
 *
 * É o que protege de um estado já corrompido pela versão com o contador —
 * trocar o gerador de id não conserta o que foi gravado antes.
 */
export function normalizarPlacas(valor: unknown): PlacaIndividual[] {
	if (!Array.isArray(valor)) return [];

	const vistos = new Set<string>();
	const placas: PlacaIndividual[] = [];

	for (const item of valor) {
		if (typeof item !== "object" || item === null) continue;
		const bruto = item as Partial<PlacaIndividual>;

		const id = typeof bruto.id === "string" ? bruto.id : "";
		placas.push({
			id: id && !vistos.has(id) ? id : novoIdPlaca(),
			tempoH: typeof bruto.tempoH === "string" ? bruto.tempoH : PLACA_VAZIA.tempoH,
			tempoM: typeof bruto.tempoM === "string" ? bruto.tempoM : PLACA_VAZIA.tempoM,
			peso: typeof bruto.peso === "string" ? bruto.peso : PLACA_VAZIA.peso,
		});
		vistos.add(placas.at(-1)!.id);
	}

	return placas;
}
