import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOGOTIPO, PALAVRAS } from "./logotipo-dados";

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

/*
 * O cabeçalho pinta IMPRI e MIMOS de cores diferentes. Se o corte cair no
 * meio de uma letra, metade dela sai de cada cor — e ninguém repara até ver o
 * site no ar.
 */
test("IMPRI e MIMOS somam o desenho inteiro, sem sobra nem repetição", () => {
	assert.equal(PALAVRAS.impri.letras + PALAVRAS.mimos.letras, LOGOTIPO.letras);
	assert.deepEqual([...PALAVRAS.impri.pingos, ...PALAVRAS.mimos.pingos], [...LOGOTIPO.pingos]);
});

test("cada palavra fica com as suas letras e os seus pingos", () => {
	const trechos = (d: string) => d.split(/(?=M)/).length;
	// I, M, P (+ miolo), R (+ miolo), I
	assert.equal(trechos(PALAVRAS.impri.letras), 7);
	// M, I, M, O (+ miolo), S
	assert.equal(trechos(PALAVRAS.mimos.letras), 6);
	// Os dois primeiros I são de IMPRI; o terceiro, de MIMOS.
	assert.equal(PALAVRAS.impri.pingos.length, 2);
	assert.equal(PALAVRAS.mimos.pingos.length, 1);
});
