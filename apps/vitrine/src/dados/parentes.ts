import { normalizar, type Produto } from "./loja";

/**
 * Os parentes de um produto, para o fim da ficha.
 *
 * Enquanto o sistema não tem variação de produto, cada modelo é um cadastro,
 * no padrão `Nome base — variação` (ver `docs/importar-produtos.md`): três
 * presépios são "Presépio — Sagrada Família", "Presépio — completo" e
 * "Presépio — de parede". É o nome que diz quem é irmão de quem.
 *
 * Antes daqui, a ficha mostrava os quatro primeiros da mesma categoria em
 * ordem alfabética: num nicho grande, quem abria um presépio via "Anjo" e
 * "Bíblia", e os outros presépios ficavam de fora.
 */
export interface Parentes {
	/** Os outros modelos do mesmo produto — mesmo nome base. */
	modelos: Produto[];
	/** O que combina: mesma categoria, mesma ocasião ou mesmo tema. */
	combinam: Produto[];
}

export const MAXIMO_MODELOS = 8;
export const MAXIMO_COMBINAM = 4;

/**
 * O separador entre o nome base e a variação. O cadastro usa o travessão,
 * mas no teclado do celular ele vira meia-risca ou hífen — os três valem,
 * desde que tenham espaço dos dois lados. Sem o espaço, "Porta-retrato"
 * viraria o produto "Porta".
 */
const SEPARADOR = /\s+[—–-]\s+/;

/** "Presépio — Sagrada Família" → "presepio". Sem separador, o nome inteiro. */
export function nomeBase(nome: string): string {
	return normalizar(nome.split(SEPARADOR)[0] ?? nome);
}

/**
 * Peso de cada parentesco. Categoria e ocasião valem o mesmo de propósito: um
 * presépio de Natal está tão perto de um anjo (mesma categoria) quanto de uma
 * árvore de Natal (mesma ocasião) — e é a ocasião que junta o kit às peças
 * avulsas, que costumam morar em categorias diferentes.
 */
function afinidade(a: Produto, b: Produto): number {
	let pontos = 0;
	if (a.categoria && a.categoria === b.categoria) pontos += 2;
	if (a.ocasioes.some(o => b.ocasioes.includes(o))) pontos += 2;
	if (a.temas.some(t => b.temas.includes(t))) pontos += 1;
	return pontos;
}

export function parentes(lista: Produto[], produto: Produto): Parentes {
	const base = nomeBase(produto.nome);
	const outros = lista.filter(p => p.id !== produto.id);

	const modelos = outros.filter(p => nomeBase(p.nome) === base);
	const irmaos = new Set(modelos.map(p => p.id));

	// `sort` é estável: no empate vale a ordem do catálogo (alfabética).
	const combinam = outros
		.filter(p => !irmaos.has(p.id))
		.map(p => ({ p, pontos: afinidade(produto, p) }))
		.filter(c => c.pontos > 0)
		.sort((x, y) => y.pontos - x.pontos)
		.map(c => c.p);

	return {
		modelos: modelos.slice(0, MAXIMO_MODELOS),
		combinam: combinam.slice(0, MAXIMO_COMBINAM),
	};
}
