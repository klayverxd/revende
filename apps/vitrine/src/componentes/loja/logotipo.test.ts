import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOGOTIPO } from "./logotipo-dados";

/*
 * O desenho do logotipo vive em dois lugares: no arquivo que o usuário
 * mandou e no código, que precisa dele dentro do HTML para pintar com a cor
 * de quem está em volta. Este teste é o que impede os dois de divergirem
 * calados — trocar o arquivo e esquecer o código deixaria o site com o logo
 * antigo sem ninguém perceber.
 */
const arquivo = readFileSync(new URL("../../../public/marca/logo-horizontal.svg", import.meta.url), "utf8");

test("as letras são as do arquivo", () => {
	const d = arquivo.match(/<path[^>]*\sd="([^"]+)"/)?.[1];
	assert.equal(d, LOGOTIPO.letras);
});

test("os pingos estão onde o arquivo diz", () => {
	const doArquivo = [...arquivo.matchAll(/<circle[^>]*cx="([\d.]+)"[^>]*cy="([\d.]+)"/g)]
		.map(m => ({ cx: Number(m[1]), cy: Number(m[2]) }))
		.sort((a, b) => a.cx - b.cx);
	assert.deepEqual(doArquivo, LOGOTIPO.pingos);
});

test("a caixa do desenho é a do arquivo", () => {
	assert.match(arquivo, new RegExp(`viewBox="0 0 ${LOGOTIPO.largura} ${LOGOTIPO.altura}"`));
});
