import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

/**
 * O ícone de quem salva o site na tela inicial do iPhone.
 *
 * O Safari não aceita SVG como ícone de atalho: sem um PNG ele tira uma foto
 * pequena da página e usa aquilo, que sai ilegível. Este é o MESMO desenho do
 * favicon (`icon.svg`, o "I3D" na placa navy), lido do arquivo e desenhado em
 * 180×180 no build. Trocar o favicon troca o atalho no próximo deploy.
 *
 * Sem cantos arredondados próprios: o iOS recorta o ícone sozinho, e o canto
 * do arquivo ficaria por dentro do recorte dele, com uma borda clara em volta.
 */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function IconeDeAtalho() {
	const desenho = await readFile(path.join(process.cwd(), "src", "app", "icon.svg"), "utf8");
	// A placa ocupa o quadrado inteiro: quem arredonda é o iOS.
	const quadrado = desenho.replace(/<rect([^>]*?)\srx="[\d.]+"/, "<rect$1");
	const src = `data:image/svg+xml;base64,${Buffer.from(quadrado).toString("base64")}`;

	return new ImageResponse(
		(
			// eslint-disable-next-line @next/next/no-img-element -- o ImageResponse só desenha <img>
			<img src={src} width={180} height={180} alt="" />
		),
		size,
	);
}
