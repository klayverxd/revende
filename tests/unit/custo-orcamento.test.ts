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
