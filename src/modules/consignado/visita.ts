/**
 * A agenda de visitas às lojas.
 *
 * Loja de consignado não avisa quando acabou o estoque — quem não visita
 * descobre meses depois que a prateleira estava vazia desde março. A
 * frequência é configurada por loja porque elas giram em ritmos muito
 * diferentes, e uma lista que não destaca as atrasadas é uma lista que não
 * serve para decidir o dia.
 *
 * Datas são `YYYY-MM-DD`, comparadas como texto — nesse formato a ordem
 * alfabética é a ordem cronológica, e não há fuso para errar.
 *
 * Não importa Supabase, React nem Next.
 */

export const SITUACOES_VISITA = ["ATRASADA", "HOJE", "EM_DIA", "SEM_AGENDA"] as const;
export type SituacaoVisita = (typeof SITUACOES_VISITA)[number];

export const ROTULO_VISITA: Record<SituacaoVisita, string> = {
	ATRASADA: "Visita atrasada",
	HOJE: "Visitar hoje",
	EM_DIA: "Em dia",
	SEM_AGENDA: "Sem visita marcada",
};

/** Dias entre duas datas ISO, positivo quando a segunda é mais tarde. */
export function diasEntre(de: string, ate: string): number {
	const a = Date.parse(`${de}T00:00:00Z`);
	const b = Date.parse(`${ate}T00:00:00Z`);
	if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
	return Math.round((b - a) / 86_400_000);
}

export function somarDias(data: string, dias: number): string {
	const base = Date.parse(`${data}T00:00:00Z`);
	if (!Number.isFinite(base)) return data;
	return new Date(base + dias * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Quando voltar, pela frequência da loja.
 *
 * Sem frequência cadastrada não há sugestão: inventar uma data faria a lista
 * apontar atraso onde ninguém combinou nada.
 */
export function proximaVisitaSugerida(
	ultimaVisita: string | null,
	frequenciaDias: number | null,
): string | null {
	if (!ultimaVisita || !frequenciaDias || frequenciaDias <= 0) return null;
	return somarDias(ultimaVisita, Math.trunc(frequenciaDias));
}

export function situacaoDaVisita(proximaVisita: string | null, hoje: string): SituacaoVisita {
	if (!proximaVisita) return "SEM_AGENDA";
	if (proximaVisita < hoje) return "ATRASADA";
	if (proximaVisita === hoje) return "HOJE";
	return "EM_DIA";
}

/** Dias de atraso; zero quando não está atrasada. */
export function diasDeAtraso(proximaVisita: string | null, hoje: string): number {
	if (!proximaVisita || proximaVisita >= hoje) return 0;
	return diasEntre(proximaVisita, hoje);
}

export interface LojaNaAgenda {
	readonly revendedorId: string;
	readonly proximaVisita: string | null;
}

export interface LojaOrdenada extends LojaNaAgenda {
	readonly situacao: SituacaoVisita;
	readonly diasDeAtraso: number;
}

/**
 * A ordem da lista de lojas: as atrasadas primeiro, a mais atrasada no topo,
 * e as sem agenda por último — elas não são urgentes, são um cadastro
 * incompleto.
 */
export function ordenarPorVisita(lojas: readonly LojaNaAgenda[], hoje: string): LojaOrdenada[] {
	const peso: Record<SituacaoVisita, number> = {
		ATRASADA: 0,
		HOJE: 1,
		EM_DIA: 2,
		SEM_AGENDA: 3,
	};
	return lojas
		.map(l => ({
			...l,
			situacao: situacaoDaVisita(l.proximaVisita, hoje),
			diasDeAtraso: diasDeAtraso(l.proximaVisita, hoje),
		}))
		.sort((a, b) => {
			if (peso[a.situacao] !== peso[b.situacao]) return peso[a.situacao] - peso[b.situacao];
			if (a.diasDeAtraso !== b.diasDeAtraso) return b.diasDeAtraso - a.diasDeAtraso;
			return (a.proximaVisita ?? "9999-12-31").localeCompare(b.proximaVisita ?? "9999-12-31");
		});
}
