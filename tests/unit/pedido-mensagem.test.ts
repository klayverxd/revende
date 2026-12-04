import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	montarMensagemPedido,
	numeroWhatsApp,
	textoDoPedido,
	type EntradaMensagemPedido,
} from "@/modules/pedido/mensagem";
import { calcularFinanceiroPedido } from "@/modules/pedido/financeiro";

/**
 * Um pedido de duas linhas, com conta redonda. Os números exatos não
 * importam — o que importa é que o texto feche: quem recebe soma o que está
 * escrito, e uma mensagem que não bate põe o pedido inteiro em dúvida.
 */
const ITENS = [
	{ descricao: "Topo de bolo Homem-Aranha", quantidade: 2, precoUnit: 35 },
	{ descricao: "Chaveiro personalizado", quantidade: 10, precoUnit: 8.5 },
];

function entrada(over: Partial<EntradaMensagemPedido> = {}): EntradaMensagemPedido {
	return {
		titulo: "Festa da Lara",
		numeroPedido: "PED-2026-0012",
		cliente: "Ana Paula",
		itens: ITENS,
		...over,
	};
}

const texto = (over: Partial<EntradaMensagemPedido> = {}) =>
	textoDoPedido(montarMensagemPedido(entrada(over)));

describe("as linhas do pedido", () => {
	test("com mais de uma unidade: quantidade, preço de cada e total da linha", () => {
		assert.match(texto(), /2 × R\$ 35,00 = R\$ 70,00/);
		assert.match(texto(), /10 × R\$ 8,50 = R\$ 85,00/);
	});

	test("com uma unidade só, o preço aparece uma vez", () => {
		const t = texto({ itens: [{ descricao: "Luminária", quantidade: 1, precoUnit: 120 }] });
		assert.match(t, /• Luminária\n {2}R\$ 120,00/);
		assert.doesNotMatch(t, /1 ×/);
	});

	test("a observação entra: é o detalhe que o cliente confere", () => {
		const t = texto({
			itens: [
				{
					descricao: "Caneca",
					quantidade: 1,
					precoUnit: 40,
					observacao: 'vermelha, nome "Lara"',
				},
			],
		});
		assert.match(t, /• Caneca\n {2}vermelha, nome "Lara"/);
	});

	test("descrição em branco não vira linha sem nome", () => {
		const m = montarMensagemPedido(
			entrada({ itens: [{ descricao: "   ", quantidade: 1, precoUnit: 10 }] })
		);
		assert.equal(m.linhas[0].descricao, "Item");
	});
});

describe("o total", () => {
	test("é a soma das linhas mostradas", () => {
		const m = montarMensagemPedido(entrada());
		assert.equal(m.subtotal, 155);
		assert.equal(m.total, 155);
		assert.match(textoDoPedido(m), /\*Total: R\$ 155,00\*/);
	});

	test("sem desconto, não existe linha de subtotal", () => {
		assert.doesNotMatch(texto(), /Subtotal/);
	});

	test("com desconto, o subtotal aparece e o total desce", () => {
		const t = texto({ desconto: 15 });
		assert.match(t, /Subtotal: R\$ 155,00/);
		assert.match(t, /Desconto: -R\$ 15,00/);
		assert.match(t, /\*Total: R\$ 140,00\*/);
	});

	test("desconto maior que o pedido não deixa o total negativo", () => {
		assert.equal(montarMensagemPedido(entrada({ desconto: 500 })).total, 0);
	});

	/**
	 * A soma das linhas arredondadas e o subtotal do financeiro precisam dar
	 * o mesmo número para preço de duas casas, que é o que o cadastro aceita.
	 * Se um dia divergirem, é porque entrou preço com fração de centavo — e
	 * aí quem manda é a soma das linhas, que é a conta que o cliente faz.
	 */
	test("bate com o financeiro do pedido", () => {
		const m = montarMensagemPedido(entrada({ desconto: 15 }));
		const f = calcularFinanceiroPedido(
			{
				desconto_valor: 15,
				taxa_marketplace_pct: null,
				custo_envio: null,
				outros_encargos: null,
			},
			ITENS.map(i => ({
				quantidade: i.quantidade,
				preco_venda_unit: i.precoUnit,
				custo_unit: 9.99,
			}))
		);
		assert.equal(m.subtotal, f.subtotal);
		assert.equal(m.total, f.receita);
	});
});

describe("item ainda sem preço", () => {
	const semPreco = [
		ITENS[0],
		{ descricao: "Peça nova", quantidade: 3, precoUnit: null },
	];

	test("aparece como a combinar, e não some da lista", () => {
		const t = texto({ itens: semPreco });
		assert.match(t, /• Peça nova\n {2}3 un · a combinar/);
	});

	test("não entra no total, e a mensagem avisa", () => {
		const m = montarMensagemPedido(entrada({ itens: semPreco }));
		assert.equal(m.total, 70);
		assert.equal(m.semPreco, 1);
		assert.match(textoDoPedido(m), /ainda não entrou no total/);
	});
});

describe("o que já foi pago", () => {
	test("com sinal, mostra o que falta", () => {
		const t = texto({ sinal: 50 });
		assert.match(t, /Sinal já pago: R\$ 50,00/);
		assert.match(t, /\*Falta: R\$ 105,00\*/);
	});

	test("sinal maior que o total não vira falta negativa", () => {
		const m = montarMensagemPedido(entrada({ sinal: 900 }));
		assert.equal(m.sinal, 155);
		assert.equal(m.falta, 0);
	});

	test("pago: some o bloco do sinal e o total diz que está quitado", () => {
		const t = texto({ pago: true, sinal: 50 });
		assert.match(t, /\*Total: R\$ 155,00\* — já pago/);
		assert.doesNotMatch(t, /Sinal/);
		assert.doesNotMatch(t, /Falta/);
	});

	test("sem sinal, o bloco nem existe", () => {
		assert.doesNotMatch(texto(), /Falta/);
	});
});

describe("o cabeçalho", () => {
	test("título em negrito, cliente na linha de baixo", () => {
		assert.match(texto(), /^\*Festa da Lara\*\nAna Paula\n/);
	});

	test("sem título, o nome do cliente vira o título — e não se repete", () => {
		const t = texto({ titulo: null });
		assert.match(t, /^\*Ana Paula\*\n\n/);
	});

	test("sem título e sem cliente, sobra o número do pedido", () => {
		assert.match(texto({ titulo: null, cliente: null }), /^\*Pedido PED-2026-0012\*/);
	});
});

describe("o rodapé", () => {
	test("a entrega prevista sai em dd/mm/aaaa", () => {
		assert.match(texto({ dataPrazo: "2026-12-12" }), /Entrega prevista: 12\/12\/2026/);
	});

	test("sem prazo, não inventa linha", () => {
		assert.doesNotMatch(texto(), /Entrega/);
	});
});

/**
 * A razão de o módulo existir separado do orçamento: esta mensagem sai de
 * casa. A entrada nem aceita custo, então o teste é um lembrete do contrato —
 * se alguém acrescentar o campo um dia, isto quebra.
 */
test("nada de custo, lucro ou margem no texto", () => {
	const t = texto({ desconto: 15, sinal: 50, dataPrazo: "2026-12-12" }).toLowerCase();
	for (const proibido of ["custo", "lucro", "margem", "markup"]) {
		assert.ok(!t.includes(proibido), `"${proibido}" não pode aparecer na mensagem`);
	}
});

describe("o número para o wa.me", () => {
	test("celular com DDD ganha o país na frente", () => {
		assert.equal(numeroWhatsApp("(85) 99999-9999"), "5585999999999");
	});

	test("fixo com DDD também", () => {
		assert.equal(numeroWhatsApp("85 3333-4444"), "558533334444");
	});

	test("quem já tem o 55 passa inteiro", () => {
		assert.equal(numeroWhatsApp("+55 85 99999-9999"), "5585999999999");
	});

	test("número curto demais não vira link: chutar DDI manda a conversa para um estranho", () => {
		assert.equal(numeroWhatsApp("99999-9999"), "");
		assert.equal(numeroWhatsApp("123"), "");
		assert.equal(numeroWhatsApp(null), "");
		assert.equal(numeroWhatsApp("não tem"), "");
	});
});
