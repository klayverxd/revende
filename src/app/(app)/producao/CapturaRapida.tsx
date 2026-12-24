"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { BotaoCancelar, Button, Modal, useToast } from "@/components/ui";
import { FIELD, LABEL } from "@/components/ui/field-classes";
import { fmtData, hojeISO, somarDias } from "@/lib/format";
import type { ColunaEsteira } from "@/modules/pedido/status";
import { criarCardRapido } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * A janela de anotar uma tarefa nova.
 *
 * É a correção direta da dor que motivou esta fase — pedido que passa sem
 * anotação porque abrir o formulário completo dá trabalho no meio do
 * atendimento. Só o título é obrigatório; cliente, itens, preço e custo
 * entram depois, no card.
 *
 * **Por que janela, e não um campo dentro da coluna.** O campo inline nascia
 * no fim da lista: numa coluna cheia era preciso rolar até embaixo para
 * anotar. E a entrega — que o cliente combina na mesma frase em que faz o
 * pedido — só dava para marcar depois, abrindo o card e voltando. Aqui o
 * título já nasce em foco e o prazo está do lado.
 *
 * Quem abre é a esteira, pelo `+` do cabeçalho da coluna (que fica fora da
 * lista e por isso não rola junto) ou pela coluna vazia. O componente monta e
 * desmonta a cada abertura, então os campos nascem limpos sem nenhum efeito
 * de reset — e é por isso que ele não tem estado `aberto`: existir é estar
 * aberto.
 *
 * Não existe "adicionar e continuar". O campo antigo não fechava ao salvar
 * porque reabri-lo custava rolar a coluna inteira; com o `+` no cabeçalho,
 * anotar a próxima é um clique e nenhuma rolagem.
 */

interface Props {
	readonly coluna: ColunaEsteira;
	readonly onFechar: () => void;
}

export default function CapturaRapida({ coluna, onFechar }: Props) {
	const [titulo, setTitulo] = useState("");
	const [prazo, setPrazo] = useState("");
	const [salvando, startTransition] = useTransition();
	const tituloRef = useRef<HTMLTextAreaElement>(null);
	const { showToast } = useToast();
	const router = useRouter();
	const hoje = hojeISO();

	/*
	 * O `Modal` foca o próprio painel ao abrir, e o efeito dele roda DEPOIS do
	 * nosso — efeito de filho vem primeiro. O quadro seguinte é o primeiro
	 * momento em que dá para pôr o foco onde se vai escrever sem que ele seja
	 * roubado logo em seguida.
	 */
	useEffect(() => {
		const id = requestAnimationFrame(() => tituloRef.current?.focus());
		return () => cancelAnimationFrame(id);
	}, []);

	function salvar() {
		const texto = titulo.trim();
		if (!texto) return;

		startTransition(async () => {
			try {
				await criarCardRapido({
					titulo: texto,
					colunaId: coluna.id,
					dataPrazo: prazo || undefined,
				});
				showToast(
					prazo ? `Card criado · entrega ${fmtData(prazo)}` : "Card criado",
					"success"
				);
				router.refresh();
				onFechar();
			} catch (e) {
				showToast(
					mensagemDeErro(e, "Não foi possível criar o card"),
					"error"
				);
			}
		});
	}

	const atalhos = [
		{ rotulo: "Hoje", data: hoje },
		{ rotulo: "Amanhã", data: somarDias(hoje, 1) },
		{ rotulo: "Em 7 dias", data: somarDias(hoje, 7) },
	];

	return (
		<Modal
			open
			onClose={onFechar}
			title={`Nova tarefa em ${coluna.titulo}`}
			footer={
				<>
					<BotaoCancelar onClick={onFechar} />
					<Button onClick={salvar} disabled={!titulo.trim()} loading={salvando}>
						{salvando ? "Salvando…" : "Adicionar"}
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<label className="flex flex-col gap-1.5">
					<span className={LABEL}>O que é</span>
					<textarea
						ref={tituloRef}
						value={titulo}
						onChange={e => setTitulo(e.target.value)}
						onKeyDown={e => {
							// Enter salva; Shift+Enter quebra linha. O Esc é do Modal.
							if (e.key === "Enter" && !e.shiftKey) {
								e.preventDefault();
								salvar();
							}
						}}
						rows={3}
						maxLength={200}
						placeholder="Chaveiro do Flamengo para a Ana, 20 unidades"
						disabled={salvando}
						className={`${FIELD} h-auto resize-none px-3 py-2 leading-snug sm:h-auto`}
					/>
				</label>

				{/*
				 * A entrega mora aqui porque é a parte do pedido que chega junto
				 * com ele ("preciso até sexta") — e porque card sem prazo não
				 * aparece em "Hoje" nem na ordenação da coluna: é um pedido que
				 * some.
				 */}
				<fieldset className="flex flex-col gap-1.5">
					<legend className={`${LABEL} mb-1.5`}>Entrega</legend>
					<div className="relative">
						<CalendarDays
							aria-hidden
							className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mid-gray"
						/>
						<input
							type="date"
							value={prazo}
							disabled={salvando}
							onChange={e => setPrazo(e.target.value)}
							aria-label="Data de entrega"
							className={`${FIELD} pr-3 pl-9`}
						/>
					</div>
					<div className="flex flex-wrap gap-1.5">
						{atalhos.map(a => (
							<button
								key={a.rotulo}
								type="button"
								disabled={salvando}
								onClick={() => setPrazo(prazo === a.data ? "" : a.data)}
								aria-pressed={prazo === a.data}
								className={`cursor-pointer rounded-control border px-3 py-1 text-xs transition-colors disabled:opacity-50 ${
									prazo === a.data
										? "border-primary bg-primary-soft text-accent"
										: "border-hairline text-ink/80 hover:bg-canvas"
								}`}
							>
								{a.rotulo}
							</button>
						))}
						{prazo && (
							<button
								type="button"
								disabled={salvando}
								onClick={() => setPrazo("")}
								className="cursor-pointer rounded-control px-3 py-1 text-xs text-mid-gray transition-colors hover:text-ink disabled:opacity-50"
							>
								Sem prazo
							</button>
						)}
					</div>
				</fieldset>

				<p className="text-xs text-mid-gray">
					Enter salva. Cliente, itens e preço entram depois, no card.
				</p>
			</div>
		</Modal>
	);
}
