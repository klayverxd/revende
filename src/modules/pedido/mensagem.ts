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
	/**
	 * O nome do pedido, quando ele tem um. `null` quando o que havia era só
	 * o nome do cliente — que já abre a mensagem na saudação — ou quando não
	 * há nome nenhum nem número.
	 */
	readonly titulo: string | null;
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
	const nome = e.titulo?.trim() || null;
	const numero = e.numeroPedido?.trim() || null;

	/*
	 * O nome do cliente abre a mensagem ("Oi, Ana!"), então ele não pode
	 * voltar como título três linhas abaixo: era o mesmo nome duas vezes na
	 * primeira tela da conversa. Sobra o nome do pedido; sem ele, o número;
	 * sem os dois, nenhuma linha de título — a mensagem começa pelos itens,
	 * que é o que a pessoa quer ver.
	 */
	const titulo = nome && nome !== cliente ? nome : nome ? null : numero ? `Pedido ${numero}` : null;

	return {
		titulo,
		cliente,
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
 * Cada item numerado, em até três linhas.
 *
 * `2× Topo de bolo Homem-Aranha — R$ 35,00 cada = R$ 70,00` cabe aqui e não
 * cabe no celular: quebra no meio do nome e o preço vai parar embaixo da
 * palavra errada. Separado, o nome fica inteiro na primeira linha e a conta
 * inteira na última, do jeito que se lê um recibo.
 *
 * Numerado, e não com marcador, porque é assim que o cliente responde: "o 2
 * pode ser azul?". Com uma unidade, o `1 × R$ 35,00 = R$ 35,00` sai — é o
 * mesmo número três vezes.
 *
 * A observação vai SEM `_itálico_` de propósito: ela é texto digitado à mão
 * ("nome Lara_2", "12_cm"), e um sublinhado solto no meio faz o WhatsApp
 * comer metade da frase para formatar o resto.
 */
function linhaDoItem(l: LinhaDaMensagem, i: number): string {
	const partes = [`${i + 1}. ${l.descricao}`];
	if (l.observacao) partes.push(`   ${l.observacao}`);

	if (l.total == null)
		partes.push(`   ${l.quantidade > 1 ? `${l.quantidade} un · ` : ""}a combinar`);
	else if (l.quantidade === 1) partes.push(`   ${brl(l.total)}`);
	else partes.push(`   ${l.quantidade} × ${brl(l.precoUnit ?? 0)} = ${brl(l.total)}`);

	return partes.join("\n");
}

/**
 * O texto pronto para colar no WhatsApp.
 *
 * **É uma mensagem para uma pessoa, não um documento.** Abre cumprimentando
 * pelo nome, separa em blocos curtos com um emoji de título cada — itens,
 * valores, entrega — e fecha abrindo a porta para a próxima pergunta. Antes
 * começava direto no nome do pedido em negrito e terminava no último número,
 * que lê como extrato de banco: quem ia encaminhar escrevia o "oi" e o
 * "qualquer coisa me chama" à mão, toda vez.
 *
 * **O emoji é o separador.** Numa conversa não existe linha horizontal nem
 * tamanho de fonte, e uma fileira de travessões quebra em duas no celular.
 * Um 📦 no começo da linha, em negrito, é o que faz o olho achar a seção de
 * longe — inclusive semanas depois, rolando a conversa para conferir.
 *
 * `*asterisco*` é negrito lá dentro; nada de markdown além disso, porque o
 * resto aparece literal. Sem tabela e sem alinhamento por espaço: a fonte do
 * WhatsApp é proporcional e qualquer coluna montada com espaços entorta.
 *
 * Negrito só no dinheiro que decide — o total e o que falta. Negrito em toda
 * linha de valor não destaca nada.
 */
export function textoDoPedido(m: MensagemPedido): string {
	const blocos: string[] = [];

	blocos.push(
		[m.cliente ? `Oi, ${m.cliente}! 😊` : "Oi! 😊", "Segue o resumo do seu pedido:"].join("\n")
	);

	if (m.titulo) blocos.push(`🧾 *${m.titulo}*`);

	/*
	 * Uma linha em branco ENTRE os itens. Coladas, as três linhas de um item
	 * e as do seguinte viram um parágrafo só, e some onde um acaba e o outro
	 * começa — que é justamente o que a pessoa está conferindo.
	 */
	if (m.linhas.length > 0) {
		blocos.push(`📦 *Itens*\n\n${m.linhas.map(linhaDoItem).join("\n\n")}`);
	}

	const dinheiro = ["💰 *Valores*", ""];
	// Sem desconto, "Subtotal" e "Total" seriam o mesmo valor duas vezes.
	if (m.desconto > 0) {
		dinheiro.push(`Subtotal: ${brl(m.subtotal)}`);
		dinheiro.push(`Desconto: -${brl(m.desconto)}`);
	}
	dinheiro.push(`*Total: ${brl(m.total)}*${m.pago ? " — já pago ✅" : ""}`);
	blocos.push(dinheiro.join("\n"));

	if (m.sinal > 0) {
		blocos.push(
			[`✅ Sinal já pago: ${brl(m.sinal)}`, `🔸 *Falta: ${brl(m.falta)}*`].join("\n")
		);
	}

	const rodape: string[] = [];
	if (m.dataPrazo) rodape.push(`🚚 *Entrega prevista:* ${fmtData(m.dataPrazo)}`);
	if (m.semPreco > 0) {
		rodape.push(
			m.semPreco === 1
				? 'ℹ️ O item marcado como "a combinar" ainda não entrou no total.'
				: 'ℹ️ Os itens marcados como "a combinar" ainda não entraram no total.'
		);
	}
	if (rodape.length > 0) blocos.push(rodape.join("\n"));

	blocos.push("Qualquer dúvida, é só chamar! 💙");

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
