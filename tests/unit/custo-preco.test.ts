import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	calcularCusto,
	markupDoPreco,
	precoPorPeca,
	type EntradaCusto,
} from "@/modules/custo/calcular";
import {
	abaixoDoPiso,
	faixaDaMargem,
	lucroNoConsignado,
	MARGEM_IDEAL,
	lucroPorHora,
	markupParaQuantidade,
	normalizarFaixas,
	piso,
	precosDeCatalogo,
	QTD_MINIMA_ATACADO_PADRAO,
	ordenarFaixasCanal,
	precoNoCanal,
	rotuloTaxa,
	type Canal,
	type FaixaAtacado,
} from "@/modules/custo/preco";

const BASE: EntradaCusto = {
	placas: [{ horas: 1, materiais: [{ quantidade: 0.1, precoPorUnidade: 100 }] }],
	unidades: 10,
	potenciaWatts: 200,
	depreciacaoHora: 0.2,
	precoKwh: 1,
	pctFalhas: 0,
};

const centavos = (v: number) => Math.round(v * 100) / 100;

describe("piso de preço", () => {
	const custo = calcularCusto(BASE);
	const p = piso(custo, 80);

	test("o piso é custo mais o markup mínimo", () => {
		assert.equal(centavos(p.preco), centavos(custo.unidade.total * 1.8));
	});

	/**
	 * O caso que o piso existe para pegar: 30% de desconto sobre um markup de
	 * 40% deixa a peça saindo quase no custo, e nada avisava.
	 */
	test("promoção que fura o piso é acusada", () => {
		const cheio = custo.unidade.total * 1.4;
		assert.equal(abaixoDoPiso(cheio * 0.7, p), true);
	});

	test("preço no piso exato não é violação", () => {
		assert.equal(abaixoDoPiso(p.preco, p), false);
	});

	test("um centavo de tolerância, para a conta não dar alarme falso", () => {
		assert.equal(abaixoDoPiso(p.preco - 0.005, p), false);
		assert.equal(abaixoDoPiso(p.preco - 0.5, p), true);
	});
});

describe("margem ideal: 65% no atacado, 75% no varejo", () => {
	const custo = calcularCusto(BASE);
	const margem = (markup: number) => precoPorPeca(custo, markup).margemSobrePreco;

	test("o atacado é o piso da faixa e o varejo é o teto", () => {
		assert.deepEqual(MARGEM_IDEAL, { atacado: 0.65, varejo: 0.75 });
	});

	/** A escada da tabela: 200%, 250% e 300% caem dentro; 300% é o teto exato. */
	test("cada degrau da escada cai na faixa certa", () => {
		assert.equal(faixaDaMargem(margem(100)), "abaixo"); // 50%
		assert.equal(faixaDaMargem(margem(150)), "abaixo"); // 60%
		assert.equal(faixaDaMargem(margem(200)), "ideal"); // 66,7%
		assert.equal(faixaDaMargem(margem(250)), "ideal"); // 71,4%
		assert.equal(faixaDaMargem(margem(300)), "ideal"); // 75%
		assert.equal(faixaDaMargem(margem(400)), "acima"); // 80%
	});

	test("as bordas contam como ideal, mesmo com a conta em ponto flutuante", () => {
		assert.equal(faixaDaMargem(margem(1300 / 7)), "ideal"); // 65% pelo markup de 185,7…%
		assert.equal(faixaDaMargem(0.65), "ideal");
		assert.equal(faixaDaMargem(0.75), "ideal");
		assert.equal(faixaDaMargem(0.649), "abaixo");
		assert.equal(faixaDaMargem(0.751), "acima");
	});

	/**
	 * Por que a faixa é conferida linha a linha e não virou um markup fixo:
	 * a argola entra no preço pelo custo, e o mesmo 300% deixa de dar 75%.
	 */
	test("com componente repassado, o mesmo markup dá margem menor", () => {
		const comArgola = calcularCusto({
			...BASE,
			insumos: [{ quantidadePorUnidade: 1, custoUnitario: 2 }],
		});
		const m = precoPorPeca(comArgola, 300).margemSobrePreco;
		assert.ok(m < 0.75);
		assert.equal(faixaDaMargem(m), "abaixo");
	});
});

describe("faixas de atacado", () => {
	const faixas: FaixaAtacado[] = [
		{ aPartirDe: 10, markupPct: 200 },
		{ aPartirDe: 50, markupPct: 150 },
		{ aPartirDe: 100, markupPct: 120 },
	];

	test("quem compra pouco paga varejo", () => {
		assert.equal(markupParaQuantidade(faixas, 3, 300), 300);
		assert.equal(markupParaQuantidade(faixas, 9, 300), 300);
	});

	test("vale a maior faixa que couber", () => {
		assert.equal(markupParaQuantidade(faixas, 10, 300), 200);
		assert.equal(markupParaQuantidade(faixas, 49, 300), 200);
		assert.equal(markupParaQuantidade(faixas, 50, 300), 150);
		assert.equal(markupParaQuantidade(faixas, 500, 300), 120);
	});

	test("sem faixa cadastrada, é sempre varejo", () => {
		assert.equal(markupParaQuantidade([], 1000, 300), 300);
	});

	test("ordem de cadastro não importa", () => {
		const bagunca = [...faixas].reverse();
		assert.equal(markupParaQuantidade(bagunca, 60, 300), 150);
	});

	test("normalizar ordena e tira repetida", () => {
		const r = normalizarFaixas([
			{ aPartirDe: 50, markupPct: 150 },
			{ aPartirDe: 10, markupPct: 200 },
			{ aPartirDe: 50, markupPct: 140 },
			{ aPartirDe: 0, markupPct: 999 },
		]);
		assert.deepEqual(
			r.map(f => [f.aPartirDe, f.markupPct]),
			[
				[10, 200],
				[50, 140],
			],
		);
	});
});

describe("consignado: a loja diz o preço, você descobre o lucro", () => {
	const custo = calcularCusto(BASE);

	test("comissão sai do preço de prateleira", () => {
		const r = lucroNoConsignado(custo, 10, 0.3);
		assert.equal(centavos(r.comissao), 3);
		assert.equal(centavos(r.recebido), 7);
	});

	test("lucro é o recebido menos o custo real", () => {
		const r = lucroNoConsignado(custo, 10, 0.3);
		assert.equal(centavos(r.lucro), centavos(7 - custo.unidade.total));
	});

	/** O caso que importa: a loja oferece um preço que não paga a peça. */
	test("preço que não cobre o custo é acusado, com markup negativo", () => {
		const r = lucroNoConsignado(custo, custo.unidade.total, 0.3);
		assert.equal(r.abaixoDoCusto, true);
		assert.ok(r.markupReal < 0);
	});

	test("sem comissão, recebido é o preço inteiro", () => {
		const r = lucroNoConsignado(custo, 10, 0);
		assert.equal(r.recebido, 10);
		assert.equal(r.comissao, 0);
	});

	test("comissão fora da faixa não quebra a conta", () => {
		assert.equal(lucroNoConsignado(custo, 10, 2).recebido, 0);
		assert.equal(lucroNoConsignado(custo, 10, -1).recebido, 10);
	});
});

describe("preço no canal", () => {
	const shopee: Canal = {
		id: "shopee",
		nome: "Shopee",
		comissaoFrac: 0.2,
		taxaFixa: 4,
	};

	/**
	 * A conta inversa, que é onde quase todo mundo erra: somar 20% ao preço
	 * NÃO devolve 20% de comissão, porque a comissão incide sobre o final.
	 */
	test("o preço pedido devolve exatamente o líquido desejado", () => {
		const r = precoNoCanal(10, shopee);
		assert.equal(centavos(r.liquido), 10);
		assert.equal(centavos(r.preco), 17.5);
	});

	test("somar a comissão ao preço seria errado, e o teste mostra quanto", () => {
		const ingenuo = 10 * 1.2 + 4; // 16 — e recebe só 8,80
		const liquidoDoIngenuo = ingenuo - (ingenuo * 0.2 + 4);
		assert.ok(liquidoDoIngenuo < 10);
		assert.equal(centavos(liquidoDoIngenuo), 8.8);
	});

	/**
	 * O preço sai com centavos, sem fechar em inteiro nem em ,90. Arredondar
	 * colapsava linhas inteiras da tabela: com custo de R$0,86, 50% e 100% de
	 * lucro davam o mesmo preço.
	 */
	test("markups diferentes dão preços diferentes", () => {
		const precos = [50, 100, 150, 200, 250, 300, 400].map(
			pct => precoNoCanal(0.86 * (1 + pct / 100), shopee).preco,
		);
		assert.equal(new Set(precos.map(p => centavos(p))).size, precos.length);
	});

	test("canal sem comissão nem taxa é o preço direto", () => {
		const direto: Canal = {
			id: "direto",
			nome: "Direto",
			comissaoFrac: 0,
			taxaFixa: 0,
		};
		assert.equal(precoNoCanal(25, direto).preco, 25);
	});

	test("comissão absurda não faz dividir por zero", () => {
		const r = precoNoCanal(10, { ...shopee, comissaoFrac: 1.5 });
		assert.ok(Number.isFinite(r.preco));
	});
});

describe("lucro por hora de máquina", () => {
	test("o lote inteiro dividido pelas horas que ocupou", () => {
		const custo = calcularCusto(BASE);
		assert.equal(centavos(lucroPorHora(custo, 2)), 20);
	});

	test("sem horas, zero — não divide por zero", () => {
		const custo = calcularCusto({ ...BASE, placas: [{ horas: 0, materiais: [] }] });
		assert.equal(lucroPorHora(custo, 5), 0);
	});
});

describe("mão de obra, insumos, embalagem e modelagem", () => {
	const completo = calcularCusto({
		...BASE,
		maoDeObra: [
			{ minutosPorUnidade: 6, valorHora: 20 },
			{ minutosPorUnidade: 3, valorHora: 20 },
		],
		insumos: [
			{ quantidadePorUnidade: 1, custoUnitario: 0.5 },
			{ quantidadePorUnidade: 2, custoUnitario: 0.25 },
		],
		embalagemPorUnidade: 0.4,
		modelagemHoras: 2,
		modelagemValorHora: 50,
	});

	test("mão de obra é por unidade: 9 minutos a R$20/h", () => {
		assert.equal(centavos(completo.unidade.maoDeObra), 3);
		assert.equal(centavos(completo.lote.maoDeObra), 30);
	});

	test("insumos somam quantidade × custo, por unidade", () => {
		assert.equal(centavos(completo.unidade.insumos), 1);
	});

	test("embalagem é por unidade", () => {
		assert.equal(centavos(completo.lote.embalagem), 4);
	});

	/**
	 * Modelagem é do LOTE e rateada: quem imprime 10 paga dez vezes mais por
	 * peça do que quem imprime 100. É o que faz a peça personalizada ser cara
	 * em tiragem pequena.
	 */
	test("modelagem é do lote e dilui com a quantidade", () => {
		assert.equal(centavos(completo.lote.modelagem), 100);
		assert.equal(centavos(completo.unidade.modelagem), 10);

		const lote100 = calcularCusto({
			...BASE,
			unidades: 100,
			modelagemHoras: 2,
			modelagemValorHora: 50,
		});
		assert.equal(centavos(lote100.unidade.modelagem), 1);
	});

	test("as parcelas novas fecham com o total", () => {
		const u = completo.unidade;
		const soma =
			u.material +
			u.energia +
			u.depreciacao +
			u.falhas +
			u.maoDeObra +
			u.insumos +
			u.embalagem +
			u.modelagem +
			u.extra;
		assert.ok(Math.abs(soma - u.total) < 1e-9);
	});

	test("nada informado é zero, não NaN", () => {
		const vazio = calcularCusto(BASE);
		assert.equal(vazio.unidade.maoDeObra, 0);
		assert.equal(vazio.unidade.insumos, 0);
		assert.equal(vazio.unidade.embalagem, 0);
		assert.equal(vazio.unidade.modelagem, 0);
	});
});

describe("canal com faixas por preço", () => {
	/** A tabela real da Shopee: a taxa muda quando o anúncio passa de R$79,99. */
	const shopeeFaixas: Canal = {
		id: "shopee",
		nome: "Shopee",
		comissaoFrac: 0.2,
		taxaFixa: 4,
		faixas: [
			{ ateValor: 79.99, comissaoFrac: 0.2, taxaFixa: 4 },
			{ ateValor: null, comissaoFrac: 0.14, taxaFixa: 20 },
		],
	};

	test("preço pequeno fica na primeira faixa", () => {
		const r = precoNoCanal(10, shopeeFaixas);
		assert.equal(centavos(r.preco), 17.5);
		assert.equal(r.rotulo, "20% + R$ 4,00");
	});

	/**
	 * O caso que a busca por faixa existe para resolver: pela faixa de baixo o
	 * preço daria R$130, que não cabe nela. A faixa de cima é a que vale.
	 */
	test("quando o preço estoura a faixa, passa para a seguinte", () => {
		const r = precoNoCanal(100, shopeeFaixas);
		assert.ok(r.preco > 79.99);
		assert.equal(centavos(r.preco), centavos((100 + 20) / 0.86));
		assert.equal(r.rotulo, "14% + R$ 20,00");
	});

	test("o líquido sai certo em qualquer faixa", () => {
		for (const alvo of [5, 50, 79, 100, 400]) {
			const r = precoNoCanal(alvo, shopeeFaixas);
			assert.ok(Math.abs(r.liquido - alvo) < 0.01, `líquido de ${alvo}`);
		}
	});

	test("faixas fora de ordem dão o mesmo resultado", () => {
		const bagunca: Canal = { ...shopeeFaixas, faixas: [...shopeeFaixas.faixas!].reverse() };
		assert.equal(precoNoCanal(10, bagunca).preco, precoNoCanal(10, shopeeFaixas).preco);
	});

	test("sem faixas, vale a comissão do canal", () => {
		const r = precoNoCanal(10, { ...shopeeFaixas, faixas: [] });
		assert.equal(centavos(r.preco), 17.5);
	});

	test("rótulo diz o que foi cobrado", () => {
		assert.equal(rotuloTaxa(0.2, 4), "20% + R$ 4,00");
		assert.equal(rotuloTaxa(0.3, 0), "30%");
		assert.equal(rotuloTaxa(0, 0), "sem taxa");
		assert.equal(rotuloTaxa(0, 2.5), "R$ 2,50");
	});

	test("ordenar põe a faixa sem teto por último", () => {
		const r = ordenarFaixasCanal([
			{ ateValor: null, comissaoFrac: 0.14, taxaFixa: 20 },
			{ ateValor: 79.99, comissaoFrac: 0.2, taxaFixa: 4 },
		]);
		assert.deepEqual(r.map(f => f.ateValor), [79.99, null]);
	});
});

/**
 * O produto novo nasce precificado.
 *
 * O cadastro tinha dois campos de preço em branco logo abaixo de um custo
 * recém-calculado, e a conta que preenche os dois é sempre a mesma. Feita de
 * cabeça, toda vez, com chance de errar — e preço errado no catálogo não dá
 * erro em lugar nenhum, só sai barato.
 */
describe("preços de catálogo", () => {
	test("markup não é margem: 300% é custo × 4", () => {
		const p = precosDeCatalogo(2, 300, 200)!;
		assert.equal(p.varejo, 8);
		assert.equal(p.atacado, 6);
	});

	test("o preço sai em centavos fechados", () => {
		const p = precosDeCatalogo(0.86, 300, 200)!;
		assert.equal(p.varejo, 3.44);
		assert.equal(p.atacado, 2.58);
	});

	test("o atacado já vem com a quantidade mínima", () => {
		assert.equal(precosDeCatalogo(1, 300, 200)!.qtdMinimaAtacado, QTD_MINIMA_ATACADO_PADRAO);
		assert.equal(QTD_MINIMA_ATACADO_PADRAO, 10);
	});

	/**
	 * Preço sugerido sem custo atrás é chute. E chute preenchido pelo sistema
	 * é pior do que campo vazio, porque parece conta.
	 */
	test("sem custo não sugere nada", () => {
		assert.equal(precosDeCatalogo(0, 300, 200), null);
		assert.equal(precosDeCatalogo(-1, 300, 200), null);
		assert.equal(precosDeCatalogo(Number.NaN, 300, 200), null);
	});

	test("markup negativo não vira desconto", () => {
		const p = precosDeCatalogo(5, -50, -50)!;
		assert.equal(p.varejo, 5);
		assert.equal(p.atacado, 5);
	});

	/** O atacado precisa caber abaixo do varejo, senão a faixa não faz sentido. */
	test("o atacado fica abaixo do varejo com os markups de fábrica", () => {
		const p = precosDeCatalogo(3.5, 300, 200)!;
		assert.ok(p.atacado < p.varejo, `${p.atacado} / ${p.varejo}`);
	});
});

/**
 * Componentes entram no preço PELO CUSTO, sem markup (decisão do usuário,
 * 2026-12-07) — e piso, caminho inverso, consignado e catálogo concordam com
 * a tabela.
 *
 * BASE: 1h, 100 g a R$100/kg, 200 W a R$1/kWh, R$0,20/h, sem falhas, 10
 * peças: a impressão dá (10 + 0,20 + 0,20) ÷ 10 = R$1,04 por peça. Com uma
 * argola de R$0,36 por peça, o custo é R$1,40.
 */
describe("componentes fora do markup", () => {
	const custo = calcularCusto({
		...BASE,
		insumos: [{ quantidadePorUnidade: 1, custoUnitario: 0.36 }],
	});

	test("o custo da peça inclui a argola", () => {
		assert.equal(centavos(custo.unidade.total), 1.4);
	});

	test("300%: 1,04 × 4 + 0,36 = R$4,52 — e o ganho é só o da impressão", () => {
		const p = precoPorPeca(custo, 300);
		assert.equal(centavos(p.preco), 4.52);
		assert.equal(centavos(p.ganho), 3.12);
	});

	/** Calculado sobre o custo inteiro, o piso dava 1,40 × 1,8 = R$2,52. */
	test("o piso é o preço da tabela no markup mínimo: 1,04 × 1,8 + 0,36", () => {
		assert.equal(centavos(piso(custo, 80).preco), 2.23);
		assert.equal(piso(custo, 80).preco, precoPorPeca(custo, 80).preco);
	});

	test("a linha do markup mínimo não fura o próprio piso", () => {
		assert.equal(abaixoDoPiso(precoPorPeca(custo, 80).preco, piso(custo, 80)), false);
	});

	test("do preço de volta para o markup, com argola", () => {
		for (const pct of [100, 250, 300]) {
			const p = precoPorPeca(custo, pct);
			assert.equal(Math.round(markupDoPreco(custo, p.preco)), pct);
		}
	});

	test("consignado: o lucro desconta a argola; o markup é sobre a impressão", () => {
		const r = lucroNoConsignado(custo, 5, 0);
		// 5 − 1,40 = 3,60 de lucro; 3,60 ÷ 1,04 = 346,15% — o mesmo markup que,
		// na tabela, dá exatamente R$5.
		assert.equal(centavos(r.lucro), 3.6);
		assert.equal(Math.round(r.markupReal * 100) / 100, 346.15);
	});

	test("produto vindo da calculadora nasce com o preço da tabela", () => {
		const p = precosDeCatalogo(1.4, 300, 200, 0.36)!;
		assert.equal(p.varejo, 4.52);
		// 1,04 × 3 + 0,36
		assert.equal(p.atacado, 3.48);
		assert.equal(p.varejo, centavos(precoPorPeca(custo, 300).preco));
	});

	test("sem o repassado, o catálogo continua com o markup sobre tudo", () => {
		assert.equal(precosDeCatalogo(1.4, 300, 200)!.varejo, 5.6);
	});

	test("repassado maior que o custo não faz preço abaixo do custo", () => {
		assert.equal(precosDeCatalogo(1, 300, 200, 5)!.varejo, 1);
	});
});
