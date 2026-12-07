/**
 * As cores de filamento do leque da home.
 *
 * Elas vêm AO VIVO do cadastro de filamentos do sistema, pela view
 * `cores_publicas` (migration 036): só os tons com rolo ativo, com nome,
 * grupo, cor da amostra e os tipos em que existem. Quem lê a view é
 * `cores-servidor.ts`; aqui fica só a parte pura — transformar a linha da view
 * no que a tela desenha —, para ser testada sem rede.
 *
 * A linha chega pela internet, então é tratada como desconhecida: uma linha
 * torta é descartada, nunca derruba a home.
 */

/** Uma linha de `cores_publicas`, como o PostgREST devolve. */
export type LinhaCor = {
	nome: string;
	grupo: string;
	cor_hex: string;
	cor_hex2: string | null;
	cor_hex3: string | null;
	ordem_grupo: number;
	ordem_tom: number;
	tipos: string[];
};

export type CorFilamento = {
	nome: string;
	grupo: string;
	/** Uma cor, ou duas/três para quem troca de cor ou é dual color. */
	tintas: string[];
	/**
	 * PLA, Silk, PETG. Fica só por dentro: o cliente não sabe o que é PLA
	 * (usuário, 2026-12-07), então a tela nunca mostra o nome do tipo — o
	 * Silk aparece como "com brilho", e é tudo.
	 */
	tipos: string[];
	/** Transparente e translúcido: a amostra deixa ver o que está atrás. */
	translucida: boolean;
};

const HEX = /^#[0-9A-Fa-f]{6}$/;

function ehTexto(v: unknown): v is string {
	return typeof v === "string" && v.trim().length > 0;
}

function numero(v: unknown): number {
	return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

/** O que a view devolve, no formato da tela, na ordem da prateleira. */
export function deLinhas(linhas: unknown): CorFilamento[] {
	if (!Array.isArray(linhas)) return [];

	const validas = linhas.filter(
		(l): l is LinhaCor =>
			typeof l === "object" &&
			l !== null &&
			ehTexto((l as LinhaCor).nome) &&
			ehTexto((l as LinhaCor).cor_hex) &&
			HEX.test((l as LinhaCor).cor_hex),
	);

	const ordenadas = [...validas].sort(
		(a, b) =>
			numero(a.ordem_grupo) - numero(b.ordem_grupo) ||
			numero(a.ordem_tom) - numero(b.ordem_tom) ||
			a.nome.localeCompare(b.nome, "pt-BR"),
	);

	const vistos = new Set<string>();
	const cores: CorFilamento[] = [];
	for (const l of ordenadas) {
		const nome = l.nome.trim();
		const chave = nome.toLocaleLowerCase("pt-BR");
		if (vistos.has(chave)) continue;
		vistos.add(chave);

		const grupo = ehTexto(l.grupo) ? l.grupo.trim() : "";
		const tintas = [l.cor_hex, l.cor_hex2, l.cor_hex3].filter(
			(c): c is string => typeof c === "string" && HEX.test(c),
		);
		const tipos = Array.isArray(l.tipos) ? l.tipos.filter(ehTexto) : [];

		cores.push({
			nome,
			grupo,
			tintas: tintas.map(c => c.toUpperCase()),
			tipos,
			translucida:
				/^transparente$/i.test(grupo) || /transl[uú]cid|transparente/i.test(nome),
		});
	}
	return cores;
}

const SILK = "Silk";

/**
 * A amostra brilha só quando a cor existe SÓ com brilho. Um vermelho que
 * temos fosco e com brilho aparece fosco, com a etiqueta "também com
 * brilho" — desenhado brilhando, o cliente pediria o brilho sem saber que
 * havia escolha.
 */
export function temBrilho(cor: CorFilamento): boolean {
	return cor.tipos.length > 0 && cor.tipos.every(t => t === SILK);
}

/**
 * O que vale dizer de uma cor em palavras de cliente: nada de PLA, PETG ou
 * Silk. Cor comum não leva etiqueta nenhuma.
 */
export function etiquetasDaCor(cor: CorFilamento): string[] {
	const etiquetas: string[] = [];
	if (temBrilho(cor)) etiquetas.push("Com brilho");
	else if (cor.tipos.includes(SILK)) etiquetas.push("Também com brilho");
	if (cor.translucida) etiquetas.push("Translúcida");
	if (cor.tintas.length > 1) etiquetas.push("Mais de uma cor");
	return etiquetas;
}

/** "#1E63C8" com transparência, no formato que o CSS aceita. */
export function comAlfa(hex: string, alfa: number): string {
	const n = Number.parseInt(hex.slice(1), 16);
	return `rgb(${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255} / ${alfa})`;
}

/**
 * A tinta como IMAGEM de fundo — sempre imagem, nunca cor, porque a folha
 * empilha camadas por cima (brilho do Silk, xadrez do translúcido) e só
 * imagem empilha. A cor lisa vira um degradê de uma cor só.
 *
 * Duas ou três cores descem na diagonal: é como o filamento que troca de cor
 * aparece na peça, faixa por faixa.
 */
export function tintaCss(cor: CorFilamento): string {
	const alfa = cor.translucida ? 0.55 : 1;
	const tintas = cor.tintas.map(c => (alfa < 1 ? comAlfa(c, alfa) : c));
	if (tintas.length === 0) return "linear-gradient(#9AA0A6, #9AA0A6)";
	if (tintas.length === 1) return `linear-gradient(${tintas[0]}, ${tintas[0]})`;
	return `linear-gradient(160deg, ${tintas.join(", ")})`;
}

/** Por onde o leque abre: no meio, para ter cartela dos dois lados. */
export function indiceInicial(cores: readonly CorFilamento[]): number {
	return Math.max(0, Math.floor((cores.length - 1) / 2));
}
