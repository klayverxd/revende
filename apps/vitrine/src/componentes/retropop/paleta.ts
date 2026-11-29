/**
 * Cores de filamento: nome para leitor de tela e contraste para a arte.
 *
 * O catálogo guarda só o hexadecimal. Uma amostra redonda sem nome não é
 * acessível, e uma listra branca sobre filamento branco some — as duas coisas
 * se resolvem aqui.
 */

const NOMES: Record<string, string> = {
	"#1e56d6": "Azul",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

export function nomeDaCor(hex: string): string {
	return NOMES[hex.toLowerCase()] ?? "Cor especial";
}

/** Luminância relativa (WCAG), para decidir o que fica legível em cima. */
export function luminancia(hex: string): number {
	const limpo = hex.replace("#", "");
	const canais = [0, 2, 4].map(i => {
		const v = parseInt(limpo.slice(i, i + 2), 16) / 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * canais[0] + 0.7152 * canais[1] + 0.0722 * canais[2];
}

export function corClara(hex: string): boolean {
	return luminancia(hex) > 0.45;
}

/** A linha de camada desenhada por cima do filamento: clara em cor escura,
 *  escura em cor clara. Sem isto, o filamento branco vira um borrão. */
export function linhaDeCamada(hex: string): string {
	return corClara(hex) ? "rgb(36 26 18 / 0.16)" : "rgb(255 255 255 / 0.26)";
}

/** Contorno da peça: o filamento tem borda, senão a arte some no fundo claro. */
export function contornoDaPeca(hex: string): string {
	return corClara(hex) ? "rgb(36 26 18 / 0.55)" : "rgb(36 26 18 / 0.35)";
}
