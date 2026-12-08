/**
 * As fotos de um produto: quantas cabem, em que ordem, onde moram.
 *
 * Mora aqui, e não na tela, porque o servidor precisa da mesma regra: a
 * action não confia na ordem nem no caminho que chegam do navegador.
 *
 * A primeira foto é a CAPA — a do cartão do site, da esteira, do portal do
 * lojista. No banco, `modelo.foto_url` é copiada dela por gatilho (037).
 */

export const BUCKET_FOTOS = "produto-fotos";

/**
 * Teto por produto. A galeria da Vitrine mostra miniaturas embaixo da foto
 * grande, e no celular oito já é uma fileira que rola; um kit com quatro
 * opções de árvore cabe com folga.
 */
export const FOTOS_POR_PRODUTO = 8;

/**
 * O lado maior da foto depois de reduzida, em pixels. Os requisitos pedem
 * ~1200px em WebP: a ficha no celular ocupa uns 390px de largura em tela
 * de densidade 3, e 1200px cobre isso sem mandar os 4000px da câmera.
 */
export const LADO_MAXIMO = 1200;
export const QUALIDADE_WEBP = 0.85;

/** O teto de arquivo do bucket (009). Depois de reduzida, a foto passa longe. */
export const TAMANHO_MAXIMO_BYTES = 5 * 1024 * 1024;

/**
 * As medidas da foto reduzida: o lado maior em `max`, a proporção mantida.
 * Foto que já é pequena fica do tamanho que está — ampliar só borra.
 */
export function medidasReduzidas(
	largura: number,
	altura: number,
	max = LADO_MAXIMO
): { largura: number; altura: number } {
	const maior = Math.max(largura, altura);
	if (maior <= max) return { largura, altura };
	const fator = max / maior;
	return {
		largura: Math.max(1, Math.round(largura * fator)),
		altura: Math.max(1, Math.round(altura * fator)),
	};
}

/** Quantas das fotos escolhidas ainda cabem no produto. */
export function quantasCabem(jaTem: number, escolhidas: number): number {
	return Math.max(0, Math.min(escolhidas, FOTOS_POR_PRODUTO - jaTem));
}

/** Anda uma posição para a esquerda (-1) ou para a direita (+1). */
export function mover(ids: readonly string[], id: string, passo: -1 | 1): string[] {
	const lista = [...ids];
	const de = lista.indexOf(id);
	const para = de + passo;
	if (de < 0 || para < 0 || para >= lista.length) return lista;
	[lista[de], lista[para]] = [lista[para]!, lista[de]!];
	return lista;
}

/** Leva a foto para o começo; as outras andam uma casa, na mesma ordem. */
export function paraCapa(ids: readonly string[], id: string): string[] {
	if (!ids.includes(id)) return [...ids];
	return [id, ...ids.filter(x => x !== id)];
}

/**
 * A ordem nova é a mesma coleção da atual, só trocada de lugar? É o que o
 * servidor confere antes de gravar: ordem que some com uma foto ou traz uma
 * de outro produto não é reordenação.
 */
export function mesmaColecao(atual: readonly string[], nova: readonly string[]): boolean {
	if (atual.length !== nova.length) return false;
	if (new Set(nova).size !== nova.length) return false;
	const conhecidas = new Set(atual);
	return nova.every(id => conhecidas.has(id));
}

/**
 * O caminho do arquivo no bucket, a partir da URL pública
 * (`.../storage/v1/object/public/produto-fotos/<caminho>`). `null` quando a
 * URL não é deste bucket.
 */
export function caminhoNoBucket(url: string): string | null {
	let endereco: URL;
	try {
		endereco = new URL(url);
	} catch {
		return null;
	}
	const marca = `/object/public/${BUCKET_FOTOS}/`;
	const i = endereco.pathname.indexOf(marca);
	if (i < 0) return null;
	const caminho = decodeURIComponent(endereco.pathname.slice(i + marca.length));
	return caminho || null;
}

/**
 * O caminho é um arquivo dentro da pasta deste produto — `<modelo_id>/<nome>`,
 * sem subir de pasta. É a mesma regra que o bucket impõe desde a 037; a
 * action confere antes, para devolver uma mensagem em vez de um 403.
 */
export function caminhoDoProduto(caminho: string, modeloId: string): boolean {
	const partes = caminho.split("/");
	return (
		partes.length === 2 &&
		partes[0] === modeloId &&
		partes[1] !== "" &&
		partes[1] !== "." &&
		partes[1] !== ".."
	);
}

/** Os formatos que o bucket aceita (009), com a extensão de cada um. */
export const EXTENSAO_DO_TIPO: Readonly<Record<string, string>> = {
	"image/webp": "webp",
	"image/jpeg": "jpg",
	"image/png": "png",
};

/**
 * O nome de um arquivo novo: único, para a foto trocada nunca reaparecer do
 * cache. A extensão segue o formato que o navegador conseguiu gerar — o
 * Safari não sabe escrever WebP e devolve outro formato.
 */
export function caminhoNovo(modeloId: string, id: string, tipo = "image/webp"): string {
	return `${modeloId}/${id}.${EXTENSAO_DO_TIPO[tipo] ?? "jpg"}`;
}
