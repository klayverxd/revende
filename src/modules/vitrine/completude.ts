/**
 * O que falta num produto — domínio puro, sem Supabase, React ou Next.
 *
 * Existe por causa da carga em lote: o produto entra com nome e preço, e todo
 * o resto é preenchido depois, no sistema. Sem alguém dizendo o que falta,
 * "depois" vira "nunca" — a lista de produtos não tem nada de vermelho, e um
 * produto pela metade parece igual a um produto pronto.
 *
 * A regra existia dentro de `ProdutosVitrineView`, via quatro campos e saiu de
 * lá por dois motivos:
 *
 * 1. **Olhava o lado errado.** O filtro "a completar" só considerava produto
 *    `vitrine_visivel`. Mas a carga em lote produz o oposto — dezenas de
 *    produtos FORA do site esperando foto —, então justamente os que precisam
 *    de atenção eram os únicos que o filtro não mostrava.
 * 2. **Não dava para reusar.** A tela de produtos, que é onde se cai depois da
 *    carga, não tinha como chamar uma função declarada dentro de um componente.
 *
 * Não entra aqui o `slug`: ele é gerado sozinho no primeiro salvamento e ao
 * ligar o produto no site, então não é coisa que alguém preencha.
 */

/* ------------------------------------------------------------ gravidade --- */

/**
 * Três níveis, e a diferença entre eles não é de intensidade — é de quem sofre.
 *
 * - `IMPEDE`    o produto não aparece no site, ou aparece quebrado.
 * - `PREJUDICA` aparece, mas vende menos: o cliente não acha ou não decide.
 * - `INTERNO`   o site não liga; quem liga é você, porque sem isso não há margem.
 */
export const GRAVIDADES = ["IMPEDE", "PREJUDICA", "INTERNO"] as const;

export type Gravidade = (typeof GRAVIDADES)[number];

export const ROTULO_GRAVIDADE: Record<Gravidade, string> = {
	IMPEDE: "Impede de ir ao ar",
	PREJUDICA: "Vende menos assim",
	INTERNO: "Falta para você",
};

export interface Falta {
	/** Nome do campo, para teste e para ancorar o foco no formulário. */
	campo: string;
	/** Texto curto, do jeito que cabe numa linha de tabela. */
	rotulo: string;
	/** Frase que explica a consequência — o "e daí?" de quem está lendo. */
	porque: string;
	gravidade: Gravidade;
}

/**
 * O recorte de produto que esta regra precisa.
 *
 * Declarado aqui, e não importado de `@/lib/queries/vitrine`, porque módulo não
 * depende de camada de I/O. `ProdutoVitrine` satisfaz esta forma por estrutura;
 * há teste de tipo que garante isso.
 */
export interface ProdutoParaCompletude {
	foto_url: string | null;
	preco: number | null;
	precoPromo: number | null;
	categoria_id: string | null;
	descricao_site: string | null;
	prazo_producao: string | null;
	medidas: string | null;
	tags: readonly string[];
	/** `custo_producao` do modelo. `null` ou zero = nunca foi calculado. */
	custo: number | null;
	vitrine_visivel: boolean;
}

/* --------------------------------------------------------------- faltas --- */

function vazio(v: string | null | undefined): boolean {
	return v === null || v === undefined || v.trim() === "";
}

/**
 * Tudo o que falta neste produto, do mais grave para o menos.
 *
 * Lista vazia = o produto está completo. A ordem é estável: é ela que a tela
 * mostra, e uma lista que muda de ordem a cada render é impossível de reler.
 */
export function faltasDoProduto(p: ProdutoParaCompletude): Falta[] {
	const faltas: Falta[] = [];

	// --- impede ---------------------------------------------------------

	// A foto é a primeira: produto sem foto no site é pior que produto nenhum,
	// e é por isso que a carga em lote entra inteira com o site desligado.
	if (vazio(p.foto_url)) {
		faltas.push({
			campo: "foto",
			rotulo: "sem foto",
			porque: "O cartão fica com o desenho genérico, e ninguém compra o que não viu.",
			gravidade: "IMPEDE",
		});
	}

	if (p.categoria_id === null) {
		faltas.push({
			campo: "categoria",
			rotulo: "sem categoria",
			porque: "Não aparece em menu nenhum — só quem buscar pelo nome encontra.",
			gravidade: "IMPEDE",
		});
	}

	// --- prejudica ------------------------------------------------------

	// Sem preço o produto vai ao ar SOB CONSULTA (migration 040): aparece,
	// mas quem quer comprar precisa perguntar o valor antes de decidir.
	if (p.preco === null && p.precoPromo === null) {
		faltas.push({
			campo: "preco",
			rotulo: "sem preço",
			porque: "Aparece como sob consulta: o cliente precisa perguntar o valor antes de decidir.",
			gravidade: "PREJUDICA",
		});
	}

	if (vazio(p.descricao_site)) {
		faltas.push({
			campo: "descricao_site",
			rotulo: "sem descrição",
			porque: "A ficha abre vazia, e a busca do site procura também na descrição.",
			gravidade: "PREJUDICA",
		});
	}

	if (p.tags.length === 0) {
		faltas.push({
			campo: "tags",
			rotulo: "sem ocasião nem tema",
			porque: "Nenhum filtro e nenhuma seção sazonal da home pegam este produto.",
			gravidade: "PREJUDICA",
		});
	}

	if (vazio(p.medidas)) {
		faltas.push({
			campo: "medidas",
			rotulo: "sem medidas",
			porque: "Tamanho é a pergunta que vem logo depois do preço.",
			gravidade: "PREJUDICA",
		});
	}

	if (vazio(p.prazo_producao)) {
		faltas.push({
			campo: "prazo_producao",
			rotulo: "sem prazo",
			porque: "O selo diz o estado da entrega, mas não diz em quantos dias.",
			gravidade: "PREJUDICA",
		});
	}

	// --- interno --------------------------------------------------------

	// Zero conta como ausente de propósito: é o que o cadastro grava quando
	// ninguém calculou nada, e um produto que custa R$ 0,00 não existe.
	if (p.custo === null || p.custo <= 0) {
		faltas.push({
			campo: "custo",
			rotulo: "sem custo",
			porque: "Sem custo não há margem: o preço pode estar abaixo do que a peça custa.",
			gravidade: "INTERNO",
		});
	}

	return faltas;
}

/** Nenhuma falta que `IMPEDE` — o produto pode ser ligado no site hoje. */
export function prontoParaOSite(p: ProdutoParaCompletude): boolean {
	return !faltasDoProduto(p).some(f => f.gravidade === "IMPEDE");
}

/* ------------------------------------------------------------- urgência --- */

export const URGENCIAS = ["NO_AR_QUEBRADO", "QUASE_LA", "A_COMPLETAR", "SO_INTERNO", "PRONTO"] as const;

export type Urgencia = (typeof URGENCIAS)[number];

export const ROTULO_URGENCIA: Record<Urgencia, string> = {
	NO_AR_QUEBRADO: "No site, incompleto",
	QUASE_LA: "Pronto para ligar",
	A_COMPLETAR: "A completar",
	SO_INTERNO: "Falta o custo",
	/** Completo **e** no site. Completo e desligado é `QUASE_LA`. */
	PRONTO: "No site, completo",
};

/**
 * Em que fila este produto está.
 *
 * A ordem é a do trabalho, não a do dano: o pior caso é o produto que **já
 * está no site** com falta que impede, porque o cliente está vendo aquilo
 * agora. Depois vem o que está pronto para ser ligado — esse é um clique de
 * distância do faturamento, e some no meio da lista se ninguém o separar.
 */
export function urgenciaDoProduto(p: ProdutoParaCompletude): Urgencia {
	const faltas = faltasDoProduto(p);
	const impede = faltas.some(f => f.gravidade === "IMPEDE");
	const prejudica = faltas.some(f => f.gravidade === "PREJUDICA");

	// Já está no site e falta o essencial: o cliente está vendo isso agora.
	if (p.vitrine_visivel && impede) return "NO_AR_QUEBRADO";

	// Fora do site, mas nada o impede: é um clique. Vem ANTES de checar se a
	// lista está vazia, de propósito — produto completo e desligado não tem
	// nada de errado para chamar atenção, e por isso é o que mais some.
	if (!p.vitrine_visivel && !impede) return "QUASE_LA";

	if (faltas.length === 0) return "PRONTO";
	if (impede || prejudica) return "A_COMPLETAR";
	return "SO_INTERNO";
}

const PESO: Record<Urgencia, number> = {
	NO_AR_QUEBRADO: 0,
	QUASE_LA: 1,
	A_COMPLETAR: 2,
	SO_INTERNO: 3,
	PRONTO: 4,
};

/** Menor primeiro. Para ordenar a lista pela fila acima. */
export function pesoDaUrgencia(u: Urgencia): number {
	return PESO[u];
}

/* --------------------------------------------------------------- resumo --- */

export interface ResumoCompletude {
	/** Está no site e tem falta que impede: o cliente vê isso agora. */
	noArQuebrado: number;
	/** Fora do site e sem nada que impeça: é um clique. */
	quaseLa: number;
	/** Fora do site, ainda falta o essencial. */
	aCompletar: number;
	/** Só falta o custo — o site não liga, a margem sim. */
	soInterno: number;
	pronto: number;
	total: number;
}

export function resumoDeCompletude(produtos: readonly ProdutoParaCompletude[]): ResumoCompletude {
	const r: ResumoCompletude = {
		noArQuebrado: 0,
		quaseLa: 0,
		aCompletar: 0,
		soInterno: 0,
		pronto: 0,
		total: produtos.length,
	};
	for (const p of produtos) {
		const u = urgenciaDoProduto(p);
		if (u === "NO_AR_QUEBRADO") r.noArQuebrado++;
		else if (u === "QUASE_LA") r.quaseLa++;
		else if (u === "A_COMPLETAR") r.aCompletar++;
		else if (u === "SO_INTERNO") r.soInterno++;
		else r.pronto++;
	}
	return r;
}
