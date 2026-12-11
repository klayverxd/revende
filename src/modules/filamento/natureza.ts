/**
 * Como é a cor de um filamento.
 *
 * "Troca de cor" queria dizer duas coisas no cadastro, e por isso confundia:
 *
 *  - **Outlet** é a sobra que o fabricante vende quando troca a cor da
 *    máquina. O rolo é de UMA cor (o que chegou foi laranja), mas aquela cor
 *    nunca mais se compra igual. Não é multicolor: é cor única.
 *  - **Bicolor** e **degradê** são os filamentos que mudam de cor de verdade,
 *    e a peça sai com mais de uma cor. Precisam ficar claros em toda tela,
 *    porque quem escolhe o rolo para um pedido precisa saber disso.
 *
 * Puro: sem banco e sem tela. A lista precisa ser idêntica à do CHECK da
 * migration 039 (há teste que confere).
 */

import { fundoDaCor } from "./estoque";

export const NATUREZAS = ["LISA", "OUTLET", "BICOLOR", "DEGRADE"] as const;
export type Natureza = (typeof NATUREZAS)[number];

export const ROTULO_NATUREZA: Record<Natureza, string> = {
	LISA: "Lisa",
	OUTLET: "Outlet",
	BICOLOR: "Bicolor",
	DEGRADE: "Degradê",
};

/** A frase que explica cada uma, nas palavras de quem imprime. */
export const EXPLICACAO_NATUREZA: Record<Natureza, string> = {
	LISA: "Uma cor só, do começo ao fim do rolo. Dá para comprar de novo.",
	OUTLET:
		"Sobra da troca de cor na fábrica. É uma cor só, mas não volta: quando acabar, acabou.",
	BICOLOR:
		"Duas ou três cores lado a lado no mesmo fio. A peça mostra uma cor de cada lado.",
	DEGRADE: "A cor muda ao longo do rolo. A peça troca de cor conforme vai subindo.",
};

export function ehNatureza(v: unknown): v is Natureza {
	return typeof v === "string" && (NATUREZAS as readonly string[]).includes(v);
}

/**
 * O que veio do banco, ou `LISA`. Sem a migration 039 a coluna não existe, e
 * tudo é lisa — que é exatamente como o sistema se comportava antes dela.
 */
export function lerNatureza(v: unknown): Natureza {
	return ehNatureza(v) ? v : "LISA";
}

/** Quantas cores de verdade o tom tem anotadas (as vazias não contam). */
export function contarCores(...cores: (string | null | undefined)[]): number {
	return cores.filter(c => Boolean(c && c.trim())).length;
}

/**
 * O nome curto da natureza para um tom: bicolor com três cores é tricolor.
 */
export function rotuloDaNatureza(natureza: Natureza, cores: number): string {
	if (natureza === "BICOLOR" && cores >= 3) return "Tricolor";
	return ROTULO_NATUREZA[natureza];
}

/**
 * O selo que vai ao lado do nome do rolo. Lisa não leva selo — é o normal, e
 * selo em todo rolo deixaria de chamar a atenção para os que precisam dele.
 */
export function seloDaNatureza(natureza: Natureza, cores: number): string | null {
	if (natureza === "LISA") return null;
	if (natureza === "OUTLET") return "Outlet, não volta";
	return rotuloDaNatureza(natureza, cores);
}

/** Bicolor e degradê só fazem sentido com pelo menos duas cores anotadas. */
export function coresMinimas(natureza: Natureza): number {
	return natureza === "BICOLOR" || natureza === "DEGRADE" ? 2 : 1;
}

/**
 * O que falta para o tom ficar coerente, ou `null`. Bicolor sem a segunda cor
 * apareceria na prateleira com a bolinha de uma cor só — justamente o que
 * esta classificação existe para evitar.
 */
export function problemaDasCores(
	natureza: Natureza,
	...cores: (string | null | undefined)[]
): string | null {
	const minimo = coresMinimas(natureza);
	if (minimo > 1 && contarCores(...cores) < minimo) {
		return `${ROTULO_NATUREZA[natureza]} precisa da cor do tom e da segunda cor.`;
	}
	return null;
}

/**
 * O `background` CSS da amostra, desenhado de jeitos diferentes conforme a
 * natureza, para dar para distinguir de longe:
 *
 *  - **bicolor**: faixas de corte seco, uma cor ao lado da outra — é como o
 *    fio é;
 *  - **degradê**: transição suave — é como a cor muda ao longo do rolo;
 *  - **lisa e outlet**: a cor, sólida. Uma segunda cor anotada num tom liso
 *    (galáxia, translúcido) continua desenhando o efeito, como antes.
 */
export function fundoDoTom(
	natureza: Natureza,
	...cores: (string | null | undefined)[]
): string {
	const usadas = cores.filter((c): c is string => Boolean(c && c.trim()));
	if (natureza !== "BICOLOR" || usadas.length < 2) return fundoDaCor(...usadas);

	const passo = 100 / usadas.length;
	const faixas = usadas.map((c, i) => {
		const de = arredondarPct(i * passo);
		const ate = arredondarPct((i + 1) * passo);
		return `${c} ${de}% ${ate}%`;
	});
	return `linear-gradient(135deg, ${faixas.join(", ")})`;
}

function arredondarPct(v: number): string {
	return String(Math.round(v * 100) / 100);
}

/**
 * Um nome que ainda não existe na lista: "Laranja outlet", e se já houver,
 * "Laranja outlet 2", "Laranja outlet 3"... O nome do tom é único no
 * workspace, e cada outlet que chega é uma cor nova — dois laranjas de
 * outlet não são o mesmo laranja.
 *
 * Compara sem diferenciar maiúscula, espaço sobrando e acento, porque é
 * assim que a pessoa lê a lista.
 */
export function nomeLivre(base: string, existentes: readonly string[]): string {
	const limpa = base.trim().replace(/\s+/g, " ");
	const usados = new Set(existentes.map(normalizar));
	if (!usados.has(normalizar(limpa))) return limpa;
	for (let n = 2; n < 1000; n++) {
		const candidato = `${limpa} ${n}`;
		if (!usados.has(normalizar(candidato))) return candidato;
	}
	return `${limpa} ${Date.now()}`;
}

function normalizar(s: string): string {
	return s
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.trim()
		.replace(/\s+/g, " ")
		.toLowerCase();
}
