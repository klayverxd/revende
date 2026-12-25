import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
	alertaMarca,
	ehDegrade,
	fundoDaCor,
	consumoPorMes,
	ehPendente,
	gramasPelaBalanca,
	indicadores,
	LIMITES_PADRAO,
	ordenarAcabados,
	ordenarRolos,
	proximoNumero,
	resumoPorCor,
	rotuloMes,
	situacaoCompra,
	situacaoRolo,
	STATUS_COMPRA,
	textoAlertaMarca,
	TOTAL,
	type CompraContavel,
	type CompraPorCor,
	type RoloContavel,
	type RoloPorCor,
} from "@/modules/filamento/estoque";

describe("situação do rolo", () => {
	test("os cortes são inclusivos, como na planilha", () => {
		assert.equal(situacaoRolo(200), "ACABANDO");
		assert.equal(situacaoRolo(201), "MEDIO");
		assert.equal(situacaoRolo(500), "MEDIO");
		assert.equal(situacaoRolo(501), "OK");
	});

	test("rolo vazio está acabando, não OK", () => {
		assert.equal(situacaoRolo(0), "ACABANDO");
	});

	test("limites do usuário valem por cima do padrão", () => {
		const meus = { acabando: 400, medio: 800, compra: 1500 };
		assert.equal(situacaoRolo(300, meus), "ACABANDO");
		assert.equal(situacaoRolo(900, meus), "OK");
	});
});

describe("situação da compra", () => {
	const HOJE = "2026-11-29";

	test("recebida é recebida, mesmo com previsão vencida", () => {
		assert.equal(situacaoCompra("RECEBIDO", "2026-01-01", HOJE), "RECEBIDO");
	});

	test("previsão no passado e não recebida = atrasada", () => {
		assert.equal(situacaoCompra("COMPRADO", "2026-11-28", HOJE), "ATRASADO");
		assert.equal(situacaoCompra("ENVIADO", "2026-11-28", HOJE), "ATRASADO");
	});

	test("previsão de hoje ainda não está atrasada", () => {
		assert.equal(situacaoCompra("ENVIADO", HOJE, HOJE), "A_CAMINHO");
	});

	test("sem previsão, fica a caminho para sempre — nunca atrasada", () => {
		assert.equal(situacaoCompra("COMPRADO", null, HOJE), "A_CAMINHO");
	});

	/**
	 * O bug que a comparação por `Date` traria: `new Date("2026-11-29")` é
	 * meia-noite UTC, que no Brasil é 21h do dia 28 — e a compra que vence
	 * hoje apareceria como atrasada. Comparar texto não tem fuso.
	 */
	test("a virada do dia não depende do fuso", () => {
		for (const dia of ["2026-01-01", "2026-06-15", "2026-12-31"]) {
			assert.equal(situacaoCompra("COMPRADO", dia, dia), "A_CAMINHO");
		}
	});

	test("só a não recebida conta como pendente", () => {
		assert.equal(ehPendente("COMPRADO"), true);
		assert.equal(ehPendente("ENVIADO"), true);
		assert.equal(ehPendente("RECEBIDO"), false);
	});
});

describe("ordem da prateleira", () => {
	const r = (
		tipoOrdem: number,
		grupoOrdem: number,
		tomOrdem: number,
		gramas: number,
		marca: string,
	) => ({ tipoOrdem, grupoOrdem, tomOrdem, gramas, marca });

	test("tipo manda antes de tudo", () => {
		const fora = [r(3, 1, 1, 1000, "A"), r(1, 9, 9, 50, "Z")];
		assert.deepEqual(
			ordenarRolos(fora).map(x => x.tipoOrdem),
			[1, 3],
		);
	});

	test("dentro do grupo, o tom; dentro do tom, mais cheio primeiro", () => {
		const lista = [
			r(1, 1, 2, 1000, "A"),
			r(1, 1, 1, 100, "A"),
			r(1, 1, 1, 900, "A"),
		];
		assert.deepEqual(
			ordenarRolos(lista).map(x => [x.tomOrdem, x.gramas]),
			[
				[1, 900],
				[1, 100],
				[2, 1000],
			],
		);
	});

	test("empate total desempata por marca, em pt-BR", () => {
		const lista = [r(1, 1, 1, 500, "Órion"), r(1, 1, 1, 500, "Alfa")];
		assert.deepEqual(
			ordenarRolos(lista).map(x => x.marca),
			["Alfa", "Órion"],
		);
	});

	test("não altera a lista recebida", () => {
		const lista = [r(2, 1, 1, 1, "B"), r(1, 1, 1, 1, "A")];
		const copia = [...lista];
		ordenarRolos(lista);
		assert.deepEqual(lista, copia);
	});
});

describe("indicadores", () => {
	const ativos: RoloContavel[] = [
		{ gramas: 1000, tipo: "PLA", marca: "Volt" },
		{ gramas: 400, tipo: "PLA", marca: "Volt" },
		{ gramas: 80, tipo: "PLA", marca: "F3D" },
		{ gramas: 1000, tipo: "PETG", marca: "F3D" },
	];
	const acabados: RoloContavel[] = [{ gramas: 0, tipo: "PLA", marca: "Volt" }];
	const compras: CompraContavel[] = [
		{ status: "COMPRADO", tipo: "PLA", marca: "F3D", rolos: 2, gramasPorRolo: 1000 },
		{ status: "RECEBIDO", tipo: "PLA", marca: "F3D", rolos: 5, gramasPorRolo: 1000 },
	];

	test("por tipo, com total", () => {
		const m = indicadores("tipo", ativos, acabados, compras, LIMITES_PADRAO);
		assert.equal(m.get("PLA")?.rolos, 3);
		assert.equal(m.get("PLA")?.gramas, 1480);
		assert.equal(m.get("PLA")?.acabando, 1);
		assert.equal(m.get("PLA")?.medio, 1);
		assert.equal(m.get("PLA")?.ok, 1);
		assert.equal(m.get("PETG")?.rolos, 1);
		assert.equal(m.get(TOTAL)?.rolos, 4);
		assert.equal(m.get(TOTAL)?.gramas, 2480);
	});

	test("compra recebida não entra em “a caminho”", () => {
		const m = indicadores("tipo", ativos, acabados, compras);
		assert.equal(m.get("PLA")?.rolosACaminho, 2);
		assert.equal(m.get("PLA")?.gramasACaminho, 2000);
	});

	test("acabados contam só na coluna de acabados", () => {
		const m = indicadores("tipo", ativos, acabados, compras);
		assert.equal(m.get("PLA")?.acabaram, 1);
		// e não inflam o estoque
		assert.equal(m.get("PLA")?.rolos, 3);
	});

	test("por marca usa as mesmas contas", () => {
		const m = indicadores("marca", ativos, acabados, compras);
		assert.equal(m.get("Volt")?.rolos, 2);
		assert.equal(m.get("F3D")?.rolos, 2);
		assert.equal(m.get("F3D")?.rolosACaminho, 2);
	});
});

describe("alerta da marca", () => {
	const ind = (rolos: number, acabando: number) => ({
		rolos,
		acabando,
		gramas: 0,
		medio: 0,
		ok: 0,
		rolosACaminho: 0,
		gramasACaminho: 0,
		acabaram: 0,
	});

	test("sem rolo nenhum é “sem estoque”, não “OK”", () => {
		assert.equal(alertaMarca(ind(0, 0)), "SEM_ESTOQUE");
		assert.equal(textoAlertaMarca(ind(0, 0)), "Sem estoque");
	});

	test("nenhum acabando é OK", () => {
		assert.equal(alertaMarca(ind(5, 0)), "OK");
	});

	test("alguns acabando é amarelo e diz quantos", () => {
		assert.equal(alertaMarca(ind(5, 2)), "ALGUNS");
		assert.equal(textoAlertaMarca(ind(5, 2)), "2 rolos acabando");
		assert.equal(textoAlertaMarca(ind(5, 1)), "1 rolo acabando");
	});

	test("todos acabando é o caso vermelho", () => {
		assert.equal(alertaMarca(ind(3, 3)), "TODOS");
		assert.equal(textoAlertaMarca(ind(3, 3)), "Todos acabando");
	});
});

describe("ordem do histórico", () => {
	const r = (numero: number, data_fim: string | null, updated_at: string | null) => ({
		numero,
		data_fim,
		updated_at,
	});

	/** O caso de 25/12: cinco rolos no mesmo dia, o Dourado baixado por último. */
	test("no mesmo dia, o último baixado vem primeiro", () => {
		const rolos = [
			r(65, "2026-12-25", "2026-12-25T13:02:10.5+00:00"),
			r(73, "2026-12-25", "2026-12-25T18:40:00.123456+00:00"),
			r(99, "2026-12-25", "2026-12-25T14:15:00+00:00"),
		];
		assert.deepEqual(
			ordenarAcabados(rolos).map(x => x.numero),
			[73, 99, 65],
		);
	});

	/** A data escolhida na baixa manda: dar baixa hoje num rolo que acabou ontem. */
	test("o dia da baixa vale mais que a hora da gravação", () => {
		const rolos = [
			r(1, "2026-12-24", "2026-12-25T20:00:00+00:00"),
			r(2, "2026-12-25", "2026-12-25T08:00:00+00:00"),
		];
		assert.deepEqual(
			ordenarAcabados(rolos).map(x => x.numero),
			[2, 1],
		);
	});

	test("sem data vai para o fim, e a lista de entrada não muda", () => {
		const rolos = [r(1, null, null), r(2, "2026-11-02", null)];
		assert.deepEqual(
			ordenarAcabados(rolos).map(x => x.numero),
			[2, 1],
		);
		assert.deepEqual(
			rolos.map(x => x.numero),
			[1, 2],
		);
	});
});

describe("consumo por mês", () => {
	test("agrupa por mês e por tipo, em ordem", () => {
		const linhas = consumoPorMes([
			{ dataFim: "2026-11-02", tipo: "PLA" },
			{ dataFim: "2026-11-28", tipo: "PETG" },
			{ dataFim: "2026-10-15", tipo: "PLA" },
		]);
		assert.deepEqual(
			linhas.map(l => [l.mes, l.rolos]),
			[
				["2026-10", 1],
				["2026-11", 2],
			],
		);
		assert.equal(linhas[1].porTipo.PLA, 1);
		assert.equal(linhas[1].porTipo.PETG, 1);
	});

	/** A planilha tem 4 registros sem data; somá-los a um mês mentiria. */
	test("sem data vira uma linha própria, no fim", () => {
		const linhas = consumoPorMes([
			{ dataFim: null, tipo: "PLA" },
			{ dataFim: "2026-11-02", tipo: "PLA" },
		]);
		assert.equal(linhas.length, 2);
		assert.equal(linhas[1].mes, null);
		assert.equal(rotuloMes(linhas[1].mes), "Sem data");
	});

	test("lista vazia não inventa linha", () => {
		assert.deepEqual(consumoPorMes([]), []);
	});

	test("o rótulo do mês não escorrega de mês por fuso", () => {
		assert.equal(rotuloMes("2026-01"), "jan/2026");
		assert.equal(rotuloMes("2026-12"), "dez/2026");
	});
});

describe("número do rolo", () => {
	test("continua do maior já usado, nunca reaproveita", () => {
		assert.equal(proximoNumero([1, 2, 3]), 4);
		// 2 e 3 acabaram; o próximo ainda é 4
		assert.equal(proximoNumero([1, 4]), 5);
	});

	test("estoque vazio começa em 1", () => {
		assert.equal(proximoNumero([]), 1);
	});
});

describe("peso pela balança", () => {
	test("desconta o carretel", () => {
		assert.equal(gramasPelaBalanca(1250, 220), 1030);
	});

	test("nunca devolve negativo", () => {
		assert.equal(gramasPelaBalanca(100, 220), 0);
	});

	test("sem o peso do carretel, não chuta", () => {
		assert.equal(gramasPelaBalanca(1250, null), null);
	});
});

describe("amostra de cor", () => {
	test("uma cor é sólida, não degradê", () => {
		assert.equal(fundoDaCor("#1E63C8"), "#1E63C8");
		assert.equal(ehDegrade("#1E63C8"), false);
	});

	test("duas cores viram degradê na diagonal", () => {
		assert.equal(
			fundoDaCor("#1E63C8", "#7B4BC4"),
			"linear-gradient(135deg, #1E63C8, #7B4BC4)",
		);
		assert.equal(ehDegrade("#1E63C8", "#7B4BC4"), true);
	});

	test("três cores — o arco-íris — também", () => {
		assert.equal(
			fundoDaCor("#e7000b", "#FFC23D", "#1E63C8"),
			"linear-gradient(135deg, #e7000b, #FFC23D, #1E63C8)",
		);
	});

	/**
	 * As colunas extras são nulas na maioria dos tons: se o nulo entrasse na
	 * lista, um rolo de uma cor só viraria `linear-gradient(135deg, #fff, )`,
	 * que o navegador descarta inteiro — e a bolinha sumiria.
	 */
	test("nulo e vazio não entram na conta", () => {
		assert.equal(fundoDaCor("#1E63C8", null, undefined), "#1E63C8");
		assert.equal(fundoDaCor("#1E63C8", "  "), "#1E63C8");
		assert.equal(ehDegrade("#1E63C8", null), false);
	});

	test("sem cor nenhuma não quebra o estilo", () => {
		assert.equal(fundoDaCor(null, null), "transparent");
	});
});

describe("resumo por cor", () => {
	function rolo(p: Partial<RoloPorCor> = {}): RoloPorCor {
		return {
			tipo: "PLA",
			tipoOrdem: 1,
			grupo: "Vermelho",
			grupoOrdem: 5,
			fundo: "#c00",
			gramas: 1000,
			...p,
		};
	}

	function compra(p: Partial<CompraPorCor> = {}): CompraPorCor {
		return {
			tipo: "PLA",
			tipoOrdem: 1,
			grupo: "Vermelho",
			grupoOrdem: 5,
			fundo: "#c00",
			status: "COMPRADO",
			rolos: 1,
			gramasPorRolo: 1000,
			previsao: null,
			...p,
		};
	}

	test("soma os rolos da cor — é o que o alerta por rolo não enxerga", () => {
		// Três rolos de 400 g: nenhum está "acabando" (400 > 200), e mesmo
		// assim o vermelho está no fim. Era exatamente o buraco.
		const linhas = resumoPorCor(
			[rolo({ gramas: 400 }), rolo({ gramas: 400 }), rolo({ gramas: 400 })],
			[]
		);
		assert.equal(linhas.length, 1);
		assert.equal(linhas[0]!.gramas, 1200);
		assert.equal(linhas[0]!.rolos, 3);
		assert.equal(linhas[0]!.situacao, "COMPRAR");
	});

	test("um rolo quase vazio ao lado de estoque de sobra não pede compra", () => {
		// O contrário do caso acima: por rolo isso acende vermelho (150 g),
		// e não há compra nenhuma a fazer — tem 1,65 kg de vermelho.
		const linhas = resumoPorCor(
			[rolo({ gramas: 150 }), rolo({ gramas: 1000 }), rolo({ gramas: 500 })],
			[]
		);
		assert.equal(linhas[0]!.gramas, 1650);
		assert.equal(linhas[0]!.situacao, "OK");
	});

	test("PLA vermelho e PETG vermelho não se somam", () => {
		const linhas = resumoPorCor(
			[rolo({ gramas: 1000 }), rolo({ tipo: "PETG", tipoOrdem: 3, gramas: 1000 })],
			[]
		);
		assert.equal(linhas.length, 2);
		for (const l of linhas) assert.equal(l.gramas, 1000);
	});

	test("o que já foi pedido sai de 'comprar', mas continua na lista", () => {
		const linhas = resumoPorCor(
			[rolo({ gramas: 300 })],
			[compra({ rolos: 2, previsao: "2026-12-20" })]
		);
		assert.equal(linhas[0]!.situacao, "PEDIDO");
		assert.equal(linhas[0]!.gramasACaminho, 2000);
		assert.equal(linhas[0]!.rolosACaminho, 2);
		assert.equal(linhas[0]!.total, 2300);
	});

	test("a previsão mostrada é a mais próxima — é quando a falta acaba", () => {
		const linhas = resumoPorCor(
			[rolo({ gramas: 100 })],
			[
				compra({ previsao: "2026-12-30" }),
				compra({ previsao: "2026-12-12" }),
				compra({ previsao: null }),
			]
		);
		assert.equal(linhas[0]!.previsao, "2026-12-12");
	});

	test("compra já recebida não conta como a caminho", () => {
		const linhas = resumoPorCor([rolo({ gramas: 100 })], [compra({ status: "RECEBIDO" })]);
		assert.equal(linhas[0]!.gramasACaminho, 0);
		assert.equal(linhas[0]!.situacao, "COMPRAR");
	});

	test("cor que zerou e tem compra vindo continua visível", () => {
		const linhas = resumoPorCor([], [compra({ grupo: "Azul", grupoOrdem: 8 })]);
		assert.equal(linhas.length, 1);
		assert.equal(linhas[0]!.rolos, 0);
		assert.equal(linhas[0]!.gramas, 0);
		assert.equal(linhas[0]!.situacao, "PEDIDO");
	});

	test("ordem: falta primeiro, e dentro disso o mais magro na frente", () => {
		const linhas = resumoPorCor(
			[
				rolo({ grupo: "Azul", grupoOrdem: 8, gramas: 5000 }),
				rolo({ grupo: "Preto", grupoOrdem: 20, gramas: 900 }),
				rolo({ grupo: "Verde", grupoOrdem: 9, gramas: 200 }),
				rolo({ grupo: "Branco", grupoOrdem: 15, gramas: 400 }),
			],
			[compra({ grupo: "Branco", grupoOrdem: 15 })]
		);
		assert.deepEqual(
			linhas.map(l => [l.grupo, l.situacao]),
			[
				["Verde", "COMPRAR"],
				["Preto", "COMPRAR"],
				["Branco", "PEDIDO"],
				["Azul", "OK"],
			]
		);
	});

	test("exatamente no limite já é OK — o corte é 'abaixo de'", () => {
		const linhas = resumoPorCor([rolo({ gramas: LIMITES_PADRAO.compra })], []);
		assert.equal(linhas[0]!.situacao, "OK");
	});

	test("sem rolo e sem compra, a lista é vazia", () => {
		assert.deepEqual(resumoPorCor([], []), []);
	});
});

describe("as listas batem com o banco", () => {
	/**
	 * Status e situação vivem em dois lugares que não se falam: este módulo e
	 * o CHECK da migration. Divergir significa um valor que a tela oferece e o
	 * banco recusa.
	 */
	test("o CHECK de status da compra usa exatamente esta lista", () => {
		const sql = readFileSync("supabase/migrations/026_filamentos.sql", "utf8");
		const m = sql.match(/CHECK \(status IN \('COMPRADO'[^)]*\)\)/);
		assert.ok(m, "não achei o CHECK de status da compra");
		const doBanco = m[0]
			.replace(/.*IN \(/, "")
			.replace(/\)\)$/, "")
			.split(",")
			.map(s => s.trim().replace(/'/g, ""));
		assert.deepEqual(doBanco, [...STATUS_COMPRA]);
	});

	test("os limites padrão são os mesmos do DEFAULT da migration", () => {
		const sql = readFileSync("supabase/migrations/026_filamentos.sql", "utf8");
		const acabando = sql.match(/limite_acabando\s+INTEGER\s+NOT NULL DEFAULT (\d+)/);
		const medio = sql.match(/limite_medio\s+INTEGER\s+NOT NULL DEFAULT (\d+)/);
		assert.ok(acabando && medio);
		assert.equal(Number(acabando[1]), LIMITES_PADRAO.acabando);
		assert.equal(Number(medio[1]), LIMITES_PADRAO.medio);

		const compra = sql.match(/limite_compra\s+INTEGER\s+NOT NULL DEFAULT (\d+)/);
		assert.ok(compra, "não achei o DEFAULT de limite_compra");
		assert.equal(Number(compra[1]), LIMITES_PADRAO.compra);
	});
});
