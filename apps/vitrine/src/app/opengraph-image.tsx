import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { MARCA } from "@imprimimos/tokens";

/**
 * A imagem do cartão que aparece quando alguém cola um link da loja no
 * WhatsApp, no Instagram ou num grupo. Sem ela o link chegava sem figura
 * (usuário, 2026-12-07: "quero a logo quando eu compartilhar no zap").
 *
 * O logo redondo em creme sobre o navy, como no alto do rodapé, e lido do
 * MESMO arquivo: trocar `public/marca/logo.svg` troca o cartão no próximo
 * deploy. Centralizado de propósito: o WhatsApp mostra o cartão pequeno
 * recortado no quadrado do meio, e o logo precisa caber inteiro nos dois.
 *
 * Gerada uma vez, no build — é estática, não custa nada por acesso. Vale para
 * todas as páginas que não tiverem a sua própria.
 */
export const alt = `Logo da ${MARCA.nome}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** `--lj-navy` e `--lj-navy-tinta`, de `loja.css`: o par do rodapé. */
const FUNDO = "#002941";
const TINTA = "#F4EFE6";

export default async function ImagemDeCompartilhar() {
	const desenho = await readFile(
		path.join(process.cwd(), "public", "marca", "logo.svg"),
		"utf8",
	);
	// O arquivo é de uma cor só; aqui ele ganha a cor do rodapé.
	const creme = desenho.replace(/fill="#[0-9A-Fa-f]{6}"/g, `fill="${TINTA}"`);
	const src = `data:image/svg+xml;base64,${Buffer.from(creme).toString("base64")}`;

	return new ImageResponse(
		(
			<div
				style={{
					width: "100%",
					height: "100%",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					backgroundColor: FUNDO,
				}}
			>
				{/* eslint-disable-next-line @next/next/no-img-element -- o ImageResponse só desenha <img> */}
				<img src={src} width={440} height={440} alt="" />
			</div>
		),
		size,
	);
}
