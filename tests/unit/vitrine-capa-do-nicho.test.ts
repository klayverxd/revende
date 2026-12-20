import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	capaAutomatica,
	capaNoSite,
	ordenarCandidatas,
	type CandidataCapa,
} from "@/modules/vitrine/capa-do-nicho";

function peca(modelo_id: string, nome: string, destaque = false): CandidataCapa {
	return { modelo_id, nome, destaque, foto_url: `https://a/${modelo_id}.webp` };
}

const TERCO = peca("t", "Terço");
const ANJO = peca("a", "Anjo da guarda");
const PRESEPIO = peca("p", "Presépio", true);

describe("capaAutomatica — a mesma regra da Vitrine", () => {
	test("o destaque vence a ordem do nome", () => {
		assert.equal(capaAutomatica([TERCO, ANJO, PRESEPIO])?.modelo_id, "p");
	});

	test("sem destaque, o primeiro pelo nome (com acento no lugar certo)", () => {
		assert.equal(capaAutomatica([TERCO, ANJO])?.modelo_id, "a");
		assert.deepEqual(
			ordenarCandidatas([peca("e", "Ímã"), peca("i", "Igreja")]).map(c => c.nome),
			["Igreja", "Ímã"],
		);
	});

	test("nicho sem peça com foto não tem capa", () => {
		assert.equal(capaAutomatica([]), undefined);
	});
});

describe("capaNoSite", () => {
	test("a escolha que vale", () => {
		assert.deepEqual(capaNoSite("t", [TERCO, PRESEPIO]), { peca: TERCO, escolhida: true, escolhaPerdida: false });
	});

	test("sem escolha, a automática", () => {
		assert.deepEqual(capaNoSite(null, [TERCO, PRESEPIO]), {
			peca: PRESEPIO,
			escolhida: false,
			escolhaPerdida: false,
		});
	});

	test("escolha de peça que saiu do site volta ao automático e avisa", () => {
		assert.deepEqual(capaNoSite("sumiu", [TERCO, PRESEPIO]), {
			peca: PRESEPIO,
			escolhida: false,
			escolhaPerdida: true,
		});
	});
});
