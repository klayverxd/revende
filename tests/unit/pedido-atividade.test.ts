import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
	ACOES_ATIVIDADE,
	frasearAtividade,
	montarLinhaDoTempo,
	type Atividade,
} from "@/modules/pedido/atividade";

const NOMES = { "u-1": "klayver", "u-2": "ana" };

function linha(campos: Partial<Atividade>): Atividade {
	return {
		atividade_id: "a-1",
		acao: "MUDOU",
		campo: null,
		de: null,
		para: null,
		alvo: null,
		autor: "klayver",
		created_at: "2026-12-02T10:00:00.000Z",
		...campos,
	};
}

describe("a frase do histórico", () => {
	test("começa pelo verbo — o nome de quem fez vem antes, na tela", () => {
		assert.equal(frasearAtividade(linha({ acao: "CRIOU" })), "criou o card");
		assert.equal(frasearAtividade(linha({ acao: "ARQUIVOU" })), "arquivou o card");
	});

	test("status usa o rótulo da esteira, não o valor do banco", () => {
		const f = frasearAtividade(
			linha({ campo: "status", de: "NOVO", para: "EM_ACABAMENTO" })
		);
		assert.equal(f, "moveu para Processo manual");
	});

	test("responsável vira nome; sem nome no mapa, não vira UUID", () => {
		assert.equal(
			frasearAtividade(linha({ campo: "responsavel_id", para: "u-2" }), NOMES),
			"passou o card para ana"
		);
		assert.equal(
			frasearAtividade(linha({ campo: "responsavel_id", para: "u-9" }), NOMES),
			"passou o card para outra pessoa"
		);
		assert.equal(
			frasearAtividade(linha({ campo: "responsavel_id", para: null }), NOMES),
			"deixou o card sem responsável"
		);
	});

	test("prazo: marcar, mudar e tirar são três frases diferentes", () => {
		assert.equal(
			frasearAtividade(linha({ campo: "data_prazo", para: "2026-12-09" })),
			"marcou a entrega para 09/12/2026"
		);
		assert.equal(
			frasearAtividade(
				linha({ campo: "data_prazo", de: "2026-12-03", para: "2026-12-09" })
			),
			"mudou a entrega de 03/12/2026 para 09/12/2026"
		);
		assert.equal(
			frasearAtividade(linha({ campo: "data_prazo", de: "2026-12-03", para: null })),
			"tirou o prazo"
		);
	});

	test("voltar a prioridade para NORMAL não é 'marcou como Normal'", () => {
		assert.equal(
			frasearAtividade(linha({ campo: "prioridade", de: "ALTA", para: "NORMAL" })),
			"tirou a pressa"
		);
		assert.equal(
			frasearAtividade(linha({ campo: "prioridade", para: "URGENTE" })),
			"marcou como Urgente"
		);
	});

	test("a descrição é registrada sem o texto", () => {
		const f = frasearAtividade(linha({ campo: "descricao_md" }));
		assert.equal(f, "editou a descrição");
	});

	test("item leva a quantidade quando é mais de um — item é dinheiro", () => {
		assert.equal(
			frasearAtividade(
				linha({ acao: "ADICIONOU", campo: "item", alvo: "Chaveiro", para: "20" })
			),
			"adicionou o item Chaveiro (20)"
		);
		assert.equal(
			frasearAtividade(
				linha({ acao: "REMOVEU", campo: "item", alvo: "Chaveiro", para: "1" })
			),
			"removeu o item Chaveiro"
		);
	});

	test("anexo tem verbo próprio", () => {
		assert.equal(
			frasearAtividade(
				linha({ acao: "ADICIONOU", campo: "anexo", alvo: "referencia.jpg" })
			),
			"anexou referencia.jpg"
		);
	});

	test("campo desconhecido não quebra a tela", () => {
		const f = frasearAtividade(linha({ campo: "coluna_nova", para: "x" }));
		assert.equal(f, "mudou coluna_nova");
	});
});

describe("a linha do tempo", () => {
	const comentarios = [
		{
			comentario_id: "c-1",
			texto_md: "a primeira placa descolou",
			autor: "ana",
			created_at: "2026-12-02T10:05:00.000Z",
		},
	];

	const atividades = [
		linha({ atividade_id: "a-1", created_at: "2026-12-02T10:00:00.000Z" }),
		linha({ atividade_id: "a-2", created_at: "2026-12-02T10:10:00.000Z" }),
	];

	test("mistura os dois e põe o mais recente primeiro", () => {
		const l = montarLinhaDoTempo(comentarios, atividades);
		assert.deepEqual(
			l.map(i => i.id),
			["a-2", "c-1", "a-1"]
		);
		assert.deepEqual(
			l.map(i => i.tipo),
			["atividade", "comentario", "atividade"]
		);
	});

	test("empate no horário não embaralha entre renders", () => {
		const mesmoInstante = [
			linha({ atividade_id: "a-1", created_at: "2026-12-02T10:00:00.000Z" }),
			linha({ atividade_id: "a-2", created_at: "2026-12-02T10:00:00.000Z" }),
			linha({ atividade_id: "a-3", created_at: "2026-12-02T10:00:00.000Z" }),
		];
		const uma = montarLinhaDoTempo([], mesmoInstante).map(i => i.id);
		const outra = montarLinhaDoTempo([], [...mesmoInstante].reverse()).map(i => i.id);
		assert.deepEqual(uma, outra);
		assert.deepEqual(uma, ["a-3", "a-2", "a-1"]);
	});

	test("sem nada, a lista é vazia — não é uma linha em branco", () => {
		assert.deepEqual(montarLinhaDoTempo([], []), []);
	});
});

describe("a lista bate com o banco", () => {
	/**
	 * O gatilho da 035 grava estas palavras. Se a lista daqui e o CHECK de lá
	 * divergirem, o banco recusa a linha — e o gatilho engole o erro em
	 * silêncio, de propósito. Ou seja: o histórico simplesmente pararia de
	 * registrar, sem ninguém notar. É exatamente o que este teste impede.
	 */
	test("o CHECK de acao usa exatamente ACOES_ATIVIDADE", () => {
		const sql = readFileSync("supabase/migrations/035_pedido_atividade.sql", "utf8");
		const m = sql.match(/CHECK \(acao IN \([^)]*\)\)/);
		assert.ok(m, "não achei o CHECK de acao");
		const doBanco = m[0]
			.replace(/.*IN \(/, "")
			.replace(/\)\)$/, "")
			.split(",")
			.map(s => s.trim().replace(/'/g, ""));
		assert.deepEqual(doBanco, [...ACOES_ATIVIDADE]);
	});
});
