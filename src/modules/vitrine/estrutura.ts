/**
 * Regras da estrutura do site de vendas — domínio puro, sem Supabase.
 *
 * É o que o sistema e a Vitrine precisam concordar: quais são os estados de
 * entrega, quais temas sazonais existem, como um nome vira um pedaço de URL
 * e como uma lista é reordenada sem renumerar tudo.
 *
 * A lista de `Disponibilidade` aqui tem de ser idêntica à do CHECK
 * `modelo_disponibilidade_check` (migration 025) e à de
 * `apps/vitrine/src/dados/loja.ts`. Há teste que confere as três.
 */

/* ------------------------------------------------------- disponibilidade --- */

export const DISPONIBILIDADES = ["PRONTA_ENTREGA", "EM_PRODUCAO", "SOB_ENCOMENDA"] as const;

export type Disponibilidade = (typeof DISPONIBILIDADES)[number];

/**
 * Não existe "esgotado" e isso é regra de negócio, não falta de estado: numa
 * produção sob demanda o que acabou volta a ser feito. O que muda é o prazo.
 */
export const ROTULO_DISPONIBILIDADE: Record<Disponibilidade, string> = {
	PRONTA_ENTREGA: "Pronta entrega",
	EM_PRODUCAO: "Em produção",
	SOB_ENCOMENDA: "Sob encomenda",
};

export const EXPLICA_DISPONIBILIDADE: Record<Disponibilidade, string> = {
	PRONTA_ENTREGA: "Já impresso e embalado aqui. Sai hoje.",
	EM_PRODUCAO: "Está na impressora agora. Poucos dias até sair.",
	SOB_ENCOMENDA: "Feito depois do pedido, do jeito que o cliente pedir.",
};

export function ehDisponibilidade(v: unknown): v is Disponibilidade {
	return typeof v === "string" && (DISPONIBILIDADES as readonly string[]).includes(v);
}

/* ---------------------------------------------------------------- temas --- */

/**
 * O tema da capa de uma seção: uma cor e um desenho, nada mais.
 *
 * Nasceu só sazonal (o nome ficou); desde a migration 042 inclui os nichos,
 * porque o usuário quis um tema para cada seção da página inicial
 * (2026-12-20). A lista é a mesma do CHECK do banco e de
 * `apps/vitrine/src/dados/tema.ts` — há teste que confere as três.
 */
export const TEMAS_SAZONAIS = [
	"neutro",
	"natal",
	"professores",
	"religioso",
	"sacramentos",
	"confeitaria",
	"negocios",
	"personalizado",
	"antiestresse",
	"utilidades",
] as const;

export type TemaSazonal = (typeof TEMAS_SAZONAIS)[number];

export const ROTULO_TEMA: Record<TemaSazonal, string> = {
	neutro: "Azul da marca",
	natal: "Natal",
	professores: "Escola e professores",
	religioso: "Religioso",
	sacramentos: "Batizado e comunhão",
	confeitaria: "Confeitaria",
	negocios: "Brindes para empresas",
	personalizado: "Personalizados",
	antiestresse: "Sensorial",
	utilidades: "Utilidades",
};

export function ehTemaSazonal(v: unknown): v is TemaSazonal {
	return typeof v === "string" && (TEMAS_SAZONAIS as readonly string[]).includes(v);
}

/* ------------------------------------------------------------------ tags --- */

export const TIPOS_TAG = ["OCASIAO", "TEMA"] as const;

export type TipoTag = (typeof TIPOS_TAG)[number];

export const ROTULO_TIPO_TAG: Record<TipoTag, string> = {
	OCASIAO: "Ocasião",
	TEMA: "Tema",
};

/* ------------------------------------------------------------------ slug --- */

/**
 * Transforma um nome no pedaço de URL correspondente.
 *
 * O banco valida o formato com um CHECK (`^[a-z0-9]+(-[a-z0-9]+)*$`), então
 * esta função precisa produzir exatamente isso ou a gravação falha com erro
 * de Postgres na cara do usuário. Casos que já quebraram um site antes:
 * acento ("decoração"), "&", emoji, hífen no começo e dois hífens seguidos.
 */
export function paraSlug(texto: string): string {
	return texto
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "")
		.slice(0, 60)
		.replace(/-+$/g, "");
}

export function slugValido(slug: string): boolean {
	return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

/**
 * Garante um slug único dentro de uma lista, somando `-2`, `-3`…
 *
 * Dois produtos chamados "Chaveiro" dariam o mesmo slug, o índice único
 * recusaria o segundo e a tela mostraria "duplicate key" — que não diz nada
 * a quem está cadastrando.
 */
export function slugUnico(base: string, usados: Iterable<string>): string {
	const tomados = new Set(usados);
	const raiz = paraSlug(base) || "item";
	if (!tomados.has(raiz)) return raiz;
	for (let n = 2; n < 1000; n++) {
		const tentativa = `${raiz}-${n}`;
		if (!tomados.has(tentativa)) return tentativa;
	}
	return `${raiz}-${Date.now()}`;
}

/* --------------------------------------------------------------- ordem --- */

/** Espaço entre itens recém-criados, para caber inserção no meio depois. */
export const PASSO_ORDEM = 1000;

export interface ComOrdem {
	readonly ordem: number;
}

/**
 * Ordem de um item colocado entre dois outros.
 *
 * O ponto médio evita renumerar a lista inteira a cada movimento — mesma
 * ideia da `ordem_esteira` do kanban. Com `null` de um lado, afasta-se um
 * passo para fora.
 */
export function ordemEntre(antes: number | null, depois: number | null): number {
	if (antes === null && depois === null) return PASSO_ORDEM;
	if (antes === null) return (depois as number) - PASSO_ORDEM;
	if (depois === null) return antes + PASSO_ORDEM;
	return (antes + depois) / 2;
}

/**
 * Ordem para mover `de` para a posição `para` numa lista já ordenada.
 *
 * Devolve só o número novo do item movido: é uma gravação de uma linha, em
 * vez de reescrever a lista toda. `null` quando não há o que fazer.
 */
export function ordemAoMover<T extends ComOrdem>(
	lista: readonly T[],
	de: number,
	para: number,
): number | null {
	if (de === para) return null;
	if (de < 0 || de >= lista.length) return null;
	if (para < 0 || para >= lista.length) return null;

	// Sem o item que sai, as posições de destino mudam de significado.
	const sem = lista.filter((_, i) => i !== de);
	const antes = para > 0 ? (sem[para - 1]?.ordem ?? null) : null;
	const depois = sem[para]?.ordem ?? null;
	return ordemEntre(antes, depois);
}

/**
 * Quando todos os itens empatam em `ordem` (lista vinda de uma importação, ou
 * de um `DEFAULT 0`), o ponto médio não separa nada: qualquer movimento
 * devolve o mesmo número e a lista nunca muda de lugar. Nesse caso, renumere.
 */
export function precisaRenumerar<T extends ComOrdem>(lista: readonly T[]): boolean {
	if (lista.length < 2) return false;
	for (let i = 1; i < lista.length; i++) {
		if (lista[i].ordem <= lista[i - 1].ordem) return true;
	}
	return false;
}

export function renumerar<T extends ComOrdem>(lista: readonly T[]): number[] {
	return lista.map((_, i) => (i + 1) * PASSO_ORDEM);
}
