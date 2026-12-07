/**
 * Lista de placas do modo "placas diferentes" da calculadora.
 *
 * Mora aqui, e não dentro do componente, porque o bug que estas funções
 * corrigem só aparece na combinação "restaurar do localStorage + adicionar +
 * editar" — uma sequência que precisa de teste e que não dá para testar
 * dentro de um componente React.
 *
 * Também é aqui que a placa vira entrada do motor de custo. Cada placa tem a
 * SUA matéria-prima: um suporte com a base em PETG e o enfeite em PLA Silk
 * são duas placas com dois preços por kg, e somar o peso das duas no preço
 * de uma só errava o custo para o lado que ninguém percebe.
 *
 * Não importa Supabase, React nem Next.
 */

import { arredondar, parseNum } from "@/lib/format";
import { normalizarQuantidade, type PlacaDeCusto } from "@/modules/custo/calcular";

export interface PlacaIndividual {
	id: string;
	/** Texto digitado, não número: o campo aceita vírgula e fica vazio ao apagar. */
	tempoH: string;
	tempoM: string;
	peso: string;
	/**
	 * A matéria-prima desta placa. Vazio só quando não há nenhuma cadastrada;
	 * aí o custo do material sai zero, como saía antes.
	 */
	materiaId: string;
}

export type CampoPlaca = keyof Omit<PlacaIndividual, "id">;

export const PLACA_VAZIA: Omit<PlacaIndividual, "id" | "materiaId"> = {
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

export function placaNova(materiaId = ""): PlacaIndividual {
	return { id: novoIdPlaca(), ...PLACA_VAZIA, materiaId };
}

/**
 * A placa nova vem com a matéria-prima da ÚLTIMA placa, não a padrão.
 *
 * Quem acrescenta placa está montando o mesmo projeto: se a placa de cima é
 * PETG, a próxima quase sempre também é. Voltar à padrão a cada placa
 * obrigaria a trocar o material em todas elas num projeto inteiro em PETG —
 * e a placa que fica com o material errado é justamente a que ninguém olha.
 */
export function adicionarPlaca(placas: readonly PlacaIndividual[]): PlacaIndividual[] {
	return [...placas, placaNova(placas.at(-1)?.materiaId ?? "")];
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

export interface OpcoesNormalizar {
	/**
	 * A matéria-prima de quem não tem uma válida. Uma placa salva antes de
	 * existir material por placa não tem `materiaId` — e era calculada com a
	 * matéria-prima da tela, então é ela que entra aqui para o custo não mudar.
	 */
	readonly materiaReserva?: string;
	/** As que existem hoje. Material desativado depois de salvo vira a reserva. */
	readonly materiasValidas?: readonly string[];
}

/**
 * Saneia a lista que veio do localStorage: descarta o que não é placa e
 * reemite o id de quem está sem id ou repetindo o de outra placa.
 *
 * É o que protege de um estado já corrompido pela versão com o contador —
 * trocar o gerador de id não conserta o que foi gravado antes.
 */
export function normalizarPlacas(
	valor: unknown,
	opcoes: OpcoesNormalizar = {}
): PlacaIndividual[] {
	if (!Array.isArray(valor)) return [];

	const reserva = opcoes.materiaReserva ?? "";
	const validas = opcoes.materiasValidas ? new Set(opcoes.materiasValidas) : null;
	const vistos = new Set<string>();
	const placas: PlacaIndividual[] = [];

	for (const item of valor) {
		if (typeof item !== "object" || item === null) continue;
		const bruto = item as Partial<PlacaIndividual>;

		const id = typeof bruto.id === "string" ? bruto.id : "";
		const materia = typeof bruto.materiaId === "string" ? bruto.materiaId : "";
		const materiaValida = materia !== "" && (validas === null || validas.has(materia));
		placas.push({
			id: id && !vistos.has(id) ? id : novoIdPlaca(),
			tempoH: typeof bruto.tempoH === "string" ? bruto.tempoH : PLACA_VAZIA.tempoH,
			tempoM: typeof bruto.tempoM === "string" ? bruto.tempoM : PLACA_VAZIA.tempoM,
			peso: typeof bruto.peso === "string" ? bruto.peso : PLACA_VAZIA.peso,
			materiaId: materiaValida ? materia : reserva,
		});
		vistos.add(placas.at(-1)!.id);
	}

	return placas;
}

/* ------------------------------------------------------ matéria-prima --- */

/** O que a calculadora precisa saber de uma matéria-prima do cadastro. */
export interface MateriaCadastrada {
	readonly materia_prima_id: string;
	readonly nome: string;
	readonly preco_por_unidade: number;
	/** A unidade em que ela é COMPRADA: kg, litro, metro, unidade. */
	readonly unidade_medida: string;
}

/** Como o material é medido no fatiador: kg vira gramas, litro vira ml. */
export function medidaDoMaterial(unidade: string | undefined): { rotulo: string; sufixo: string } {
	if (unidade === "kg") return { rotulo: "Peso", sufixo: "g" };
	if (unidade === "litro") return { rotulo: "Volume", sufixo: "ml" };
	if (unidade === "metro") return { rotulo: "Comprimento", sufixo: "m" };
	return { rotulo: "Quantidade", sufixo: "un" };
}

/**
 * A matéria-prima de uma placa, com a reserva quando o id não existe mais.
 *
 * `undefined` só quando não há matéria-prima nenhuma — e então a placa custa
 * zero de material, que é o que a tela sempre fez sem cadastro.
 */
export function materiaDaPlaca<M extends MateriaCadastrada>(
	placa: Pick<PlacaIndividual, "materiaId">,
	materias: readonly M[],
	reservaId: string
): M | undefined {
	return (
		materias.find(m => m.materia_prima_id === placa.materiaId) ??
		materias.find(m => m.materia_prima_id === reservaId)
	);
}

/**
 * As placas como o motor de custo as recebe: horas e o material de CADA uma,
 * já convertido para a unidade em que o material é cobrado.
 *
 * O motor sempre aceitou material por placa (`PlacaDeCusto.materiais`). O
 * que faltava era a tela mandar o preço de cada placa, em vez do mesmo preço
 * para todas.
 */
export function placasParaCusto(
	placas: readonly PlacaIndividual[],
	materias: readonly MateriaCadastrada[],
	reservaId: string
): PlacaDeCusto[] {
	return placas.map(p => {
		const m = materiaDaPlaca(p, materias, reservaId);
		return {
			horas: parseNum(p.tempoH) + parseNum(p.tempoM) / 60,
			materiais: [
				{
					quantidade: normalizarQuantidade(parseNum(p.peso), m?.unidade_medida),
					precoPorUnidade: m?.preco_por_unidade ?? 0,
				},
			],
		};
	});
}

/** Quanto de uma matéria-prima o lote leva, somadas todas as placas dela. */
export interface MateriaNoLote {
	readonly materia: MateriaCadastrada;
	/** Como foi digitado, na unidade de quem pesa: g, ml, m, un. */
	readonly digitada: number;
	/** Na unidade em que o material é cobrado (kg, litro…) — a do snapshot. */
	readonly cobrada: number;
	/** O sufixo de `digitada`. */
	readonly sufixo: string;
}

/**
 * Uma linha por matéria-prima, na ordem em que aparecem nas placas.
 *
 * Duas placas de PLA, mesmo separadas por uma de PETG, são UMA linha: o
 * snapshot e a mensagem respondem "quanto de cada material", não "o que tem
 * em cada placa" — é o que se confere contra o rolo.
 */
export function materiasDoLote(
	placas: readonly PlacaIndividual[],
	materias: readonly MateriaCadastrada[],
	reservaId: string
): MateriaNoLote[] {
	const porId = new Map<string, { materia: MateriaCadastrada; digitada: number }>();
	for (const p of placas) {
		const m = materiaDaPlaca(p, materias, reservaId);
		if (!m) continue;
		const atual = porId.get(m.materia_prima_id) ?? { materia: m, digitada: 0 };
		atual.digitada += Math.max(0, parseNum(p.peso));
		porId.set(m.materia_prima_id, atual);
	}
	return [...porId.values()].map(({ materia, digitada }) => ({
		materia,
		digitada,
		cobrada: normalizarQuantidade(digitada, materia.unidade_medida),
		sufixo: medidaDoMaterial(materia.unidade_medida).sufixo,
	}));
}

/**
 * O peso do lote inteiro — só quando todas as placas pesam na mesma unidade.
 *
 * Somar 120 g de PLA com 30 ml de resina não dá 150 de coisa nenhuma. Com
 * unidades misturadas não há total: cada material diz o seu.
 */
export function pesoDoLote(
	lote: readonly MateriaNoLote[]
): { quantidade: number; sufixo: string } | null {
	if (lote.length === 0) return null;
	const sufixo = lote[0].sufixo;
	if (lote.some(m => m.sufixo !== sufixo)) return null;
	return { quantidade: lote.reduce((acc, m) => acc + m.digitada, 0), sufixo };
}

/* -------------------------------------------------- reabrir um cálculo --- */

/** Uma linha de `calculo_custo.materias_primas`: quantidade na unidade cobrada. */
export interface MateriaDoSnapshot {
	readonly materia_prima_id: string;
	readonly quantidade: number;
}

/**
 * Reabre na calculadora um cálculo que usou mais de uma matéria-prima.
 *
 * O snapshot guarda o tempo TOTAL e quanto de cada material — não guarda
 * como as placas eram divididas. Então volta uma placa por material, e o
 * tempo inteiro fica na primeira: o custo reproduz o gravado (energia e
 * depreciação dependem do tempo total, o material de cada quantidade), e a
 * placa com 0 h deixa à vista que a divisão do tempo não foi guardada, em vez
 * de inventar uma.
 */
export function placasDoSnapshot(
	lista: readonly MateriaDoSnapshot[],
	tempoTotalMin: number,
	materias: readonly MateriaCadastrada[]
): PlacaIndividual[] {
	// Arredonda o total antes de separar: 59,6 min viraria "0 h 60 min".
	const minutos = Math.max(0, Math.round(tempoTotalMin));
	return lista.map((item, idx) => {
		const unidade = materias.find(m => m.materia_prima_id === item.materia_prima_id)?.unidade_medida;
		const digitada =
			unidade === "kg" || unidade === "litro" ? item.quantidade * 1000 : item.quantidade;
		return {
			id: novoIdPlaca(),
			tempoH: idx === 0 ? String(Math.floor(minutos / 60)) : "0",
			tempoM: idx === 0 ? String(minutos % 60) : "0",
			peso: String(arredondar(digitada, 4)),
			materiaId: item.materia_prima_id,
		};
	});
}
