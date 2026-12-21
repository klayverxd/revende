/**
 * Gera os ícones do sistema a partir do logo da marca: o logo redondo em
 * branco sobre o azul da Imprimimos. E o favicon redondo dos dois apps, um
 * diferente do outro para as duas abas não se confundirem (usuário,
 * 2026-12-19): o SISTEMA é o logo branco num disco azul, como o ícone do app;
 * a VITRINE é o logo azul-escuro num disco branco.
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
 *  - `src/app/icon.svg` e `src/app/favicon.ico` — a aba do sistema: o disco
 *    azul com o logo branco a 86%, para sobrar uma borda azul em volta do anel
 *    branco (com o logo inteiro, o anel encostava na borda e se misturava com
 *    a barra de abas clara);
 *  - `apps/vitrine/src/app/icon.svg` e `favicon.ico` — a aba da Vitrine: o
 *    disco branco com o logo navy inteiro; ali o anel do logo é o contorno.
 *    Nos dois, o lado de fora é transparente: redondo em qualquer barra. O
 *    ICO leva 16, 32 e 48 px, para o navegador que não lê SVG;
 *  - `apps/vitrine/src/app/icon1.png` — o mesmo disco em 192 px, para o
 *    ícone ao lado do site na busca do Google.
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
/** O logo redondo em navy (#061A40), o do rodapé da Vitrine. */
const LOGO_NAVY = readFileSync(path.join(RAIZ, "apps/vitrine/public/marca/logo.svg"), "utf8");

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

/**
 * O favicon da Vitrine: o logo navy por cima de um disco branco do tamanho dele. O
 * `id="disco"` é o que o `apple-icon.tsx` da Vitrine procura para trocar o
 * disco por um quadrado branco — o iPhone pinta de preto o que é transparente.
 */
const ladoNavy = Number(LOGO_NAVY.match(/viewBox="0 0 (\d+) \1"/)?.[1]);
if (!ladoNavy) throw new Error("logo.svg precisa de um viewBox quadrado");
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ladoNavy} ${ladoNavy}" role="img" aria-label="Imprimimos 3D">
<!-- Gerado por scripts/gerar-icones-app.mjs a partir de apps/vitrine/public/marca/logo.svg. -->
<circle id="disco" cx="${ladoNavy / 2}" cy="${ladoNavy / 2}" r="${ladoNavy / 2 - 1}" fill="#ffffff"/>
${LOGO_NAVY.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim()}
</svg>
`;

/** O favicon do sistema: o logo branco (listras do bico em azul) a 86% de um disco azul. */
const ESCALA_SISTEMA = 0.86;
const margemSistema = (larguraLogo * (1 - ESCALA_SISTEMA)) / 2;
const FAVICON_SISTEMA = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${larguraLogo} ${alturaLogo}" role="img" aria-label="Imprimimos 3D">
<!-- Gerado por scripts/gerar-icones-app.mjs a partir de apps/vitrine/public/marca/logo-claro.svg. -->
<circle cx="${larguraLogo / 2}" cy="${alturaLogo / 2}" r="${larguraLogo / 2}" fill="${AZUL}"/>
<g transform="translate(${margemSistema} ${margemSistema}) scale(${ESCALA_SISTEMA})">${miolo.trim()}</g>
</svg>
`;

const pngDe = (desenho, lado) =>
	sharp(Buffer.from(desenho), { density: (72 * lado * 8) / ladoNavy }).resize(lado, lado).png().toBuffer();
const icoDe = async desenho =>
	ico(await Promise.all([16, 32, 48].map(async lado => ({ lado, dados: await pngDe(desenho, lado) }))));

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
];

for (const [app, desenho] of [
	["src/app", FAVICON_SISTEMA],
	["apps/vitrine/src/app", FAVICON],
]) {
	saidas.push([`${app}/icon.svg`, Buffer.from(desenho)], [`${app}/favicon.ico`, await icoDe(desenho)]);
}

/*
 * Para o Google, que mostra o ícone ao lado do site na busca e pede um lado
 * múltiplo de 48 px. O ICO tem 48, mas o Next o anuncia como 16x16 (o
 * primeiro quadro), e com o PNG não sobra dúvida. O "1" no nome não é
 * enfeite: com o mesmo nome do `icon.svg`, o Next anuncia só um dos dois.
 */
saidas.push(["apps/vitrine/src/app/icon1.png", await pngDe(FAVICON, 192)]);

for (const [arquivo, dados] of saidas) {
	writeFileSync(path.join(RAIZ, arquivo), dados);
	console.log(`${arquivo} — ${(dados.length / 1024).toFixed(1)} kB`);
}
