/**
 * Os valores do pedido em texto, para mandar ao CLIENTE.
 *
 * É a outra ponta de `@/modules/custo/orcamento`, e a diferença importa mais
 * que a semelhança: aquela mensagem é entre os dois donos e carrega custo,
 * ganho e preço mínimo — é com ela que se decide até onde dá para baixar numa
 * negociação. **Esta sai da casa.** Nada de custo, margem, lucro ou piso entra
 * aqui, e é por isso que a entrada nem recebe esses números: não dá para
 * vazar o que não chegou.
 *
 * O que vai: cada item com o que é, quantos, quanto cada um e quanto dá a
 * linha; o desconto quando existe; o total; e o que falta pagar quando já
 * houve sinal.
 *
 * **O subtotal é a soma das linhas MOSTRADAS, arredondadas em centavos** — e
 * não o subtotal do financeiro. Para preço com duas casas (que é o que o
 * cadastro aceita) os dois dão o mesmo número, e há teste prendendo isso.
 * Quando divergirem, quem manda é a soma das linhas: quem recebe a mensagem
 * soma o que está escrito, e uma conta que não fecha por um centavo põe a
 * mensagem inteira em dúvida.
 */

import { arredondar, fmtData } from "@/lib/format";
import { brl } from "@/modules/texto/whatsapp";

export interface ItemDaMensagem {
	readonly descricao: string;
	readonly quantidade: number;
	readonly precoUnit: number | null;
	/** "vermelho, nome Lara" — o detalhe combinado, que o cliente confere. */
	readonly observacao?: string | null;
}

export interface LinhaDaMensagem {
	readonly descricao: string;
	readonly observacao: string | null;
	readonly quantidade: number;
	readonly precoUnit: number | null;
	/** `null` enquanto o item não tem preço: aparece como "a combinar". */
	readonly total: number | null;
}

export interface MensagemPedido {
	readonly titulo: string;
	readonly cliente: string | null;
	readonly linhas: readonly LinhaDaMensagem[];
	readonly subtotal: number;
	readonly desconto: number;
	readonly total: number;
	readonly sinal: number;
	/** O que falta receber. Zero quando está pago ou não houve sinal. */
	readonly falta: number;
	readonly pago: boolean;
	/** Quantos itens entraram sem preço — a mensagem avisa no fim. */
	readonly semPreco: number;
	readonly dataPrazo: string | null;
}

export interface EntradaMensagemPedido {
	readonly titulo?: string | null;
	readonly numeroPedido?: string | null;
	readonly cliente?: string | null;
	readonly itens: readonly ItemDaMensagem[];
	readonly desconto?: number | null;
	/** Quanto já foi adiantado. */
	readonly sinal?: number | null;
	readonly pago?: boolean;
	/** `AAAA-MM-DD`. */
	readonly dataPrazo?: string | null;
}

const n = (v: number | null | undefined): number =>
	v != null && Number.isFinite(v) ? v : 0;

export function montarMensagemPedido(e: EntradaMensagemPedido): MensagemPedido {
	const linhas: LinhaDaMensagem[] = e.itens.map(i => {
		const quantidade = Math.max(1, Math.round(n(i.quantidade)) || 1);
		const precoUnit =
			i.precoUnit != null && Number.isFinite(i.precoUnit) ? i.precoUnit : null;
		return {
			descricao: i.descricao.trim() || "Item",
			observacao: i.observacao?.trim() || null,
			quantidade,
			precoUnit,
			total: precoUnit == null ? null : arredondar(precoUnit * quantidade, 2),
		};
	});

	const subtotal = arredondar(
		linhas.reduce((soma, l) => soma + (l.total ?? 0), 0),
		2
	);
	const desconto = arredondar(Math.max(0, n(e.desconto)), 2);
	const total = arredondar(Math.max(0, subtotal - desconto), 2);

	const pago = e.pago === true;
	// Sinal maior que o total não vira troco a receber: a mensagem só diz o
	// que falta, e "falta -R$ 20,00" é um número que ninguém sabe ler.
	const sinal = pago ? 0 : arredondar(Math.min(Math.max(0, n(e.sinal)), total), 2);

	const cliente = e.cliente?.trim() || null;
	const titulo =
		e.titulo?.trim() ||
		cliente ||
		(e.numeroPedido?.trim() ? `Pedido ${e.numeroPedido.trim()}` : "Pedido");

	return {
		titulo,
		/*
		 * A comparação é com o título RESOLVIDO, não com o que veio na
		 * entrada. Sem título, o nome do cliente vira o título — e aí ele
		 * aparecia duas vezes, uma embaixo da outra, na primeira linha da
		 * conversa.
		 */
		cliente: cliente && cliente !== titulo ? cliente : null,
		linhas,
		subtotal,
		desconto,
		total,
		sinal,
		falta: arredondar(Math.max(0, total - sinal), 2),
		pago,
		semPreco: linhas.filter(l => l.total == null).length,
		dataPrazo: e.dataPrazo?.slice(0, 10) || null,
	};
}

/* ----------------------------------------------------------- formatação --- */

/**
 * Cada item em duas linhas, e não numa.
 *
 * `• 2× Topo de bolo Homem-Aranha — R$ 35,00 cada = R$ 70,00` cabe aqui e não
 * cabe no celular: quebra no meio do nome e o preço vai parar embaixo da
 * palavra errada. Em duas linhas, o nome fica inteiro na primeira e a conta
 * inteira na segunda, do jeito que se lê um recibo.
 *
 * Com uma unidade, o `1 × R$ 35,00 = R$ 35,00` sai — é o mesmo número três
 * vezes.
 */
function linhaDoItem(l: LinhaDaMensagem): string {
	const partes = [`• ${l.descricao}`];
	if (l.observacao) partes.push(`  ${l.observacao}`);

	if (l.total == null) partes.push(`  ${l.quantidade > 1 ? `${l.quantidade} un · ` : ""}a combinar`);
	else if (l.quantidade === 1) partes.push(`  ${brl(l.total)}`);
	else partes.push(`  ${l.quantidade} × ${brl(l.precoUnit ?? 0)} = ${brl(l.total)}`);

	return partes.join("\n");
}

/**
 * O texto pronto para colar no WhatsApp.
 *
 * `*asterisco*` é negrito lá dentro; nada de markdown além disso, porque o
 * resto aparece literal. Sem tabela e sem alinhamento por espaço: a fonte do
 * WhatsApp é proporcional e qualquer coluna montada com espaços entorta.
 *
 * Um negrito só no bloco do dinheiro — o número que a pessoa precisa achar
 * passando o olho. Negrito em toda linha de total não destaca nada.
 */
export function textoDoPedido(m: MensagemPedido): string {
	const blocos: string[] = [];

	blocos.push([`*${m.titulo}*`, m.cliente].filter(Boolean).join("\n"));

	if (m.linhas.length > 0) blocos.push(m.linhas.map(linhaDoItem).join("\n"));

	const dinheiro: string[] = [];
	// Sem desconto, "Subtotal" e "Total" seriam o mesmo valor duas vezes.
	if (m.desconto > 0) {
		dinheiro.push(`Subtotal: ${brl(m.subtotal)}`);
		dinheiro.push(`Desconto: -${brl(m.desconto)}`);
	}
	dinheiro.push(`*Total: ${brl(m.total)}*${m.pago ? " — já pago" : ""}`);
	blocos.push(dinheiro.join("\n"));

	if (m.sinal > 0) {
		blocos.push([`Sinal já pago: ${brl(m.sinal)}`, `*Falta: ${brl(m.falta)}*`].join("\n"));
	}

	const rodape: string[] = [];
	if (m.dataPrazo) rodape.push(`Entrega prevista: ${fmtData(m.dataPrazo)}`);
	if (m.semPreco > 0) {
		rodape.push(
			m.semPreco === 1
				? "O item marcado como \"a combinar\" ainda não entrou no total."
				: "Os itens marcados como \"a combinar\" ainda não entraram no total."
		);
	}
	if (rodape.length > 0) blocos.push(rodape.join("\n"));

	return blocos.join("\n\n");
}

/**
 * O telefone no formato que o `wa.me` aceita: só dígitos, com o país na
 * frente.
 *
 * O cadastro guarda o que a pessoa digitou — "(85) 99999-9999", "85 99999
 * 9999", "+55 85 99999-9999". O `wa.me` precisa do número internacional
 * inteiro e, sem o 55, abre uma conversa com um número dos Estados Unidos ou
 * não abre nada.
 *
 * Devolve string vazia quando não dá para ter certeza — e aí o link vira o
 * `wa.me` sem número, que só abre o WhatsApp e deixa escolher a conversa.
 * Chutar um DDI é pior que não ter: manda a mensagem do cliente para um
 * desconhecido.
 */
export function numeroWhatsApp(telefone: string | null | undefined): string {
	const digitos = (telefone ?? "").replaceAll(/\D/g, "");
	if (digitos.length === 0) return "";
	// 10 (fixo com DDD) ou 11 (celular com DDD): falta só o país.
	if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
	// 12 ou 13 já vêm com o 55 na frente.
	if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) {
		return digitos;
	}
	return "";
}
