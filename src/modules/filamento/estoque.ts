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
	/**
	 * O corte da COR, somando todos os rolos dela. Abaixo disso, vale comprar.
	 *
	 * Os dois de cima pintam **um carretel**; este olha a cor inteira. Não é
	 * refinamento do mesmo número, é outra pergunta: "qual rolo está no fim"
	 * (quem está na impressora) contra "qual cor eu preciso pedir" (quem está
	 * na loja). Ver `resumoPorCor`.
	 */
	readonly compra: number;
}

export const LIMITES_PADRAO: Limites = { acabando: 200, medio: 500, compra: 1500 };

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

/* -------------------------------------------------------- resumo por cor --- */

export const SITUACOES_COR = ["COMPRAR", "PEDIDO", "OK"] as const;
export type SituacaoCor = (typeof SITUACOES_COR)[number];

export const ROTULO_SITUACAO_COR: Record<SituacaoCor, string> = {
	COMPRAR: "Comprar",
	PEDIDO: "Já pedido",
	OK: "OK",
};

/** O que a conta por cor precisa de um rolo ATIVO. */
export interface RoloPorCor {
	readonly tipo: string;
	readonly tipoOrdem: number;
	readonly grupo: string;
	readonly grupoOrdem: number;
	readonly fundo: string;
	readonly gramas: number;
	/** Outlet não entra na conta da cor: ver `resumoPorCor`. */
	readonly outlet?: boolean;
}

/** O que a conta por cor precisa de uma compra. */
export interface CompraPorCor {
	readonly tipo: string;
	readonly tipoOrdem: number;
	readonly grupo: string;
	readonly grupoOrdem: number;
	readonly fundo: string;
	readonly status: StatusCompra;
	readonly rolos: number;
	readonly gramasPorRolo: number;
	readonly previsao: string | null;
	/** Compra de outlet: fica fora da conta da cor, como o rolo de outlet. */
	readonly outlet?: boolean;
}

export interface LinhaDeCor {
	/** `tipo|grupo` — estável, serve de `key` e de filtro na tela. */
	readonly chave: string;
	readonly tipo: string;
	readonly grupo: string;
	readonly fundo: string;
	/** Rolos na prateleira e a soma das gramas deles. */
	readonly rolos: number;
	readonly gramas: number;
	readonly rolosACaminho: number;
	readonly gramasACaminho: number;
	/** A previsão mais próxima entre as compras pendentes dessa cor. */
	readonly previsao: string | null;
	/** Prateleira + a caminho. É o que a pessoa tem no horizonte. */
	readonly total: number;
	readonly situacao: SituacaoCor;
}

/** Quem decide se falta é a PRATELEIRA; quem decide se já foi resolvido é o
 *  que vem a caminho. Por isso 1,4 kg na mão com 2 kg vindo é "já pedido", e
 *  não "OK": hoje você está abaixo da sua própria linha, e entrega atrasa. */
function situacaoDaCor(gramas: number, gramasACaminho: number, limite: number): SituacaoCor {
	if (gramas >= limite) return "OK";
	return gramasACaminho > 0 ? "PEDIDO" : "COMPRAR";
}

/**
 * Uma linha por **tipo + grupo de cor**, com a prateleira e o que vem a
 * caminho lado a lado — que é a tabela que não existia e obrigava a abrir
 * estoque e compras em duas abas para decidir uma compra.
 *
 * Agrupa por tipo junto com a cor porque **PLA vermelho e PETG vermelho não
 * se substituem**: somar os dois mostraria 2 kg de "vermelho" para quem está
 * sem nenhum dos dois.
 *
 * Marca de propósito fica de fora do agrupamento: na hora de repor a cor,
 * qualquer marca serve — ela é detalhe da linha, não eixo dela.
 *
 * Uma cor que zerou mas tem compra a caminho **continua aparecendo**. Sumir
 * seria o pior resultado possível: é justamente a cor que você não tem.
 *
 * **Outlet fica de fora** (decisão do usuário, 2026-12-11). É a sobra da
 * troca de cor na fábrica: o laranja de outlet não é o laranja da prateleira,
 * e não se compra de novo. Somar os dois esconderia a falta do laranja de
 * sempre atrás de um rolo que, quando acabar, não tem reposição. O outlet tem
 * a conta dele, em `resumoOutlet`.
 */
export function resumoPorCor(
	ativos: readonly RoloPorCor[],
	compras: readonly CompraPorCor[],
	limites: Limites = LIMITES_PADRAO,
): LinhaDeCor[] {
	interface Acc {
		tipo: string;
		tipoOrdem: number;
		grupo: string;
		grupoOrdem: number;
		fundo: string;
		rolos: number;
		gramas: number;
		rolosACaminho: number;
		gramasACaminho: number;
		previsao: string | null;
	}

	const mapa = new Map<string, Acc>();
	const pegar = (x: {
		tipo: string;
		tipoOrdem: number;
		grupo: string;
		grupoOrdem: number;
		fundo: string;
	}) => {
		const chave = `${x.tipo}|${x.grupo}`;
		let v = mapa.get(chave);
		if (!v) {
			v = {
				tipo: x.tipo,
				tipoOrdem: x.tipoOrdem,
				grupo: x.grupo,
				grupoOrdem: x.grupoOrdem,
				fundo: x.fundo,
				rolos: 0,
				gramas: 0,
				rolosACaminho: 0,
				gramasACaminho: 0,
				previsao: null,
			};
			mapa.set(chave, v);
		}
		return v;
	};

	for (const r of ativos) {
		if (r.outlet) continue;
		const a = pegar(r);
		a.rolos += 1;
		a.gramas += r.gramas;
	}

	for (const c of compras) {
		if (!ehPendente(c.status) || c.outlet) continue;
		const a = pegar(c);
		a.rolosACaminho += c.rolos;
		a.gramasACaminho += c.rolos * c.gramasPorRolo;
		// Datas são texto `YYYY-MM-DD` e comparam como texto — ver o topo do
		// arquivo. A que interessa é a mais próxima: é quando a falta acaba.
		if (c.previsao && (a.previsao === null || c.previsao < a.previsao)) {
			a.previsao = c.previsao;
		}
	}

	const linhas: LinhaDeCor[] = [...mapa.entries()].map(([chave, a]) => ({
		chave,
		tipo: a.tipo,
		grupo: a.grupo,
		fundo: a.fundo,
		rolos: a.rolos,
		gramas: a.gramas,
		rolosACaminho: a.rolosACaminho,
		gramasACaminho: a.gramasACaminho,
		previsao: a.previsao,
		total: a.gramas + a.gramasACaminho,
		situacao: situacaoDaCor(a.gramas, a.gramasACaminho, limites.compra),
	}));

	// O que falta primeiro, e dentro disso o mais magro na frente. O que está
	// OK volta para a ordem da prateleira, que é como se procura filamento.
	const peso: Record<SituacaoCor, number> = { COMPRAR: 0, PEDIDO: 1, OK: 2 };
	const ordemDe = new Map(
		[...mapa.entries()].map(([chave, a]) => [chave, a.tipoOrdem * 10000 + a.grupoOrdem]),
	);
	return linhas.sort((x, y) => {
		if (peso[x.situacao] !== peso[y.situacao]) return peso[x.situacao] - peso[y.situacao];
		if (x.situacao === "OK") {
			return (ordemDe.get(x.chave) ?? 0) - (ordemDe.get(y.chave) ?? 0);
		}
		return x.gramas - y.gramas || (ordemDe.get(x.chave) ?? 0) - (ordemDe.get(y.chave) ?? 0);
	});
}

/* -------------------------------------------------------------- outlet --- */

/** Um rolo de outlet na prateleira, como a lista à parte mostra. */
export interface RoloOutlet {
	readonly numero: number;
	readonly tipoOrdem: number;
	readonly grupoOrdem: number;
	readonly tomOrdem: number;
	readonly gramas: number;
}

export interface CompraOutlet {
	readonly status: StatusCompra;
	readonly rolos: number;
	readonly gramasPorRolo: number;
}

export interface ResumoOutlet<R extends RoloOutlet> {
	/** Na ordem da prateleira: tipo, grupo de cor, tom e Nº. */
	readonly rolos: R[];
	readonly gramas: number;
	/** Compras de outlet que ainda não chegaram — a cor só se sabe na chegada. */
	readonly rolosACaminho: number;
	readonly gramasACaminho: number;
}

/**
 * As cores que não voltam: os rolos de outlet ativos e o outlet a caminho.
 *
 * Fica à parte da conta por cor (`resumoPorCor`) e **nunca pede compra**: não
 * existe "repor" uma cor de outlet. O que a lista faz é lembrar que ela
 * existe — é a cor que mais vale usar antes que acabe, e a que mais some no
 * meio da prateleira.
 */
export function resumoOutlet<R extends RoloOutlet>(
	rolos: readonly R[],
	compras: readonly CompraOutlet[],
): ResumoOutlet<R> {
	const ordenados = [...rolos].sort(
		(a, b) =>
			a.tipoOrdem - b.tipoOrdem ||
			a.grupoOrdem - b.grupoOrdem ||
			a.tomOrdem - b.tomOrdem ||
			a.numero - b.numero,
	);
	const pendentes = compras.filter(c => ehPendente(c.status));
	return {
		rolos: ordenados,
		gramas: rolos.reduce((s, r) => s + r.gramas, 0),
		rolosACaminho: pendentes.reduce((s, c) => s + c.rolos, 0),
		gramasACaminho: pendentes.reduce((s, c) => s + c.rolos * c.gramasPorRolo, 0),
	};
}

/* ------------------------------------------------------------ histórico --- */

/** O que a ordem do histórico precisa saber de um rolo acabado. */
export interface AcabadoOrdenavel {
	/** O dia da baixa, `YYYY-MM-DD`. Só o dia: não tem hora. */
	readonly data_fim: string | null;
	/** A última gravação do rolo. Num rolo acabado, é a própria baixa. */
	readonly updated_at: string | null;
}

/**
 * O histórico, do último rolo que acabou para o primeiro.
 *
 * O dia da baixa sozinho não basta: é uma data sem hora, e cinco rolos que
 * acabam no mesmo dia empatam. Sem desempate eles ficavam na ordem em que o
 * banco devolvia as linhas, que é a ordem física da tabela e muda a cada
 * gravação — o último rolo baixado aparecia no meio do dia. A hora vem do
 * `updated_at`, porque depois da baixa ninguém mais grava num rolo acabado
 * (reabrir o devolve ao estoque). Sem data vai para o fim.
 */
export function ordenarAcabados<T extends AcabadoOrdenavel>(rolos: readonly T[]): T[] {
	const instante = (r: AcabadoOrdenavel) => {
		const ms = r.updated_at ? Date.parse(r.updated_at) : Number.NaN;
		return Number.isFinite(ms) ? ms : 0;
	};
	return [...rolos].sort(
		(a, b) =>
			(b.data_fim ?? "").localeCompare(a.data_fim ?? "") || instante(b) - instante(a),
	);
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
