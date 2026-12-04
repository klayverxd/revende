"use client";

import { useState } from "react";
import { Copy, MessageCircle, Send } from "lucide-react";
import { BotaoCancelar, Button, Modal, useToast } from "@/components/ui";
import type { CardCompleto } from "@/lib/queries/card";
import {
	montarMensagemPedido,
	numeroWhatsApp,
	textoDoPedido,
} from "@/modules/pedido/mensagem";

/**
 * "Quanto ficou o meu pedido?" — a resposta, pronta para mandar ao cliente.
 *
 * Os itens, o que cada um custa, quantos, quanto dá cada linha e o total já
 * estão no card. Repassar isso pela conversa significava ler a tela e digitar
 * de novo — que é onde um 35 vira 53, onde o total não bate com as linhas e
 * onde ninguém descobre até a hora de receber.
 *
 * **Não é a mensagem do orçamento.** Aquela (`MensagemOrcamento`, na
 * calculadora) leva custo e ganho e é entre os dois donos. Esta sai da casa:
 * `@/modules/pedido/mensagem` nem recebe custo, então não há o que vazar.
 *
 * O texto é editável antes de mandar. É uma conversa com uma pessoa, e cada
 * pedido tem o seu jeito de ser dito — um "oi, Ana!" na frente, um recado no
 * fim. Fechar e abrir de novo refaz a mensagem do zero.
 */

interface Props {
	readonly card: CardCompleto;
}

export default function MensagemDoPedido({ card }: Props) {
	const { showToast } = useToast();
	const [aberto, setAberto] = useState(false);
	const [texto, setTexto] = useState("");

	function abrir() {
		setTexto(
			textoDoPedido(
				montarMensagemPedido({
					titulo: card.titulo,
					numeroPedido: card.numero_pedido,
					cliente: card.cliente_nome,
					itens: card.itens.map(i => ({
						descricao: i.descricao,
						quantidade: i.quantidade,
						precoUnit: i.preco_venda_unit,
						observacao: i.observacao,
					})),
					desconto: card.desconto_valor,
					sinal: card.valor_sinal,
					pago: card.status_pagamento === "PAGO",
					dataPrazo: card.data_prazo,
				})
			)
		);
		setAberto(true);
	}

	async function copiar() {
		try {
			await navigator.clipboard.writeText(texto);
			showToast("Mensagem copiada", "success");
		} catch {
			// Área de transferência negada (sem HTTPS, ou permissão do
			// navegador): o texto está na tela e dá para selecionar à mão.
			showToast("Não foi possível copiar — selecione o texto acima", "error");
		}
	}

	const numero = numeroWhatsApp(card.cliente_telefone);

	return (
		<>
			<Button variant="secondary" size="sm" onClick={abrir}>
				<MessageCircle aria-hidden />
				Mandar os valores
			</Button>

			<Modal
				open={aberto}
				onClose={() => setAberto(false)}
				title="Os valores para o cliente"
				footer={
					<>
						<BotaoCancelar onClick={() => setAberto(false)} />
						<a
							className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-control border border-hairline px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas"
							href={`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`}
							target="_blank"
							rel="noopener noreferrer"
						>
							<Send aria-hidden className="size-4" />
							{numero ? "Abrir a conversa" : "Abrir o WhatsApp"}
						</a>
						<Button onClick={copiar}>
							<Copy aria-hidden />
							Copiar
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-3">
					<label className="flex flex-col gap-1.5">
						<span className="text-xs font-medium text-mid-gray">
							A mensagem — dá para ajustar antes de mandar
						</span>
						{/*
						 * Editável, e não um `<pre>` como o do orçamento: esta vai
						 * para uma pessoa, e cada pedido tem o seu jeito de ser dito.
						 * O que está escrito aqui é exatamente o que vai ser colado.
						 */}
						<textarea
							value={texto}
							onChange={e => setTexto(e.target.value)}
							rows={14}
							className="w-full resize-y rounded-nested border border-hairline bg-canvas px-4 py-3 font-sans text-sm leading-relaxed text-ink outline-none transition-[background-color,box-shadow] focus:bg-paper focus:ring-[3px] focus:ring-primary-ring"
						/>
					</label>

					<p className="text-xs text-mid-gray">
						{numero
							? `A conversa abre direto no número do cliente. `
							: "Sem telefone no cadastro, o WhatsApp abre para você escolher a conversa. "}
						Nada de custo, lucro ou margem entra aqui — esta mensagem é a que sai
						de casa. Fechar e abrir de novo refaz o texto.
					</p>
				</div>
			</Modal>
		</>
	);
}
