/**
 * As linhas de acabamento da calculadora: mão de obra, insumos e embalagem.
 *
 * Mora aqui, fora do componente, porque é o que transforma o que o usuário
 * digitou (texto, com vírgula e campo vazio) no que o motor de custo recebe
 * (números por unidade). Essa tradução precisa de teste, e o motor não pode
 * conhecer o formulário.
 *
 * **A seção de acabamento saiu da calculadora em 2026-11-29**, a pedido do
 * usuário: na prática ele preenche peso, tempo e quantidade, e mais quatro
 * blocos de formulário atrapalhavam o uso de todo dia. O motor continua
 * aceitando mão de obra, insumos, embalagem e modelagem (`@/modules/custo`,
 * com testes), e esta tradução fica aqui para quando a tela voltar — é o que
 * transforma o que foi digitado no que o motor recebe.
 *
 * Não importa Supabase, React nem Next.
 */

import type { EtapaMaoDeObra, InsumoUsado } from "@/modules/custo/calcular";

/** Uma etapa escolhida na tela: o tipo cadastrado e quantos minutos leva. */
export interface LinhaEtapa {
	readonly id: string;
	readonly tipoId: string;
	/** Texto digitado — o campo aceita vírgula e fica vazio ao apagar. */
	readonly minutos: string;
}

export interface LinhaInsumo {
	readonly id: string;
	readonly insumoId: string;
	readonly quantidade: string;
}

export interface TipoComValorHora {
	readonly tipo_id: string;
	readonly valor_hora: number;
}

export interface InsumoComCusto {
	readonly insumo_id: string;
	readonly custo_unitario: number;
}

function novoId(): string {
	return globalThis.crypto.randomUUID();
}

export function etapaNova(tipoId = ""): LinhaEtapa {
	return { id: novoId(), tipoId, minutos: "0" };
}

export function insumoNovo(insumoId = ""): LinhaInsumo {
	return { id: novoId(), insumoId, quantidade: "1" };
}

export function adicionar<T extends { id: string }>(linhas: readonly T[], nova: T): T[] {
	return [...linhas, nova];
}

export function remover<T extends { id: string }>(linhas: readonly T[], id: string): T[] {
	return linhas.filter(l => l.id !== id);
}

export function atualizar<T extends { id: string }>(
	linhas: readonly T[],
	id: string,
	campo: keyof Omit<T, "id">,
	valor: string,
): T[] {
	return linhas.map(l => (l.id === id ? { ...l, [campo]: valor } : l));
}

/**
 * Converte as etapas da tela no que o motor espera.
 *
 * Linha sem tipo escolhido é descartada em silêncio: ela existe enquanto o
 * usuário ainda não decidiu, e não deve virar custo zero somado à conta.
 */
export function etapasParaMotor(
	linhas: readonly LinhaEtapa[],
	tipos: readonly TipoComValorHora[],
	ler: (texto: string) => number,
): EtapaMaoDeObra[] {
	const etapas: EtapaMaoDeObra[] = [];
	for (const l of linhas) {
		const tipo = tipos.find(t => t.tipo_id === l.tipoId);
		if (!tipo) continue;
		const minutos = ler(l.minutos);
		if (!(minutos > 0)) continue;
		etapas.push({ minutosPorUnidade: minutos, valorHora: tipo.valor_hora });
	}
	return etapas;
}

export function insumosParaMotor(
	linhas: readonly LinhaInsumo[],
	cadastrados: readonly InsumoComCusto[],
	ler: (texto: string) => number,
): InsumoUsado[] {
	const insumos: InsumoUsado[] = [];
	for (const l of linhas) {
		const cad = cadastrados.find(i => i.insumo_id === l.insumoId);
		if (!cad) continue;
		const qtd = ler(l.quantidade);
		if (!(qtd > 0)) continue;
		insumos.push({ quantidadePorUnidade: qtd, custoUnitario: cad.custo_unitario });
	}
	return insumos;
}

/**
 * Saneia o que veio do localStorage. Mesmo motivo de `normalizarPlacas`: id
 * ausente ou repetido faz `atualizar` mexer em duas linhas ao mesmo tempo.
 */
export function normalizarLinhas<T extends { id: string }>(
	valor: unknown,
	campos: readonly (keyof T)[],
	vazio: Omit<T, "id">,
): T[] {
	if (!Array.isArray(valor)) return [];
	const vistos = new Set<string>();
	const linhas: T[] = [];

	for (const item of valor) {
		if (typeof item !== "object" || item === null) continue;
		const bruto = item as Record<string, unknown>;
		const id = typeof bruto.id === "string" ? bruto.id : "";
		const linha = { ...vazio, id: id && !vistos.has(id) ? id : novoId() } as T;
		for (const campo of campos) {
			if (campo === "id") continue;
			const v = bruto[campo as string];
			if (typeof v === "string") (linha as Record<string, unknown>)[campo as string] = v;
		}
		linhas.push(linha);
		vistos.add(linha.id);
	}

	return linhas;
}
