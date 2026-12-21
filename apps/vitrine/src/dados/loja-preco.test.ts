import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	linkCarrinho,
	linkProduto,
	ordenar,
	percentualOff,
	precoOuConsulta,
	rotuloTotal,
	totalCarrinho,
	type ItemCarrinho,
	type Produto,
} from "./loja";

function produto(id: string, preco: number | null, extra: Partial<Produto> = {}): Produto {
	return {
		id,
		nome: id,
		categoria: "decoracao",
		ocasioes: [],
		temas: [],
		personalizavel: false,
		disponibilidade: "SOB_ENCOMENDA",
		preco,
		precoDe: null,
		cores: [],
		descricao: "",
		prazo: "",
		medidas: "",
		destaque: false,
		atacado: false,
		forma: "",
		...extra,
	};
}

const item = (p: Produto, qtd = 1): ItemCarrinho => ({ produto: p, qtd, cor: null });
const textoDo = (link: string) => decodeURIComponent(link.split("?text=")[1] ?? "");
/** O Intl põe espaço fino depois do R$; o teste compara o que o olho lê. */
const plano = (s: string) => s.replace(/\s/g, " ");

describe("produto sob consulta", () => {
	test("o rótulo do preço", () => {
		assert.equal(precoOuConsulta(null), "Sob consulta");
		assert.equal(plano(precoOuConsulta(12.5)), "R$ 12,50");
	});

	test("sob consulta vai para o fim nas duas ordens de preço", () => {
		const lista = [produto("a", null), produto("b", 20), produto("c", 10)];
		assert.deepEqual(ordenar(lista, "menor-preco").map(p => p.id), ["c", "b", "a"]);
		assert.deepEqual(ordenar(lista, "maior-preco").map(p => p.id), ["b", "c", "a"]);
	});

	test("sem preço não tem desconto", () => {
		assert.equal(percentualOff(produto("a", null, { precoDe: 20 })), null);
	});

	test("o total só afirma o que sabe", () => {
		const com = item(produto("a", 10), 2);
		const sem = item(produto("b", null), 3);
		assert.equal(totalCarrinho([com, sem]), 20);
		assert.equal(plano(rotuloTotal([com])), "R$ 20,00");
		assert.equal(plano(rotuloTotal([com, sem])), "R$ 20,00 + sob consulta");
		assert.equal(rotuloTotal([sem]), "Sob consulta");
	});

	test("a mensagem do carrinho começa a conversa, sem valor nenhum", () => {
		const misto = textoDo(linkCarrinho([item(produto("Vaso", 10), 2), item(produto("Kit", null))]));
		assert.equal(misto, "Olá! Gostaria de saber sobre estas peças:\n• 2x Vaso\n• Kit");
		assert.doesNotMatch(misto, /R\$|Total|consulta|valor/i);

		const uma = textoDo(linkCarrinho([item(produto("Vaso", 10))], { nome: "Ana", observacao: "Para sábado" }));
		assert.equal(uma, "Olá! Aqui é Ana. Gostaria de saber sobre esta peça:\n• Vaso\n\nObservação: Para sábado");
	});

	test("o link do produto não cita valor, com preço ou sem", () => {
		assert.equal(textoDo(linkProduto(produto("Kit", null))), "Olá! Gostaria de saber sobre esta peça: Kit.");
		assert.equal(textoDo(linkProduto(produto("Kit", 9))), "Olá! Gostaria de saber sobre esta peça: Kit.");
	});
});
