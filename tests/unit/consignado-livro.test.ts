import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	conferirContagem,
	conferirLinha,
	conferirSaldoInicial,
	deltaDoTipo,
	exigeMotivo,
	montarAcerto,
	movimentosAteData,
	movimentosDaConferencia,
	movimentosDepoisDe,
	movimentosDoSaldoInicial,
	ordenarPorVisita,
	precoDoPeriodoAberto,
	precoVigente,
	proximaVigencia,
	proximaVisitaSugerida,
	resumoDaLoja,
	resumoPorTipo,
	saldoDoModelo,
	saldoPorModelo,
	situacaoDaVisita,
	valorParado,
	avisoDeComissaoFixa,
	divergenciaDePix,
	type ConfigAcerto,
	type Movimento,
	type Vigencia,
} from "@/modules/consignado";

/**
 * O consignado centrado na loja.
 *
 * O caso que atravessa o arquivo é o real: uma loja recebe 10 peças, vende
 * algumas, você repõe, uma quebra, e na visita seguinte você conta o que
 * sobrou. Nenhum desses passos depende de outro.
 */

const M = (
	modeloId: string,
	tipo: Movimento["tipo"],
	delta: number,
	data = "2026-01-01",
): Movimento => ({ modeloId, tipo, delta, data });

describe("o livro de movimentações", () => {
	const livro: Movimento[] = [
		M("gato", "SALDO_INICIAL", 4, "2026-01-05"),
		M("gato", "ENVIO", 10, "2026-02-01"),
		M("gato", "VENDA", -6, "2026-03-01"),
		M("gato", "REPOSICAO", 5, "2026-03-01"),
		M("gato", "PERDA", -1, "2026-03-01"),
		M("foca", "ENVIO", 3, "2026-02-01"),
		M("foca", "RETIRADA", -3, "2026-04-01"),
	];

	test("o saldo é a soma dos movimentos", () => {
		assert.equal(saldoDoModelo(livro, "gato"), 12);
	});

	/** Modelo que zerou não é "0 peças na loja": ele não está mais lá. */
	test("modelo zerado sai do mapa de saldos", () => {
		const saldos = saldoPorModelo(livro);
		assert.equal(saldos.get("gato"), 12);
		assert.equal(saldos.has("foca"), false);
	});

	test("corte por data responde o que devia estar lá naquele dia", () => {
		assert.equal(saldoDoModelo(movimentosAteData(livro, "2026-02-01"), "gato"), 14);
		assert.equal(saldoDoModelo(movimentosAteData(livro, "2026-01-05"), "gato"), 4);
	});

	test("o período aberto é o que veio depois da visita", () => {
		const abertos = movimentosDepoisDe(livro, "2026-03-01");
		assert.deepEqual(
			abertos.map(m => m.tipo),
			["RETIRADA"],
		);
	});

	test("o resumo conta peças, não sinais", () => {
		const r = resumoPorTipo(livro);
		assert.equal(r.VENDA, 6);
		assert.equal(r.PERDA, 1);
		assert.equal(r.ENVIO, 13);
	});
});

describe("sinal do movimento", () => {
	test("cada tipo empurra para o seu lado", () => {
		assert.equal(deltaDoTipo("ENVIO", 5), 5);
		assert.equal(deltaDoTipo("REPOSICAO", 5), 5);
		assert.equal(deltaDoTipo("RETIRADA", 5), -5);
		assert.equal(deltaDoTipo("PERDA", 2), -2);
		assert.equal(deltaDoTipo("VENDA", 3), -3);
	});

	/**
	 * Quem quer tirar peças lança RETIRADA. Um ENVIO negativo seria uma
	 * retirada disfarçada, e o relatório mentiria sem nenhum erro aparecer —
	 * o banco também recusa, pelo CHECK da 029.
	 */
	test("quantidade negativa não inverte o movimento", () => {
		assert.equal(deltaDoTipo("ENVIO", -5), 5);
		assert.equal(deltaDoTipo("RETIRADA", -5), -5);
	});

	test("ajuste é o único livre para os dois lados", () => {
		assert.equal(deltaDoTipo("AJUSTE", 3), 3);
		assert.equal(deltaDoTipo("AJUSTE", -3), -3);
	});

	test("zero não vira movimento", () => {
		assert.equal(deltaDoTipo("ENVIO", 0), 0);
	});

	test("perda e ajuste exigem motivo; o resto não", () => {
		assert.equal(exigeMotivo("PERDA"), true);
		assert.equal(exigeMotivo("AJUSTE"), true);
		assert.equal(exigeMotivo("ENVIO"), false);
		assert.equal(exigeMotivo("VENDA"), false);
	});
});

describe("conferência: vendido é o que sumiu sem explicação", () => {
	test("o caso simples: 10 esperadas, 4 contadas, 6 vendidas", () => {
		const l = conferirLinha({
			modeloId: "gato",
			saldoEsperado: 10,
			qtdContada: 4,
			qtdPerda: 0,
			precoUnitario: 8,
		});
		assert.equal(l.qtdVendida, 6);
		assert.equal(l.valorTotal, 48);
		assert.equal(l.problema, null);
	});

	/** Peça quebrada registrada sai da conta: não é venda, é prejuízo seu. */
	test("perda com motivo sai da conta de vendidos", () => {
		const l = conferirLinha({
			modeloId: "gato",
			saldoEsperado: 10,
			qtdContada: 4,
			qtdPerda: 2,
			motivoPerda: "Caiu da prateleira",
			precoUnitario: 8,
		});
		assert.equal(l.qtdVendida, 4);
		assert.equal(l.problema, null);
	});

	test("perda sem motivo não passa", () => {
		const l = conferirLinha({
			modeloId: "gato",
			saldoEsperado: 10,
			qtdContada: 4,
			qtdPerda: 2,
			motivoPerda: "   ",
		});
		assert.equal(l.problema, "PERDA_SEM_MOTIVO");
	});

	/**
	 * Apareceu peça a mais do que o livro previa: envio não lançado, ou
	 * devolução contada duas vezes. O número fica negativo de propósito,
	 * para a tela mostrar o que não fecha.
	 */
	test("vendidos negativos são acusados, não zerados", () => {
		const l = conferirLinha({
			modeloId: "gato",
			saldoEsperado: 4,
			qtdContada: 7,
			qtdPerda: 0,
		});
		assert.equal(l.qtdVendida, -3);
		assert.equal(l.problema, "VENDIDOS_NEGATIVOS");
	});

	test("a conferência inteira não fecha com um problema sequer", () => {
		const r = conferirContagem([
			{ modeloId: "gato", saldoEsperado: 10, qtdContada: 4, qtdPerda: 0, precoUnitario: 8 },
			{ modeloId: "foca", saldoEsperado: 2, qtdContada: 5, qtdPerda: 0, precoUnitario: 8 },
		]);
		assert.equal(r.podeFechar, false);
		assert.equal(r.problemas.length, 1);
		assert.equal(r.problemas[0].modeloId, "foca");
	});

	test("contagem vazia não fecha", () => {
		assert.equal(conferirContagem([]).podeFechar, false);
	});

	test("os totais somam só o que é válido", () => {
		const r = conferirContagem([
			{ modeloId: "gato", saldoEsperado: 10, qtdContada: 4, qtdPerda: 1, motivoPerda: "quebrou", precoUnitario: 8 },
			{ modeloId: "foca", saldoEsperado: 6, qtdContada: 2, qtdPerda: 0, precoUnitario: 12 },
		]);
		assert.equal(r.totalVendido, 5 + 4);
		assert.equal(r.totalPerda, 1);
		assert.equal(r.valorBruto, 5 * 8 + 4 * 12);
		assert.equal(r.podeFechar, true);
	});
});

describe("os movimentos que a conferência lança", () => {
	const r = conferirContagem([
		{ modeloId: "gato", saldoEsperado: 10, qtdContada: 4, qtdPerda: 1, motivoPerda: "quebrou", precoUnitario: 8 },
		{ modeloId: "foca", saldoEsperado: 3, qtdContada: 3, qtdPerda: 0, precoUnitario: 12 },
	]);

	test("sai uma perda e uma venda, com o preço do momento", () => {
		const movs = movimentosDaConferencia(r);
		assert.deepEqual(
			movs.map(m => [m.modeloId, m.tipo, m.delta]),
			[
				["gato", "PERDA", -1],
				["gato", "VENDA", -5],
			],
		);
		assert.equal(movs[1].precoUnitario, 8);
	});

	/**
	 * É a propriedade que mantém o livro honesto: o saldo depois da
	 * conferência CAI em cima do contado, sem nenhum movimento de "definir
	 * saldo". Se existisse um, a soma deixaria de ser o saldo.
	 */
	test("o saldo depois da conferência é exatamente o contado", () => {
		const movs = movimentosDaConferencia(r);
		const deltaGato = movs.filter(m => m.modeloId === "gato").reduce((s, m) => s + m.delta, 0);
		assert.equal(10 + deltaGato, 4);
	});

	test("modelo sem venda nem perda não gera movimento", () => {
		const movs = movimentosDaConferencia(r);
		assert.equal(movs.some(m => m.modeloId === "foca"), false);
	});

	test("linha com problema não vira movimento", () => {
		const ruim = conferirContagem([
			{ modeloId: "gato", saldoEsperado: 2, qtdContada: 9, qtdPerda: 0 },
		]);
		assert.equal(movimentosDaConferencia(ruim).length, 0);
	});
});

describe("preço com data de vigência", () => {
	const vigencias: Vigencia[] = [
		{ modeloId: "gato", revendedorId: null, preco: 8, vigenteDe: "2026-01-01" },
		{ modeloId: "gato", revendedorId: null, preco: 10, vigenteDe: "2026-06-01" },
		{ modeloId: "gato", revendedorId: "loja-a", preco: 7, vigenteDe: "2026-02-01" },
	];

	test("vale a última que já começou", () => {
		assert.equal(precoVigente(vigencias, "gato", null, "2026-03-01"), 8);
		assert.equal(precoVigente(vigencias, "gato", null, "2026-06-01"), 10);
		assert.equal(precoVigente(vigencias, "gato", null, "2026-12-31"), 10);
	});

	/**
	 * Preço de loja é negociação, não desatualização: ele vence o geral
	 * mesmo quando o geral tem vigência mais nova.
	 */
	test("o preço da loja vence o geral, inclusive o mais recente", () => {
		assert.equal(precoVigente(vigencias, "gato", "loja-a", "2026-12-31"), 7);
	});

	test("antes da primeira vigência não há preço", () => {
		assert.equal(precoVigente(vigencias, "gato", null, "2025-12-31"), null);
	});

	test("loja sem exceção própria cai no geral", () => {
		assert.equal(precoVigente(vigencias, "gato", "loja-b", "2026-07-01"), 10);
	});

	test("a próxima vigência é o degrau seguinte da escada", () => {
		assert.equal(proximaVigencia(vigencias, "gato", null, "2026-03-01")?.preco, 10);
		assert.equal(proximaVigencia(vigencias, "gato", null, "2026-07-01"), null);
	});
});

describe("mudança de preço sem visita", () => {
	/** Decisão do usuário em 2026-11-29: o período aberto fecha no antigo. */
	test("o padrão fecha o período em aberto pelo preço antigo", () => {
		const r = precoDoPeriodoAberto("ANTIGO", 8, 10);
		assert.equal(r.preco, 8);
		assert.equal(r.exigeConferencia, false);
	});

	test("a regra NOVO aplica o reajuste ao que já foi vendido", () => {
		assert.equal(precoDoPeriodoAberto("NOVO", 8, 10).preco, 10);
	});

	test("exigir conferência não devolve preço nenhum", () => {
		const r = precoDoPeriodoAberto("EXIGIR_CONFERENCIA", 8, 10);
		assert.equal(r.preco, null);
		assert.equal(r.exigeConferencia, true);
	});
});

describe("acerto: quem recebe decide o sinal", () => {
	const itens = [{ modeloId: "gato", qtdVendida: 10, precoUnitario: 8 }];
	const cfg: ConfigAcerto = {
		modeloAcerto: "COMISSAO",
		comissaoFixa: 0,
		comissaoPct: 0.3,
	};

	test("clientes pagam a você: o acerto é o que você DEVE à loja", () => {
		const a = montarAcerto(itens, cfg, "EMPRESA");
		assert.equal(a.valorBruto, 80);
		assert.equal(a.comissao, 24);
		assert.equal(a.valorDoAcerto, 24);
		assert.equal(a.vocePaga, true);
	});

	test("clientes pagam à loja: o acerto é o que ela DEVE a você", () => {
		const a = montarAcerto(itens, cfg, "LOJA");
		assert.equal(a.valorDoAcerto, 56);
		assert.equal(a.vocePaga, false);
	});

	/** O mesmo par de números com o sinal trocado — é o erro mais caro aqui. */
	test("os dois modos somam o bruto", () => {
		const a = montarAcerto(itens, cfg, "EMPRESA");
		const b = montarAcerto(itens, cfg, "LOJA");
		assert.equal(a.valorDoAcerto + b.valorDoAcerto, a.valorBruto);
	});

	test("o saldo do acerto passado entra no total", () => {
		const a = montarAcerto(itens, cfg, "EMPRESA", 15);
		assert.equal(a.saldoAnterior, 15);
		assert.equal(a.total, 39);
	});

	test("comissão fixa soma à percentual", () => {
		const a = montarAcerto(itens, { ...cfg, comissaoFixa: 5 }, "EMPRESA");
		assert.equal(a.comissao, 29);
	});

	/**
	 * No VALOR_MINIMO você cobra por unidade e o que o lojista cobra do
	 * cliente não te diz respeito — então a loja sempre te paga.
	 */
	test("valor mínimo cobra por unidade e ignora a comissão", () => {
		const a = montarAcerto(
			itens,
			{ modeloAcerto: "VALOR_MINIMO", comissaoFixa: 0, comissaoPct: 0, valorMinimoUnit: 5 },
			"EMPRESA",
		);
		assert.equal(a.valorDoAcerto, 50);
		assert.equal(a.comissao, 0);
		assert.equal(a.vocePaga, false);
	});

	test("sem venda nenhuma, acerto zerado", () => {
		const a = montarAcerto([], cfg, "EMPRESA");
		assert.equal(a.valorBruto, 0);
		assert.equal(a.valorDoAcerto, 0);
	});
});

describe("alerta da comissão fixa", () => {
	const comFixa: ConfigAcerto = { modeloAcerto: "COMISSAO", comissaoFixa: 5, comissaoPct: 0.3 };
	const soPct: ConfigAcerto = { modeloAcerto: "COMISSAO", comissaoFixa: 0, comissaoPct: 0.3 };

	/**
	 * Comissão percentual acompanha o desconto; a fixa não. Vender mais
	 * barato com comissão fixa tira o desconto inteiro da sua parte, e é o
	 * jeito mais discreto de vender no prejuízo.
	 */
	test("desconto com comissão fixa avisa", () => {
		assert.ok(avisoDeComissaoFixa(10, 8, comFixa)?.includes("saem inteiros"));
	});

	test("comissão só percentual não precisa de aviso", () => {
		assert.equal(avisoDeComissaoFixa(10, 8, soPct), null);
	});

	test("sem desconto não há aviso", () => {
		assert.equal(avisoDeComissaoFixa(10, 10, comFixa), null);
	});
});

describe("Pix recebidos × conferência", () => {
	test("bateu: sem divergência", () => {
		const d = divergenciaDePix(80, [50, 30]);
		assert.equal(d.ha, false);
		assert.equal(d.diferenca, 0);
	});

	/** O caso que a comparação existe para pegar: venda paga em dinheiro. */
	test("vendeu mais do que entrou em Pix", () => {
		const d = divergenciaDePix(80, [50]);
		assert.equal(d.diferenca, 30);
		assert.ok(d.explicacao?.includes("dinheiro"));
	});

	test("entrou Pix a mais também é divergência", () => {
		const d = divergenciaDePix(80, [100]);
		assert.equal(d.diferenca, -20);
		assert.ok(d.ha);
	});
});

describe("agenda de visitas", () => {
	test("a próxima visita sai da frequência da loja", () => {
		assert.equal(proximaVisitaSugerida("2026-03-01", 30), "2026-03-31");
	});

	/** Sem frequência não se inventa data: apontaria atraso onde nada foi combinado. */
	test("sem frequência não há sugestão", () => {
		assert.equal(proximaVisitaSugerida("2026-03-01", null), null);
		assert.equal(proximaVisitaSugerida(null, 30), null);
	});

	test("as situações", () => {
		assert.equal(situacaoDaVisita("2026-03-01", "2026-03-10"), "ATRASADA");
		assert.equal(situacaoDaVisita("2026-03-10", "2026-03-10"), "HOJE");
		assert.equal(situacaoDaVisita("2026-03-20", "2026-03-10"), "EM_DIA");
		assert.equal(situacaoDaVisita(null, "2026-03-10"), "SEM_AGENDA");
	});

	test("a lista põe as atrasadas no topo, a pior primeiro", () => {
		const ordenadas = ordenarPorVisita(
			[
				{ revendedorId: "em-dia", proximaVisita: "2026-04-01" },
				{ revendedorId: "sem-agenda", proximaVisita: null },
				{ revendedorId: "atrasada-pouco", proximaVisita: "2026-03-08" },
				{ revendedorId: "atrasada-muito", proximaVisita: "2026-01-02" },
			],
			"2026-03-10",
		);
		assert.deepEqual(
			ordenadas.map(l => l.revendedorId),
			["atrasada-muito", "atrasada-pouco", "em-dia", "sem-agenda"],
		);
		assert.equal(ordenadas[0].diasDeAtraso, 67);
	});
});

describe("valor parado na prateleira", () => {
	test("a custo e a venda, com as peças", () => {
		const v = valorParado(
			new Map([
				["gato", 10],
				["foca", 5],
			]),
			new Map([
				["gato", 8],
				["foca", 12],
			]),
			new Map([
				["gato", 2],
				["foca", 3],
			]),
		);
		assert.equal(v.pecas, 15);
		assert.equal(v.aVenda, 140);
		assert.equal(v.aCusto, 35);
	});

	test("saldo negativo não conta como valor parado", () => {
		const v = valorParado(new Map([["gato", -3]]), new Map([["gato", 8]]), new Map());
		assert.equal(v.pecas, 0);
		assert.equal(v.aVenda, 0);
	});
});

describe("conferência inicial", () => {
	/**
	 * A INICIAL declara o que já estava na prateleira quando o sistema
	 * entrou. Passá-la pela regra normal daria `vendidos = 0 − contado` —
	 * negativo em tudo — e ela nunca fecharia, justamente na primeira visita
	 * de cada loja nova.
	 */
	test("a regra normal travaria a primeira visita", () => {
		const r = conferirContagem([
			{ modeloId: "gato", saldoEsperado: 0, qtdContada: 6, qtdPerda: 0 },
		]);
		assert.equal(r.podeFechar, false);
		assert.equal(r.linhas[0].problema, "VENDIDOS_NEGATIVOS");
	});

	test("a inicial aceita a mesma contagem", () => {
		const r = conferirSaldoInicial([
			{ modeloId: "gato", saldoEsperado: 0, qtdContada: 6, qtdPerda: 0, precoUnitario: 8 },
			{ modeloId: "foca", saldoEsperado: 0, qtdContada: 0, qtdPerda: 0, precoUnitario: 12 },
		]);
		assert.equal(r.podeFechar, true);
		assert.equal(r.totalContado, 6);
		assert.equal(r.valorNaPrateleira, 48);
	});

	/** A lista traz o catálogo inteiro; produto em zero não é saldo. */
	test("produto em zero não vira movimento", () => {
		const r = conferirSaldoInicial([
			{ modeloId: "gato", saldoEsperado: 0, qtdContada: 6, qtdPerda: 0 },
			{ modeloId: "foca", saldoEsperado: 0, qtdContada: 0, qtdPerda: 0 },
		]);
		assert.deepEqual(
			movimentosDoSaldoInicial(r).map(m => [m.modeloId, m.tipo, m.delta]),
			[["gato", "SALDO_INICIAL", 6]],
		);
	});

	test("loja sem nada não tem saldo de partida a declarar", () => {
		const r = conferirSaldoInicial([
			{ modeloId: "gato", saldoEsperado: 0, qtdContada: 0, qtdPerda: 0 },
		]);
		assert.equal(r.podeFechar, false);
		assert.equal(movimentosDoSaldoInicial(r).length, 0);
	});

	/**
	 * SALDO_INICIAL sobe o saldo da loja e NÃO tira nada do estoque de casa:
	 * a peça já estava lá antes do sistema existir. Quem confere isso é
	 * `estoque.test.ts`; aqui basta o saldo da loja nascer certo.
	 */
	test("o saldo da loja nasce igual ao contado", () => {
		const r = conferirSaldoInicial([
			{ modeloId: "gato", saldoEsperado: 0, qtdContada: 6, qtdPerda: 0 },
		]);
		const movs = movimentosDoSaldoInicial(r).map(m => ({
			modeloId: m.modeloId,
			tipo: "SALDO_INICIAL" as const,
			delta: m.delta,
			data: "2026-01-01",
		}));
		assert.equal(saldoDoModelo(movs, "gato"), 6);
	});
});

describe("resumo da loja (a lista de lojas)", () => {
	const mov = (tipo: Movimento["tipo"], delta: number): Movimento => ({
		modeloId: "chaveiro",
		tipo,
		delta,
		data: "2026-01-01",
	});

	test("entregue soma saldo inicial, envio e reposição", () => {
		const r = resumoDaLoja([
			mov("SALDO_INICIAL", 10),
			mov("ENVIO", 20),
			mov("REPOSICAO", 5),
		]);
		assert.equal(r.entregue, 35);
		assert.equal(r.saldo, 35);
		assert.equal(r.vendido, 0);
	});

	test("vendido é só a VENDA, e o giro sai dela sobre o entregue", () => {
		const r = resumoDaLoja([mov("ENVIO", 40), mov("VENDA", -10)]);
		assert.equal(r.vendido, 10);
		assert.equal(r.entregue, 40);
		assert.equal(r.saldo, 30);
		assert.equal(r.giro, 25);
	});

	test("retirada e perda saem do saldo sem virar venda", () => {
		const r = resumoDaLoja([
			mov("ENVIO", 20),
			mov("RETIRADA", -4),
			mov("PERDA", -1),
		]);
		assert.equal(r.saldo, 15);
		assert.equal(r.vendido, 0);
		assert.equal(r.entregue, 20);
	});

	test("ajuste muda o saldo mas não conta como entrega nem como venda", () => {
		const r = resumoDaLoja([mov("ENVIO", 20), mov("AJUSTE", -3), mov("AJUSTE", 1)]);
		assert.equal(r.saldo, 18);
		assert.equal(r.entregue, 20);
		assert.equal(r.vendido, 0);
	});

	test("loja sem movimento nenhum não divide por zero", () => {
		assert.deepEqual(resumoDaLoja([]), { saldo: 0, entregue: 0, vendido: 0, giro: 0 });
	});

	test("o giro arredonda para inteiro", () => {
		assert.equal(resumoDaLoja([mov("ENVIO", 3), mov("VENDA", -1)]).giro, 33);
	});
});
