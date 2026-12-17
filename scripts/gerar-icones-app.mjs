/**
 * Gera os ícones do sistema a partir do logo da marca: o logo redondo em
 * branco sobre o azul da Imprimimos.
 *
 *   node scripts/gerar-icones-app.mjs
 *
 * Fonte: `apps/vitrine/public/marca/logo-claro.svg` (o logo redondo em
 * branco). As listras do bico, que no arquivo são navy, viram o próprio azul
 * do fundo: assim elas leem como vão, do jeito que o desenho pede.
 *
 * Saídas:
 *  - `public/icon-192.png`, `public/icon-512.png` — ícone do app (manifesto);
 *  - `public/icon-maskable-512.png` — o mesmo, com mais margem: o Android
 *    recorta o ícone em círculo, gota ou quadrado, e só o miolo é garantido;
 *  - `src/app/apple-icon.png` — o da Tela de Início do iPhone (o Next liga
 *    sozinho; o iPhone arredonda os cantos por conta própria);
 *  - `src/app/favicon.ico` — a aba do navegador, em 16, 32 e 48 px.
 *
 * Trocou o logo? Rode de novo e suba a VERSAO do `public/sw.js`, senão o
 * service worker continua servindo os ícones guardados.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const AZUL = "#1E56D6";
const LOGO = readFileSync(path.join(RAIZ, "apps/vitrine/public/marca/logo-claro.svg"), "utf8");

const viewBox = LOGO.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number);
if (!viewBox || viewBox.length !== 4) throw new Error("logo-claro.svg sem viewBox");
const [, , larguraLogo, alturaLogo] = viewBox;
const miolo = LOGO.replace(/^[\s\S]*?<svg[^>]*>/, "")
	.replace(/<\/svg>\s*$/, "")
	.replaceAll(/#061A40/gi, AZUL);

/** O logo ocupando `escala` do lado do quadrado azul, centrado. */
function svg(lado, escala) {
	const alvo = lado * escala;
	const fator = alvo / Math.max(larguraLogo, alturaLogo);
	const x = (lado - larguraLogo * fator) / 2;
	const y = (lado - alturaLogo * fator) / 2;
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">
<rect width="${lado}" height="${lado}" fill="${AZUL}"/>
<g transform="translate(${x} ${y}) scale(${fator})">${miolo}</g>
</svg>`;
}

const png = (lado, escala) =>
	sharp(Buffer.from(svg(lado, escala)), { density: 72 }).png().toBuffer();

/** ICO com as imagens em PNG dentro — todo navegador atual aceita. */
function ico(imagens) {
	const cabecalho = Buffer.alloc(6 + imagens.length * 16);
	cabecalho.writeUInt16LE(0, 0);
	cabecalho.writeUInt16LE(1, 2);
	cabecalho.writeUInt16LE(imagens.length, 4);
	let deslocamento = cabecalho.length;
	imagens.forEach(({ lado, dados }, i) => {
		const o = 6 + i * 16;
		cabecalho.writeUInt8(lado >= 256 ? 0 : lado, o);
		cabecalho.writeUInt8(lado >= 256 ? 0 : lado, o + 1);
		cabecalho.writeUInt16LE(1, o + 4);
		cabecalho.writeUInt16LE(32, o + 6);
		cabecalho.writeUInt32LE(dados.length, o + 8);
		cabecalho.writeUInt32LE(deslocamento, o + 12);
		deslocamento += dados.length;
	});
	return Buffer.concat([cabecalho, ...imagens.map(i => i.dados)]);
}

const saidas = [
	["public/icon-192.png", await png(192, 0.78)],
	["public/icon-512.png", await png(512, 0.78)],
	// Zona segura do ícone recortável: um círculo de 80% do lado.
	["public/icon-maskable-512.png", await png(512, 0.62)],
	["src/app/apple-icon.png", await png(180, 0.76)],
	[
		"src/app/favicon.ico",
		ico(
			await Promise.all(
				[16, 32, 48].map(async lado => ({ lado, dados: await png(lado, 0.9) })),
			),
		),
	],
];

for (const [arquivo, dados] of saidas) {
	writeFileSync(path.join(RAIZ, arquivo), dados);
	console.log(`${arquivo} — ${(dados.length / 1024).toFixed(1)} kB`);
}
