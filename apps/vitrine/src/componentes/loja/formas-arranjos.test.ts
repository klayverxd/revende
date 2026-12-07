import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	ARRANJOS,
	caixaDaPeca,
	PODE_VAZAR_NA_VERTICAL,
	VIZINHOS,
	type ArranjoFormas,
	type Caixa,
	type Peca,
} from "./formas-arranjos";

/**
 * As duas regras do fundo que não dá para conferir lendo a lista de peças.
 *
 * Elas existem porque as duas foram quebradas na primeira versão, e o defeito
 * só apareceu na tela: um arco grudado numa cápsula, os dois em areia, virando
 * um borrão que não é figura nenhuma. Olhando a lista de percentuais, as duas
 * peças pareciam estar longe uma da outra — elas estavam em SEÇÕES DIFERENTES,
 * uma descendo e a outra subindo, e se encontravam na emenda.
 *
 * Por isso o teste mede em três alturas de seção: a posição em porcentagem
 * muda com a altura, e um arranjo pode estar limpo numa fileira de produto e
 * sujo num bloco de texto curto.
 */

/** Alturas reais de seção no site: um bloco curto, um médio e o herói. */
const ALTURAS = [320, 520, 820];

/**
 * As duas larguras que importam.
 *
 * 1280 é o desktop. **768 é o pior caso**, e não é o celular: abaixo de 768px
 * as peças encolhem para 70% (`--lj-f-l`/`--lj-f-a`) e passam a sobrar espaço,
 * enquanto a posição em porcentagem continua apertando. Em 768px a peça ainda
 * tem o tamanho cheio e `right: 26%` já saiu de 333px para 200px da borda —
 * é ali que duas peças se encontram primeiro.
 */
const LARGURAS = [768, 1280];

/**
 * Folga mínima entre duas peças, em px.
 *
 * Não é zero de propósito: duas peças separadas por três pixels também leem
 * como uma só, e numa tela de alta densidade o antisserrilhado fecha o vão.
 */
const FOLGA = 16;

function encostam(a: Caixa, b: Caixa): boolean {
	return (
		a.x < b.x + b.w + FOLGA &&
		b.x < a.x + a.w + FOLGA &&
		a.y < b.y + b.h + FOLGA &&
		b.y < a.y + a.h + FOLGA
	);
}

const nome = (p: Peca) => `${p.f} de ${p.d}px`;

describe("os arranjos das formas do fundo", () => {
	for (const [arranjo, pecas] of Object.entries(ARRANJOS) as [ArranjoFormas, Peca[]][]) {
		describe(arranjo, () => {
			test("nenhuma peça encosta na outra", () => {
				for (const largura of LARGURAS) {
					for (const altura of ALTURAS) {
						const caixas = pecas.map(p => caixaDaPeca(p, largura, altura));
						for (let i = 0; i < caixas.length; i++) {
							for (let j = i + 1; j < caixas.length; j++) {
								assert.ok(
									!encostam(caixas[i]!, caixas[j]!),
									`em ${largura}×${altura}px, ${nome(pecas[i]!)} encosta ` +
										`em ${nome(pecas[j]!)} — chapadas e da mesma família ` +
										`de cor, as duas fundem numa terceira forma que não ` +
										`existe no vocabulário`,
								);
							}
						}
					}
				}
			});

			/**
			 * Para baixo pode: é a peça atravessando a emenda, que é o efeito
			 * procurado. Para cima não: a seção pinta depois da anterior, e a
			 * peça que subisse apareceria POR CIMA do texto de quem está em
			 * cima — fundo tapando parágrafo.
			 */
			if (!PODE_VAZAR_NA_VERTICAL.includes(arranjo)) {
				test("não vaza para cima", () => {
					for (const p of pecas) {
						assert.ok(
							!(p.top ?? "").trimStart().startsWith("-"),
							`${nome(p)} usa top ${p.top}: numa seção que se repete a peça ` +
								`atravessa para baixo, nunca para cima — para cima ela passa ` +
								`por cima do texto da seção anterior`,
						);
					}
				});
			}
		});
	}

	/**
	 * A EMENDA. Este é o teste que o defeito da tela pediu.
	 *
	 * Lendo um arranjo por vez, as peças pareciam longe umas das outras — elas
	 * estavam em SEÇÕES DIFERENTES. O arco que descia de uma encontrava a
	 * cápsula que subia da outra, as duas em areia, e o par fundia num borrão
	 * que não é figura nenhuma. Aqui as duas seções são empilhadas de verdade:
	 * a de baixo desenhada a partir do fim da de cima.
	 */
	describe("a emenda entre dois arranjos vizinhos", () => {
		for (const [acima, abaixo] of VIZINHOS) {
			test(`${acima} em cima de ${abaixo}`, () => {
				for (const largura of LARGURAS) {
					for (const hA of ALTURAS) {
						for (const hB of ALTURAS) {
							// A seção de baixo começa onde a de cima termina.
							const cima = ARRANJOS[acima].map(p => caixaDaPeca(p, largura, hA));
							const baixo = ARRANJOS[abaixo].map(p => {
								const c = caixaDaPeca(p, largura, hB);
								return { ...c, y: c.y + hA };
							});
							for (let i = 0; i < cima.length; i++) {
								for (let j = 0; j < baixo.length; j++) {
									assert.ok(
										!encostam(cima[i]!, baixo[j]!),
										`em ${largura}px, com ${acima} de ${hA}px sobre ` +
											`${abaixo} de ${hB}px, ${nome(ARRANJOS[acima][i]!)} ` +
											`encosta em ${nome(ARRANJOS[abaixo][j]!)} na emenda — ` +
											`é o borrão que apareceu na tela`,
									);
								}
							}
						}
					}
				}
			});
		}
	});

	test("toda peça se ancora num eixo horizontal e num vertical", () => {
		for (const [arranjo, pecas] of Object.entries(ARRANJOS) as [ArranjoFormas, Peca[]][]) {
			for (const p of pecas) {
				assert.ok(
					(p.left === undefined) !== (p.right === undefined),
					`${arranjo}: ${nome(p)} precisa de left OU right, nunca os dois`,
				);
				assert.ok(
					(p.top === undefined) !== (p.bottom === undefined),
					`${arranjo}: ${nome(p)} precisa de top OU bottom, nunca os dois`,
				);
			}
		}
	});
});
