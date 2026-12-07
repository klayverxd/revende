import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	alcanceDaPeca,
	ANDA_SOZINHA,
	ARRANJOS,
	caixaDaPeca,
	encostaEmTexto,
	FOLGA_DO_TEXTO,
	MARGEM_LATERAL,
	PODE_VAZAR_NA_VERTICAL,
	VIZINHOS,
	PUXAO,
	tomDaPeca,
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
 * As larguras que importam, com o encolhimento que a folha aplica em cada uma.
 *
 * 375 é o celular, onde a peça encolhe para 70%. 1280 é o desktop. **768 é o
 * pior caso dos três**: é o último ponto em que a peça ainda tem o tamanho
 * CHEIO, e a posição em porcentagem já apertou — `right: 26%` saiu de 333px
 * para 200px da borda. É ali que duas peças se encontram primeiro.
 */
const LARGURAS: readonly (readonly [largura: number, escala: number])[] = [
	[375, 0.7],
	[768, 1],
	[1280, 1],
];

/**
 * Folga mínima entre duas peças, em px.
 *
 * 16 é o vão que o olho precisa para ler duas peças como duas: separadas por
 * três pixels elas leem como uma só, e numa tela de alta densidade o
 * antisserrilhado fecha o vão.
 *
 * Os outros `2 × ANDA_SOZINHA` são o movimento: cada peça flutua sozinha, e
 * duas vizinhas podem flutuar UMA CONTRA A OUTRA. Sem somar isso, o teste
 * aprovaria um par que se encosta meio segundo depois de a página abrir — e
 * encostar é justamente o defeito que ele existe para pegar.
 */
const folga = (escala: number) => 16 + 2 * ANDA_SOZINHA * escala;

/**
 * No celular o VOO encolhe junto com a peça: a folha multiplica o caminho da
 * flutuação pela mesma escala de 70% que aplica na medida. Uma peça encolhida
 * voando o mesmo tanto que a do desktop pareceria agitada — e cobraria do
 * arranjo uma margem que a tela estreita não tem.
 */
function encostam(a: Caixa, b: Caixa, escala: number): boolean {
	const f = folga(escala);
	return (
		a.x < b.x + b.w + f &&
		b.x < a.x + a.w + f &&
		a.y < b.y + b.h + f &&
		b.y < a.y + a.h + f
	);
}

const nome = (p: Peca) => `${p.f} de ${p.d}px`;

/**
 * Quanto uma peça pode passar do topo da própria seção, em px.
 *
 * Menos que o menor respiro de seção da folha (`.lj-secao`: 44px no celular,
 * 64px a partir de 640px): o que sobe cai no espaço vazio do fim da seção de
 * cima, nunca no texto dela. Na primeira seção da página, o que fica acima é
 * o cabeçalho, que é `sticky` com `z-index: 30` e cobre a peça.
 */
const SOBE_NO_MAXIMO = 40;

/**
 * As peças que existem numa dada largura.
 *
 * `longe` não encolhe: SOME. É `display: none` abaixo de 768px, para o punhado
 * de peças que atravessariam a coluna de texto em tela estreita. Medi-las no
 * celular seria apertar o arranjo por causa de peças que ninguém vê ali — e
 * foi o que o teste fez na primeira versão, reprovando posições corretas.
 */
const naTela = (pecas: readonly Peca[], escala: number) =>
	escala < 1 ? pecas.filter(p => !p.longe) : pecas;

describe("os arranjos das formas do fundo", () => {
	for (const [arranjo, pecas] of Object.entries(ARRANJOS) as [ArranjoFormas, Peca[]][]) {
		describe(arranjo, () => {
			test("nenhuma peça encosta na outra", () => {
				for (const [largura, escala] of LARGURAS) {
					for (const altura of ALTURAS) {
						const vistas = naTela(pecas, escala);
						const caixas = vistas.map(p => caixaDaPeca(p, largura, altura, escala));
						for (let i = 0; i < caixas.length; i++) {
							for (let j = i + 1; j < caixas.length; j++) {
								assert.ok(
									!encostam(caixas[i]!, caixas[j]!, escala),
									`em ${largura}×${altura}px, ${nome(vistas[i]!)} encosta ` +
										`em ${nome(vistas[j]!)} — chapadas e da mesma família ` +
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
					/*
					 * O `top` positivo não basta mais: a peça que gira varre um
					 * círculo maior que ela, e a que voa sobe `ANDA_SOZINHA`. Uma
					 * cápsula a 7% do topo passa da borda da seção girando.
					 */
					for (const [largura, escala] of LARGURAS) {
						for (const altura of ALTURAS) {
							for (const p of naTela(pecas, escala)) {
								const c = caixaDaPeca(p, largura, altura, escala);
								const topo = c.y - ANDA_SOZINHA * escala;
								assert.ok(
									topo >= -SOBE_NO_MAXIMO,
									`em ${largura}×${altura}px, ${nome(p)} sobe ` +
										`${(-topo).toFixed(0)}px acima da seção girando e voando — ` +
										`passa do respiro e encosta no texto da seção de cima`,
								);
							}
						}
					}
				});
			}
		});
	}

	/**
	 * NINGUÉM É CORTADO PELOS LADOS.
	 *
	 * Do lado da seção não existe nada, então vazar ali parecia de graça — era
	 * assim de propósito, para o fundo parecer maior que a tela. O que aparece
	 * de verdade, porém, não é uma peça saindo: é MEIA PEÇA encostada numa
	 * borda reta, que o olho lê como recorte errado. O usuário pediu o fim
	 * disso em 2026-12-07, junto com o fim do corte na emenda.
	 *
	 * A margem precisa sobrar depois do movimento: a peça flutua sozinha e o
	 * ponteiro ainda a puxa, e os dois somados são `ANDA_SOZINHA` para cada
	 * lado.
	 */
	describe("nenhuma peça é cortada pelos lados", () => {
		for (const [arranjo, pecas] of Object.entries(ARRANJOS) as [ArranjoFormas, Peca[]][]) {
			test(arranjo, () => {
				for (const [largura, escala] of LARGURAS) {
					for (const altura of ALTURAS) {
						for (const p of naTela(pecas, escala)) {
							const c = caixaDaPeca(p, largura, altura, escala);
							const margem = MARGEM_LATERAL + ANDA_SOZINHA * escala;
							assert.ok(
								c.x >= margem,
								`em ${largura}px, ${nome(p)} começa em ${c.x.toFixed(0)}px — ` +
									`passa da margem esquerda e a borda da seção corta a peça`,
							);
							assert.ok(
								c.x + c.w <= largura - margem,
								`em ${largura}px, ${nome(p)} termina em ` +
									`${(c.x + c.w).toFixed(0)}px de ${largura} — passa da margem ` +
									`direita e a borda da seção corta a peça`,
							);
						}
					}
				}
			});
		}
	});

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
				for (const [largura, escala] of LARGURAS) {
					for (const hA of ALTURAS) {
						for (const hB of ALTURAS) {
							// A seção de baixo começa onde a de cima termina.
							const vA = naTela(ARRANJOS[acima], escala);
							const vB = naTela(ARRANJOS[abaixo], escala);
							const cima = vA.map(p => caixaDaPeca(p, largura, hA, escala));
							const baixo = vB.map(p => {
								const c = caixaDaPeca(p, largura, hB, escala);
								return { ...c, y: c.y + hA };
							});
							for (let i = 0; i < cima.length; i++) {
								for (let j = 0; j < baixo.length; j++) {
									assert.ok(
										!encostam(cima[i]!, baixo[j]!, escala),
										`em ${largura}px, com ${acima} de ${hA}px sobre ` +
											`${abaixo} de ${hB}px, ${nome(vA[i]!)} ` +
											`encosta em ${nome(vB[j]!)} na emenda — ` +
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

/**
 * A guarda do texto: peça de cor nunca passa por trás de uma frase.
 *
 * A medição de verdade é na página (`formas-guarda.tsx`), porque o texto só
 * tem lugar depois que a página assenta. O que se prova aqui é a conta que
 * ela usa — o tom de cada peça, o alcance e o encontro com a linha de texto.
 */
describe("guarda do texto", () => {
	test("areia e palco são fundo; o resto é acento", () => {
		assert.equal(tomDaPeca({ cor: "var(--lj-areia)" }), "fundo");
		assert.equal(tomDaPeca({ cor: "var(--lj-palco)" }), "fundo");
		assert.equal(tomDaPeca({ cor: "var(--lj-acao)" }), "acento");
		assert.equal(tomDaPeca({ cor: "var(--lj-navy-suave)" }), "acento");
	});

	test("as peças grandes do papel são todas de fundo", () => {
		// Uma peça grande de cor atrás de texto é o que a regra proíbe; a guarda
		// a rebaixaria quase sempre, e aí o arranjo mentiria sobre a cor dela.
		const escuros: readonly ArranjoFormas[] = ["navy", "rodape"];
		for (const [arranjo, pecas] of Object.entries(ARRANJOS) as [ArranjoFormas, Peca[]][]) {
			if (escuros.includes(arranjo)) continue;
			for (const p of pecas) {
				if (p.d < 100) continue;
				assert.equal(tomDaPeca(p), "fundo", `${arranjo}: ${p.f} de ${p.d}px em ${p.cor}`);
			}
		}
	});

	test("o alcance soma o voo na escala, o puxão onde há ponteiro e a folga", () => {
		assert.equal(
			alcanceDaPeca({ escala: 1, cursor: true, parada: false }),
			ANDA_SOZINHA + PUXAO + FOLGA_DO_TEXTO,
		);
		assert.equal(
			alcanceDaPeca({ escala: 0.7, cursor: false, parada: false }),
			ANDA_SOZINHA * 0.7 + FOLGA_DO_TEXTO,
		);
		// Com movimento reduzido a peça não anda: só a folga.
		assert.equal(alcanceDaPeca({ escala: 1, cursor: true, parada: true }), FOLGA_DO_TEXTO);
	});

	const peca: Caixa = { x: 100, y: 100, w: 30, h: 30 };

	test("texto dentro do alcance encosta; fora dele, não", () => {
		const linha = (x: number): Caixa => ({ x, y: 110, w: 200, h: 20 });
		// A linha começa 20px à direita da peça: com 26 de alcance, encosta.
		assert.equal(encostaEmTexto(peca, 26, [linha(150)]), true);
		// Com 16 de alcance (celular, sem ponteiro), não.
		assert.equal(encostaEmTexto(peca, 16, [linha(150)]), false);
	});

	test("texto por cima da peça encosta mesmo com alcance zero", () => {
		assert.equal(encostaEmTexto(peca, 0, [{ x: 90, y: 112, w: 80, h: 18 }]), true);
	});

	test("sem texto nenhum, nada encosta", () => {
		assert.equal(encostaEmTexto(peca, 60, []), false);
	});
});
