import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { calcularCusto, precoPorPeca, type EntradaCusto } from "@/modules/custo/calcular";
import { piso, type Canal } from "@/modules/custo/preco";
import {
	mensagemWhatsApp,
	montarOrcamento,
	type EntradaOrcamento,
} from "@/modules/custo/orcamento";

/**
 * Entrada que dá uma conta redonda: 1h de impressora, 100g a R$100/kg,
 * 10 unidades. Os números exatos não importam — o que importa é que o texto
 * carregue EXATAMENTE o que a tabela calcularia, porque a razão de o módulo
 * existir é não digitar preço de novo.
 */
const BASE: EntradaCusto = {
	placas: [{ horas: 1, materiais: [{ quantidade: 0.1, precoPorUnidade: 100 }] }],
	unidades: 10,
	potenciaWatts: 200,
	depreciacaoHora: 0.2,
	precoKwh: 1,
	pctFalhas: 0,
};

const DIRETO: Canal = { id: "direto", nome: "Venda direta", comissaoFrac: 0, taxaFixa: 0 };

const custo = calcularCusto(BASE);
const centavos = (v: number) => Math.round(v * 100) / 100;

function entrada(over: Partial<EntradaOrcamento> = {}): EntradaOrcamento {
	return {
		custo,
		canal: DIRETO,
		markups: [100, 200, 300],
		markupSugerido: 300,
		piso: piso(custo, 80),
		quantidade: 10,
		nome: "Topo de bolo",
		...over,
	};
}

describe("orçamento", () => {
	test("o preço de cada linha é o da tabela, em centavos", () => {
		const o = montarOrcamento(entrada());
		for (const linha of o.linhas) {
			assert.equal(
				linha.preco,
				centavos(precoPorPeca(custo, linha.markupPct).preco),
				`markup ${linha.markupPct}`,
			);
		}
	});

	/**
	 * O motivo de arredondar: quem lê a mensagem multiplica o preço da peça
	 * pela quantidade, de cabeça. Com a fração cheia o total do lote saía
	 * quatro centavos acima da conta de cabeça — e a de cabeça é a certa,
	 * porque não se cobra fração de centavo por peça.
	 */
	test("o total do lote fecha com o preço da peça vezes a quantidade", () => {
		const o = montarOrcamento(entrada());
		const sugerida = o.linhas.find(l => l.sugerido)!;
		const texto = mensagemWhatsApp(o);
		const esperado = centavos(sugerida.preco * o.quantidade)
			.toFixed(2)
			.replace(".", ",");
		assert.ok(texto.includes(`R$ ${esperado}.`), `${texto}
esperado ${esperado}`);
	});

	/**
	 * Num canal com comissão o preço SOBE para o ganho continuar o mesmo. Se
	 * alguém trocar o canal no seletor, a mensagem tem de acompanhar.
	 */
	test("canal com comissão muda o preço, não o ganho", () => {
		const shopee: Canal = { id: "s", nome: "Shopee", comissaoFrac: 0.2, taxaFixa: 4 };
		const direto = montarOrcamento(entrada()).linhas[0];
		const comTaxa = montarOrcamento(entrada({ canal: shopee })).linhas[0];

		assert.ok(comTaxa.preco > direto.preco, "o preço precisa subir");
		assert.equal(comTaxa.ganho, direto.ganho, "o ganho é o mesmo");
	});

	test("marca o markup sugerido e o que fura o mínimo", () => {
		const o = montarOrcamento(entrada({ markups: [10, 100, 300], markupSugerido: 300 }));
		assert.deepEqual(
			o.linhas.map(l => l.sugerido),
			[false, false, true],
		);
		// 10% está muito abaixo do piso de 80%.
		assert.equal(o.linhas[0].abaixoDoMinimo, true);
		assert.equal(o.linhas[2].abaixoDoMinimo, false);
	});

	test("sem nome, o orçamento ainda tem título", () => {
		assert.equal(montarOrcamento(entrada({ nome: "   " })).nome, "Orçamento");
	});

	test("quantidade nunca é zero nem fracionária", () => {
		assert.equal(montarOrcamento(entrada({ quantidade: 0 })).quantidade, 1);
		assert.equal(montarOrcamento(entrada({ quantidade: 2.4 })).quantidade, 2);
	});
});

describe("mensagem de WhatsApp", () => {
	const texto = mensagemWhatsApp(montarOrcamento(entrada()));

	test("tem o nome em negrito e o canal no título da lista", () => {
		assert.ok(texto.startsWith("*Topo de bolo*"), texto.slice(0, 40));
		assert.ok(texto.includes("*Preço por peça — Venda direta*"));
	});

	test("uma linha por markup, com preço e ganho", () => {
		for (const pct of [100, 200, 300]) {
			const linha = texto.split("\n").find(l => l.startsWith(`• ${pct}%`));
			assert.ok(linha, `faltou a linha de ${pct}%`);
			assert.match(linha, /R\$ [\d.,]+ \(ganha R\$ [\d.,]+\)/);
		}
	});

	test("o valor no texto é o valor calculado, em reais", () => {
		const esperado = centavos(precoPorPeca(custo, 300).preco);
		const linha = texto.split("\n").find(l => l.startsWith("• 300%"))!;
		// Reconstrói o número a partir do texto: é a prova de que ninguém
		// digitou nada no caminho.
		const achado = linha.match(/— R\$ ([\d.]+),(\d{2})/)!;
		const valor = Number(`${achado[1].replaceAll(".", "")}.${achado[2]}`);
		assert.equal(valor, esperado);
	});

	test("marca o sugerido e avisa do mínimo", () => {
		assert.ok(texto.includes("← o nosso"));
		assert.match(texto, /Não fechar abaixo de R\$ [\d.,]+ \(80%\)/);
	});

	test("o total do lote aparece quando há lote", () => {
		assert.match(texto, /O lote de 10 a 300%: R\$ [\d.,]+/);
	});

	test("peça única não fala em lote", () => {
		const um = mensagemWhatsApp(montarOrcamento(entrada({ quantidade: 1 })));
		assert.ok(!um.includes("O lote"), um);
		assert.ok(um.includes("1 peça"));
	});

	/**
	 * O WhatsApp só entende `*negrito*`, `_itálico_` e `~riscado~`. Qualquer
	 * outro markdown aparece literal — `#` e `|` no meio de uma mensagem são
	 * o jeito mais rápido de a conversa parecer um erro de sistema.
	 */
	test("nada de markdown que o WhatsApp não entende", () => {
		assert.ok(!/^#/m.test(texto), "cabeçalho de markdown");
		assert.ok(!texto.includes("|"), "tabela de markdown");
		assert.ok(!texto.includes("**"), "negrito de markdown");
	});

	test("sem caractere invisível, que vira quadradinho no celular", () => {
		assert.ok(!/[   ​]/.test(texto));
	});
});

/**
 * A mensagem é o que SOBREVIVE ao cálculo.
 *
 * A calculadora esquece tudo ao recarregar. Duas semanas depois, "ficou
 * R$ 5,12" é um número sem conta atrás: ninguém sabe se era PLA a R$105/kg
 * ou PETG a R$140/kg, nem se a argola estava dentro. Por isso o material e
 * os componentes entram no texto — não como enfeite, como prova.
 */
describe("de onde veio o custo", () => {
	const PLA = { nome: "PLA Branco", precoPorUnidade: 105, unidade: "kg" };
	const PESO = { quantidade: 70, sufixo: "g" };

	test("diz com que material o preço foi fechado, e a que preço", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ materias: [PLA] })));
		assert.ok(t.includes("PLA Branco"), t);
		assert.ok(t.includes("R$ 105,00/kg"), t);
	});

	test("sem material escolhido, a linha nem aparece", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada()));
		assert.ok(!t.includes("/kg"), t);
	});

	/** Lido ao lado da balança: "0,07 kg" ninguém reconhece. */
	test("o peso vai na unidade de quem pesa", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ peso: PESO })));
		assert.ok(t.includes("70 g"), t);
		assert.ok(!t.includes("0,07 kg"), t);
	});

	/**
	 * "11 peças · 70 g" sem o "no lote" se lê como 70 g CADA — dez vezes o
	 * rolo. Com uma peça só não há o que confundir, e o rótulo vira ruído.
	 */
	test("o peso diz que é do lote quando há lote", () => {
		const varias = mensagemWhatsApp(montarOrcamento(entrada({ peso: PESO })));
		assert.ok(varias.includes("70 g no lote"), varias);

		const uma = mensagemWhatsApp(
			montarOrcamento(entrada({ peso: PESO, quantidade: 1 }))
		);
		assert.ok(uma.includes("70 g"), uma);
		assert.ok(!uma.includes("no lote"), uma);
	});

	/** Placa ainda não preenchida não é uma peça que não pesa. */
	test("peso zerado não vira linha", () => {
		const t = mensagemWhatsApp(
			montarOrcamento(entrada({ peso: { quantidade: 0, sufixo: "g" } }))
		);
		assert.ok(!t.includes("0 g"), t);
	});

	/**
	 * Quantidade, peso e tempo são a impressão em três números, e vêm antes
	 * do dinheiro: respondem o que se pergunta logo depois do preço — cabe
	 * no rolo que sobrou, e quando a impressora fica livre.
	 */
	test("quantidade, peso e tempo vêm juntos, antes do custo", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ peso: PESO })));
		const linha = t.split("\n").find(l => l.includes("peças"))!;
		const iQtd = linha.indexOf("10 peças");
		const iPeso = linha.indexOf("70 g");
		const iTempo = linha.indexOf("de impressora");
		const iCusto = linha.indexOf("custo R$");
		assert.ok(iQtd >= 0 && iQtd < iPeso, linha);
		assert.ok(iPeso < iTempo, linha);
		assert.ok(iTempo < iCusto, linha);
	});

	/**
	 * Energia e depreciação são por hora da máquina escolhida: o mesmo tempo
	 * custa outro valor em outra impressora. O nome vai colado no tempo.
	 */
	test("diz em que impressora o tempo foi precificado", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ impressora: "Kobra X" })));
		const linha = t.split("\n").find(l => l.includes("peças"))!;
		assert.ok(linha.includes("1h na Kobra X"), linha);
		assert.ok(!linha.includes("de impressora"), linha);
	});

	test("sem impressora informada, fica o texto de antes", () => {
		for (const impressora of [undefined, null, "", "   "]) {
			const t = mensagemWhatsApp(montarOrcamento(entrada({ impressora })));
			assert.ok(t.includes("1h de impressora"), t);
		}
	});

	/** Sem tempo, a máquina não entrou na conta: citar o nome dela seria enganar. */
	test("sem tempo de impressão, a impressora não aparece", () => {
		const semTempo = calcularCusto({
			...BASE,
			placas: [{ horas: 0, materiais: [{ quantidade: 0.1, precoPorUnidade: 100 }] }],
		});
		const t = mensagemWhatsApp(
			montarOrcamento(entrada({ custo: semTempo, impressora: "Kobra X" }))
		);
		assert.ok(!t.includes("Kobra X"), t);
	});

	test("lista os componentes um a um, com o total por peça", () => {
		const t = mensagemWhatsApp(
			montarOrcamento(
				entrada({
					componentes: [
						{ nome: "Argola", quantidadePorPeca: 1, custoUnitario: 0.35 },
						{ nome: "Ímã", quantidadePorPeca: 2, custoUnitario: 0.4 },
					],
				})
			)
		);
		assert.ok(t.includes("Argola R$ 0,35"), t);
		assert.ok(t.includes("Ímã 2× R$ 0,40"), t);
		// 0,35 + 2 × 0,40
		assert.ok(t.includes("R$ 1,15 por peça"), t);
	});

	/**
	 * Linha em branco existe na tela porque alguém clicou em "adicionar" e
	 * ainda não preencheu. Listá-la faria a conversa discutir um item que
	 * não custa nada.
	 */
	test("linha vazia não entra na mensagem", () => {
		const t = mensagemWhatsApp(
			montarOrcamento(
				entrada({
					componentes: [
						{ nome: "Argola", quantidadePorPeca: 1, custoUnitario: 0.35 },
						{ nome: "", quantidadePorPeca: 1, custoUnitario: 0 },
						{ nome: "Sem quantidade", quantidadePorPeca: 0, custoUnitario: 9 },
					],
				})
			)
		);
		assert.ok(t.includes("Argola"), t);
		assert.ok(!t.includes("Sem quantidade"), t);
		assert.ok(t.includes("R$ 0,35 por peça"), t);
	});

	test("sem componentes, a linha nem aparece", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada()));
		assert.ok(!t.includes("Componentes:"), t);
	});

	test("as duas linhas ficam coladas no custo, antes dos preços", () => {
		const t = mensagemWhatsApp(
			montarOrcamento(
				entrada({
					materias: [PLA],
					componentes: [{ nome: "Argola", quantidadePorPeca: 1, custoUnitario: 0.35 }],
				})
			)
		);
		const linhas = t.split("\n");
		const iCusto = linhas.findIndex(l => l.includes("custo R$"));
		const iMateria = linhas.findIndex(l => l.includes("PLA Branco"));
		const iComp = linhas.findIndex(l => l.startsWith("Componentes:"));
		const iPrecos = linhas.findIndex(l => l.startsWith("*Preço por peça"));
		assert.ok(iCusto < iMateria && iMateria < iComp && iComp < iPrecos, t);
	});
});

/**
 * Placas em materiais diferentes: a mensagem lista cada um.
 *
 * "PLA e PETG, 200 g" não refaz a conta — 120 g a R$105/kg mais 80 g a
 * R$140/kg é outro custo que 200 g de qualquer um dos dois. Cada material
 * leva o seu quanto; com um só, o quanto continua no cabeçalho.
 */
describe("vários materiais", () => {
	const PLA = {
		nome: "PLA Branco",
		precoPorUnidade: 105,
		unidade: "kg",
		quantidade: 120,
		sufixo: "g",
	};
	const PETG = {
		nome: "PETG Preto",
		precoPorUnidade: 140,
		unidade: "kg",
		quantidade: 80,
		sufixo: "g",
	};

	test("uma linha por material, com quanto dele e a que preço", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ materias: [PLA, PETG] })));
		const linhas = t.split("\n");
		assert.ok(linhas.includes("PLA Branco 120 g · R$ 105,00/kg"), t);
		assert.ok(linhas.includes("PETG Preto 80 g · R$ 140,00/kg"), t);
	});

	test("na ordem em que vieram, coladas no custo", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ materias: [PLA, PETG] })));
		const linhas = t.split("\n");
		const iCusto = linhas.findIndex(l => l.includes("custo R$"));
		const iPla = linhas.findIndex(l => l.startsWith("PLA Branco"));
		const iPetg = linhas.findIndex(l => l.startsWith("PETG Preto"));
		assert.deepEqual([iPla - iCusto, iPetg - iCusto], [1, 2], t);
	});

	test("com um material só, o quanto fica no cabeçalho, como sempre", () => {
		const t = mensagemWhatsApp(montarOrcamento(entrada({ materias: [PLA] })));
		assert.ok(t.split("\n").includes("PLA Branco · R$ 105,00/kg"), t);
	});

	/** Placa ainda não preenchida não é material que entra na peça. */
	test("material com zero não entra quando há outro com peso", () => {
		const t = mensagemWhatsApp(
			montarOrcamento(entrada({ materias: [PLA, { ...PETG, quantidade: 0 }] }))
		);
		assert.ok(!t.includes("PETG"), t);
		// Sobrou um: volta ao formato de um material só.
		assert.ok(t.split("\n").includes("PLA Branco · R$ 105,00/kg"), t);
	});

	test("sem peso em nenhum, os materiais continuam dizendo o preço", () => {
		const t = mensagemWhatsApp(
			montarOrcamento(
				entrada({ materias: [{ ...PLA, quantidade: 0 }, { ...PETG, quantidade: 0 }] })
			)
		);
		assert.ok(t.includes("R$ 105,00/kg") && t.includes("R$ 140,00/kg"), t);
	});
});
