import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

/**
 * O ícone de quem salva o site na tela inicial do iPhone.
 *
 * O Safari não aceita SVG como ícone de atalho: sem um PNG ele tira uma foto
 * pequena da página e usa aquilo, que sai ilegível. Este é o MESMO desenho do
 * favicon (`icon.svg`, o logo redondo em navy no disco branco), lido do
 * arquivo e desenhado em 180×180 no build. Trocar o favicon troca o atalho no
 * próximo deploy.
 *
 * O disco vira um quadrado branco: o iOS pinta de preto o que é transparente,
 * e o favicon redondo ganharia quatro cantos pretos. O logo encolhe para 84%
 * porque o iOS recorta os cantos do quadrado por conta própria.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const ESCALA = 0.84;

export default async function IconeDeAtalho() {
	const desenho = await readFile(path.join(process.cwd(), "src", "app", "icon.svg"), "utf8");
	const lado = Number(desenho.match(/viewBox="0 0 ([\d.]+) [\d.]+"/)?.[1] ?? 520);
	const miolo = desenho
		.replace(/^[\s\S]*?<svg[^>]*>/, "")
		.replace(/<\/svg>\s*$/, "")
		.replace(/<!--[\s\S]*?-->/g, "")
		.replace(/<circle[^>]*id="disco"[^>]*\/>/, "");
	const margem = (lado * (1 - ESCALA)) / 2;
	const quadrado = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${lado} ${lado}"><rect width="${lado}" height="${lado}" fill="#ffffff"/><g transform="translate(${margem} ${margem}) scale(${ESCALA})">${miolo}</g></svg>`;
	const src = `data:image/svg+xml;base64,${Buffer.from(quadrado).toString("base64")}`;

	return new ImageResponse(
		(
			// eslint-disable-next-line @next/next/no-img-element -- o ImageResponse só desenha <img>
			<img src={src} width={180} height={180} alt="" />
		),
		size,
	);
}
