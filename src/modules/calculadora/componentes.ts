import { parseNum } from "@/lib/format";
import type { InsumoUsado } from "@/modules/custo/calcular";

/**
 * Os componentes de uma peça: o que entra nela e não sai da impressora.
 *
 * Um chaveiro impresso quase nunca é só o plástico — tem argola, embalagem,
 * adesivo, às vezes uma tag NFC. Cada um é barato e, somados, mudam o preço:
 * R$0,35 de argola numa peça de R$0,86 de impressão é 40% de custo a mais.
 * Fora da conta, essa diferença some dentro da margem e ninguém percebe.
 *
 * **Eles entram ANTES da margem, de propósito.** São parte da peça, não um
 * repasse: comprar, guardar e montar cada argola dá trabalho, e é a margem
 * que paga esse trabalho. É o contrário do "custo extra do lote", que é
 * repassado — some no preço e não muda o lucro.
 *
 * Mora aqui, e não dentro do componente React, pela mesma razão das placas:
 * a lista vem do localStorage, é editada linha a linha, e isso precisa de
 * teste. Não importa Supabase, React nem Next.
 */

export interface ComponentePeca {
	id: string;
	/** O item do cadastro de insumos, quando veio de lá. Vazio = digitado. */
	insumoId: string;
	nome: string;
	/**
	 * Texto digitado, não número — o campo aceita vírgula e fica vazio
	 * enquanto a pessoa apaga para redigitar.
	 */
	qtd: string;
	valor: string;
}

export type CampoComponente = keyof Omit<ComponentePeca, "id">;

export const COMPONENTE_VAZIO: Omit<ComponentePeca, "id"> = {
	insumoId: "",
	nome: "",
	qtd: "1",
	valor: "0",
};

export function novoIdComponente(): string {
	return globalThis.crypto.randomUUID();
}

export function componenteNovo(): ComponentePeca {
	return { id: novoIdComponente(), ...COMPONENTE_VAZIO };
}

export function adicionarComponente(
	lista: readonly ComponentePeca[],
): ComponentePeca[] {
	return [...lista, componenteNovo()];
}

/**
 * Remover o último componente é válido — ao contrário das placas, uma peça
 * sem componente nenhum é o caso comum (um vaso é só plástico).
 */
export function removerComponente(
	lista: readonly ComponentePeca[],
	id: string,
): ComponentePeca[] {
	return lista.filter(c => c.id !== id);
}

export function atualizarComponente(
	lista: readonly ComponentePeca[],
	id: string,
	campo: CampoComponente,
	valor: string,
): ComponentePeca[] {
	return lista.map(c => (c.id === id ? { ...c, [campo]: valor } : c));
}

/**
 * Saneia a lista que voltou do localStorage: descarta o que não é
 * componente e reemite id ausente ou repetido.
 *
 * Id repetido é o bug que já custou caro nas placas: a partir dele, editar
 * uma linha edita duas, e o React recebe `key` duplicada.
 */
export function normalizarComponentes(valor: unknown): ComponentePeca[] {
	if (!Array.isArray(valor)) return [];

	const vistos = new Set<string>();
	const lista: ComponentePeca[] = [];

	for (const item of valor) {
		if (typeof item !== "object" || item === null) continue;
		const bruto = item as Partial<ComponentePeca>;
		const id = typeof bruto.id === "string" ? bruto.id : "";
		const texto = (v: unknown, padrao: string) =>
			typeof v === "string" ? v : padrao;

		lista.push({
			id: id && !vistos.has(id) ? id : novoIdComponente(),
			insumoId: texto(bruto.insumoId, COMPONENTE_VAZIO.insumoId),
			nome: texto(bruto.nome, COMPONENTE_VAZIO.nome),
			qtd: texto(bruto.qtd, COMPONENTE_VAZIO.qtd),
			valor: texto(bruto.valor, COMPONENTE_VAZIO.valor),
		});
		vistos.add(lista.at(-1)!.id);
	}

	return lista;
}

/**
 * O que o motor de custo precisa receber.
 *
 * Linha zerada é descartada em vez de somar zero: ela existe na tela porque
 * alguém clicou em "adicionar" e ainda não preencheu, e uma linha em branco
 * não é um componente da peça.
 */
export function paraInsumos(lista: readonly ComponentePeca[]): InsumoUsado[] {
	const insumos: InsumoUsado[] = [];
	for (const c of lista) {
		const quantidadePorUnidade = parseNum(c.qtd);
		const custoUnitario = parseNum(c.valor);
		if (quantidadePorUnidade <= 0 || custoUnitario <= 0) continue;
		insumos.push({ quantidadePorUnidade, custoUnitario });
	}
	return insumos;
}

/** Quanto os componentes somam em UMA peça. */
export function totalPorPeca(lista: readonly ComponentePeca[]): number {
	return paraInsumos(lista).reduce(
		(acc, i) => acc + i.quantidadePorUnidade * i.custoUnitario,
		0,
	);
}

/** Quantas linhas estão de fato valendo — para a tela não contar as vazias. */
export function quantosValem(lista: readonly ComponentePeca[]): number {
	return paraInsumos(lista).length;
}
