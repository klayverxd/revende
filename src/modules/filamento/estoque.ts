/**
 * Regras do controle de filamentos — domínio puro, sem Supabase.
 *
 * Tudo o que a planilha calculava em fórmula mora aqui: a situação de um
 * rolo, a de uma compra, a ordem da prateleira, os indicadores por tipo e por
 * marca, e o consumo por mês.
 *
 * DATAS SÃO TEXTO `YYYY-MM-DD`, e comparadas como texto. É deliberado: as
 * colunas são `DATE`, e `new Date("2026-11-28")` é interpretado como UTC —
 * no fuso do Brasil isso volta um dia e uma compra que vence hoje aparece
 * como atrasada desde ontem. Comparar as strings não tem fuso nenhum.
 */

/* --------------------------------------------------------------- limites --- */

export interface Limites {
	/** Até aqui, vermelho. Padrão da planilha: 200 g. */
	readonly acabando: number;
	/** Até aqui, amarelo. Padrão da planilha: 500 g. */
	readonly medio: number;
}

export const LIMITES_PADRAO: Limites = { acabando: 200, medio: 500 };

/* -------------------------------------------------------- situação do rolo --- */

export const SITUACOES_ROLO = ["ACABANDO", "MEDIO", "OK"] as const;
export type SituacaoRolo = (typeof SITUACOES_ROLO)[number];

export const ROTULO_SITUACAO: Record<SituacaoRolo, string> = {
	ACABANDO: "Acabando",
	MEDIO: "Médio",
	OK: "OK",
};

/**
 * A faixa em que o rolo está. `<=` nos dois cortes, como na planilha: um rolo
 * com exatamente 200 g está acabando, não médio.
 */
export function situacaoRolo(gramas: number, limites: Limites = LIMITES_PADRAO): SituacaoRolo {
	if (gramas <= limites.acabando) return "ACABANDO";
	if (gramas <= limites.medio) return "MEDIO";
	return "OK";
}

/** Quanto da barra preencher: 1 kg é o rolo cheio de referência. */
export function fracaoDoRolo(gramas: number, cheio = 1000): number {
	if (cheio <= 0) return 0;
	return Math.max(0, Math.min(1, gramas / cheio));
}

/* ------------------------------------------------------ situação da compra --- */

export const STATUS_COMPRA = ["COMPRADO", "ENVIADO", "RECEBIDO"] as const;
export type StatusCompra = (typeof STATUS_COMPRA)[number];

export const ROTULO_STATUS_COMPRA: Record<StatusCompra, string> = {
	COMPRADO: "Comprado",
	ENVIADO: "Enviado",
	RECEBIDO: "Recebido",
};

export const SITUACOES_COMPRA = ["RECEBIDO", "ATRASADO", "A_CAMINHO"] as const;
export type SituacaoCompra = (typeof SITUACOES_COMPRA)[number];

export const ROTULO_SITUACAO_COMPRA: Record<SituacaoCompra, string> = {
	RECEBIDO: "Recebido",
	ATRASADO: "Atrasado",
	A_CAMINHO: "A caminho",
};

/**
 * Recebido, atrasado ou a caminho.
 *
 * "Atrasado" não é um status que alguém marca: aparece sozinho quando a
 * previsão passa. Por isso ele é calculado e não guardado — guardado, ficaria
 * errado no dia seguinte.
 */
export function situacaoCompra(
	status: StatusCompra,
	previsao: string | null,
	hoje: string,
): SituacaoCompra {
	if (status === "RECEBIDO") return "RECEBIDO";
	if (previsao !== null && previsao < hoje) return "ATRASADO";
	return "A_CAMINHO";
}

/** Só as não recebidas entram nos números "a caminho". */
export function ehPendente(status: StatusCompra): boolean {
	return status !== "RECEBIDO";
}

/* ------------------------------------------------------------------ ordem --- */

/**
 * O que a ordenação precisa saber de um rolo. Propositalmente mínimo: a
 * função não conhece id, data nem marca-objeto — só as chaves de ordenação.
 */
export interface Ordenavel {
	readonly tipoOrdem: number;
	readonly grupoOrdem: number;
	readonly tomOrdem: number;
	readonly gramas: number;
	readonly marca: string;
}

/**
 * A ordem da prateleira: tipo, grupo de cor, tom (do mais claro ao mais
 * escuro), gramas do maior para o menor e marca em ordem alfabética.
 *
 * É a ordem da planilha, e não é arbitrária: ela põe lado a lado os rolos que
 * se substituem, que é como se procura filamento na hora de imprimir.
 */
export function ordenarRolos<T extends Ordenavel>(rolos: readonly T[]): T[] {
	return [...rolos].sort(
		(a, b) =>
			a.tipoOrdem - b.tipoOrdem ||
			a.grupoOrdem - b.grupoOrdem ||
			a.tomOrdem - b.tomOrdem ||
			b.gramas - a.gramas ||
			a.marca.localeCompare(b.marca, "pt-BR"),
	);
}

/* ------------------------------------------------------------ indicadores --- */

export interface RoloContavel {
	readonly gramas: number;
	readonly tipo: string;
	readonly marca: string;
}

export interface CompraContavel {
	readonly status: StatusCompra;
	readonly tipo: string;
	readonly marca: string;
	readonly rolos: number;
	readonly gramasPorRolo: number;
}

export interface Indicadores {
	rolos: number;
	gramas: number;
	acabando: number;
	medio: number;
	ok: number;
	rolosACaminho: number;
	gramasACaminho: number;
	acabaram: number;
}

function zerado(): Indicadores {
	return {
		rolos: 0,
		gramas: 0,
		acabando: 0,
		medio: 0,
		ok: 0,
		rolosACaminho: 0,
		gramasACaminho: 0,
		acabaram: 0,
	};
}

function somar(
	alvo: Indicadores,
	rolo: RoloContavel,
	limites: Limites,
): void {
	alvo.rolos += 1;
	alvo.gramas += rolo.gramas;
	const s = situacaoRolo(rolo.gramas, limites);
	if (s === "ACABANDO") alvo.acabando += 1;
	else if (s === "MEDIO") alvo.medio += 1;
	else alvo.ok += 1;
}

/**
 * Indicadores agrupados por uma chave do rolo — tipo ou marca.
 *
 * Uma função só para os dois porque as contas são idênticas; separar daria
 * duas implementações para divergir no dia em que um número mudar. A chave
 * `"__total__"` acumula tudo.
 */
export function indicadores<K extends "tipo" | "marca">(
	campo: K,
	ativos: readonly RoloContavel[],
	acabados: readonly RoloContavel[],
	compras: readonly CompraContavel[],
	limites: Limites = LIMITES_PADRAO,
): Map<string, Indicadores> {
	const mapa = new Map<string, Indicadores>();
	const pegar = (chave: string) => {
		let v = mapa.get(chave);
		if (!v) {
			v = zerado();
			mapa.set(chave, v);
		}
		return v;
	};

	for (const r of ativos) {
		somar(pegar(r[campo]), r, limites);
		somar(pegar(TOTAL), r, limites);
	}

	for (const a of acabados) {
		pegar(a[campo]).acabaram += 1;
		pegar(TOTAL).acabaram += 1;
	}

	for (const c of compras) {
		if (!ehPendente(c.status)) continue;
		const gramas = c.rolos * c.gramasPorRolo;
		for (const alvo of [pegar(c[campo]), pegar(TOTAL)]) {
			alvo.rolosACaminho += c.rolos;
			alvo.gramasACaminho += gramas;
		}
	}

	return mapa;
}

export const TOTAL = "__total__";

/* ----------------------------------------------------------- alerta marca --- */

export const ALERTAS_MARCA = ["OK", "ALGUNS", "TODOS", "SEM_ESTOQUE"] as const;
export type AlertaMarca = (typeof ALERTAS_MARCA)[number];

/**
 * O alerta da marca, como na planilha: verde quando nenhum rolo está
 * acabando, amarelo quando alguns estão, vermelho quando **todos** estão, e
 * sem destaque quando a marca não tem rolo nenhum.
 *
 * "Todos acabando" é o que importa de verdade: é a marca que vai sumir da
 * prateleira na semana que vem.
 */
export function alertaMarca(ind: Indicadores): AlertaMarca {
	if (ind.rolos === 0) return "SEM_ESTOQUE";
	if (ind.acabando === 0) return "OK";
	if (ind.acabando === ind.rolos) return "TODOS";
	return "ALGUNS";
}

export function textoAlertaMarca(ind: Indicadores): string {
	switch (alertaMarca(ind)) {
		case "SEM_ESTOQUE":
			return "Sem estoque";
		case "OK":
			return "OK";
		case "TODOS":
			return "Todos acabando";
		default:
			return `${ind.acabando} ${ind.acabando === 1 ? "rolo acabando" : "rolos acabando"}`;
	}
}

/* ------------------------------------------------------------- consumo --- */

export interface Acabado {
	readonly dataFim: string | null;
	readonly tipo: string;
}

export interface MesDeConsumo {
	/** `YYYY-MM`, ou `null` na linha dos registros sem data. */
	mes: string | null;
	rolos: number;
	porTipo: Record<string, number>;
}

/**
 * Quantos rolos acabaram em cada mês, no total e por tipo.
 *
 * Registros sem data viram uma linha própria, no fim — a planilha tem quatro
 * deles, e somá-los a um mês qualquer mentiria no gráfico. Na web a data
 * passou a ser obrigatória na baixa, então esta linha só existe para o que
 * veio da importação.
 */
export function consumoPorMes(acabados: readonly Acabado[]): MesDeConsumo[] {
	const mapa = new Map<string | null, MesDeConsumo>();

	for (const a of acabados) {
		const mes = a.dataFim ? a.dataFim.slice(0, 7) : null;
		let linha = mapa.get(mes);
		if (!linha) {
			linha = { mes, rolos: 0, porTipo: {} };
			mapa.set(mes, linha);
		}
		linha.rolos += 1;
		linha.porTipo[a.tipo] = (linha.porTipo[a.tipo] ?? 0) + 1;
	}

	const comData = [...mapa.values()]
		.filter(l => l.mes !== null)
		.sort((a, b) => (a.mes as string).localeCompare(b.mes as string));
	const semData = mapa.get(null);
	return semData ? [...comData, semData] : comData;
}

/** `2026-11` → `nov/2026`, para o eixo do gráfico. */
const MESES = [
	"jan",
	"fev",
	"mar",
	"abr",
	"mai",
	"jun",
	"jul",
	"ago",
	"set",
	"out",
	"nov",
	"dez",
];

export function rotuloMes(mes: string | null): string {
	if (mes === null) return "Sem data";
	const [ano, m] = mes.split("-");
	const i = Number(m) - 1;
	return `${MESES[i] ?? m}/${ano}`;
}

/* ------------------------------------------------------------ amostra --- */

/**
 * O `background` CSS da amostra de cor.
 *
 * Um rolo dual color ou tricolor não tem "uma cor": a bolinha precisa mostrar
 * as duas (ou três), senão todo multicolor fica igual — era o que acontecia
 * quando a amostra vinha do grupo, e os quatro multicolores apareciam como a
 * mesma bolinha rosa.
 *
 * Recebe as cores em ordem; ignora as vazias. Uma cor vira sólido; duas ou
 * mais, um degradê na diagonal.
 */
export function fundoDaCor(...cores: (string | null | undefined)[]): string {
	const usadas = cores.filter((c): c is string => Boolean(c && c.trim()));
	if (usadas.length === 0) return "transparent";
	if (usadas.length === 1) return usadas[0];
	return `linear-gradient(135deg, ${usadas.join(", ")})`;
}

/** Uma cor só continua sendo cor; mais de uma já é degradê. */
export function ehDegrade(...cores: (string | null | undefined)[]): boolean {
	return cores.filter(c => Boolean(c && c.trim())).length > 1;
}

/* ------------------------------------------------------- próximo número --- */

/**
 * O Nº do próximo rolo. Olha **todos** os números já usados, inclusive os dos
 * rolos que acabaram: o número está escrito na etiqueta do carretel e não é
 * reaproveitado, senão dois rolos diferentes passam a ter a mesma etiqueta no
 * histórico.
 */
export function proximoNumero(usados: readonly number[]): number {
	let maior = 0;
	for (const n of usados) if (Number.isFinite(n) && n > maior) maior = n;
	return maior + 1;
}

/**
 * Quanto sobrou, pesando o rolo inteiro na balança.
 *
 * `null` quando a marca não tem o peso do carretel cadastrado — sem ele a
 * conta não existe, e chutar daria baixa errada no estoque.
 */
export function gramasPelaBalanca(
	pesoTotal: number,
	pesoCarretel: number | null,
): number | null {
	if (pesoCarretel === null) return null;
	return Math.max(0, Math.round(pesoTotal - pesoCarretel));
}
