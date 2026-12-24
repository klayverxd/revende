"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArrowLeft, Pencil, Plus, Repeat } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	EditorMarkdown,
	Input,
	Markdown,
	Select,
	useToast,
} from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtData, fmtDataHora, hojeISO } from "@/lib/format";
import {
	CANAL_PEDIDO,
	FORMA_PAGAMENTO,
	STATUS_PAGAMENTO,
	COLUNAS_ESTEIRA,
	PRIORIDADE,
	PRIORIDADE_LABEL,
	PAGAMENTO_LABEL,
	STATUS_LABEL,
	STATUS_VARIANTE,
	colunaDoStatus,
	situacaoPrazo,
	type SituacaoPrazo,
} from "@/modules/pedido/status";
import type { CardCompleto } from "@/lib/queries/card";
import Anexos, { type AnexoDoCard } from "./Anexos";
import ItensDoCard, { type ModeloOpcao } from "./ItensDoCard";
import type { EtiquetaCard } from "@/lib/queries/esteira";
import { arquivarCard, atualizarCard, repetirPedido } from "../actions";
import { alternarEtiqueta, criarEtiqueta } from "../cardActions";
import Checklists from "./Checklists";
import MensagemDoPedido from "./MensagemDoPedido";
import Atividade from "./Atividade";
import { mensagemDeErro } from "@/lib/mensagem-erro";

const PRAZO_TEXTO: Record<SituacaoPrazo, string> = {
	ATRASADO: "Atrasado",
	HOJE: "Entrega hoje",
	FUTURO: "No prazo",
	CUMPRIDO: "Prazo cumprido",
	SEM_PRAZO: "Sem prazo",
};

type VarianteBadge = "success" | "warning" | "danger" | "info" | "neutral" | "outline";

const PRAZO_VARIANTE: Record<SituacaoPrazo, VarianteBadge> = {
	ATRASADO: "danger",
	HOJE: "warning",
	FUTURO: "outline",
	CUMPRIDO: "success",
	SEM_PRAZO: "neutral",
};

const CANAL_LABEL: Record<string, string> = {
	PRESENCIAL: "Presencial",
	WHATSAPP: "WhatsApp",
	INSTAGRAM: "Instagram",
	SHOPEE: "Shopee",
};

const FORMA_LABEL: Record<string, string> = {
	PIX: "Pix",
	DINHEIRO: "Dinheiro",
	CARTAO: "Cartão",
	OUTRO: "Outro",
};


export default function CardDetalhe({
	card,
	etiquetasDisponiveis,
	modelos,
	anexos,
	membros,
	voltarPara = "/producao",
}: {
	readonly card: CardCompleto;
	readonly etiquetasDisponiveis: EtiquetaCard[];
	readonly modelos: readonly ModeloOpcao[];
	readonly anexos: readonly AnexoDoCard[];
	readonly membros: Array<{ id: string; nome: string }>;
	/** A esteira com a busca de onde o card foi aberto, se havia uma. */
	readonly voltarPara?: string;
}) {
	const router = useRouter();
	const { showToast } = useToast();
	const [pendente, startTransition] = useTransition();

	const [editandoTitulo, setEditandoTitulo] = useState(false);
	const [tituloRascunho, setTituloRascunho] = useState(
		card.titulo ?? card.cliente_nome ?? ""
	);
	const [editandoDescricao, setEditandoDescricao] = useState(false);
	const [etiquetasAbertas, setEtiquetasAbertas] = useState(false);
	const [nomeEtiquetaNova, setNomeEtiquetaNova] = useState("");

	const hoje = hojeISO();
	const prazo = situacaoPrazo(card.data_prazo, hoje, {
		prazoConcluido: card.prazo_concluido,
		status: card.status,
	});
	const coluna = colunaDoStatus(card.status);
	const { financeiro } = card;

	function agir(fn: () => Promise<unknown>, erro: string) {
		startTransition(async () => {
			try {
				await fn();
				router.refresh();
			} catch (e) {
				showToast(mensagemDeErro(e, erro), "error");
			}
		});
	}

	const etiquetasAplicadas = new Set(card.etiquetas.map(e => e.etiqueta_id));

	/** `id → nome` da equipe: o histórico guarda o UUID do responsável. */
	const nomesPorId = useMemo(
		() => Object.fromEntries(membros.map(m => [m.id, m.nome])),
		[membros]
	);

	return (
		<div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
			{/* ── Cabeçalho ── */}
			<div className="flex flex-col gap-3">
				{/*
				  * Voltar é um BOTÃO, com alvo de toque de verdade.
				  *
				  * Era um link de 12px junto do rastro, do tamanho do texto ao
				  * redor: quem está de pé na bancada, com o celular na mão, não
				  * acerta. E é o caminho mais usado da tela — olha o card, volta
				  * para a esteira, abre o próximo.
				  */}
				<Link href={voltarPara} className={buttonClasses({ variant: "outline", size: "sm" })}>
					<ArrowLeft aria-hidden />
					Voltar para a esteira
				</Link>

				<div className="flex items-center gap-2 text-xs text-mid-gray">
					<span className="font-mono">{card.numero_pedido}</span>
					<span aria-hidden className="text-ink/40">
						·
					</span>
					<span>{coluna.titulo}</span>
				</div>

				{editandoTitulo ? (
					<input
						autoFocus
						value={tituloRascunho}
						onChange={e => setTituloRascunho(e.target.value)}
						onBlur={() => {
							const t = tituloRascunho.trim();
							setEditandoTitulo(false);
							if (t && t !== card.titulo) {
								agir(
									() => atualizarCard(card.pedido_id, { titulo: t }),
									"Não foi possível salvar o título"
								);
							}
						}}
						onKeyDown={e => {
							if (e.key === "Enter") e.currentTarget.blur();
							if (e.key === "Escape") {
								setTituloRascunho(card.titulo ?? "");
								setEditandoTitulo(false);
							}
						}}
						className="border-b-2 border-primary bg-transparent text-2xl font-semibold tracking-tight text-ink outline-none"
					/>
				) : (
					<h1
						onClick={() => setEditandoTitulo(true)}
						title="Clique para editar"
						className="-mx-1 cursor-text rounded-nested px-1 text-2xl font-semibold tracking-tight text-ink hover:bg-canvas"
					>
						{card.titulo?.trim() ||
							card.cliente_nome?.trim() ||
							card.numero_pedido}
					</h1>
				)}

				<div className="flex flex-wrap items-center gap-2">
					<Badge variant={STATUS_VARIANTE[card.status]}>
						{STATUS_LABEL[card.status]}
					</Badge>
					{card.etiquetas.map(e => (
						<span
							key={e.etiqueta_id}
							style={{ backgroundColor: e.cor }}
							className="rounded-control px-2 py-0.5 text-xs font-medium text-white"
						>
							{e.nome}
						</span>
					))}
					<button
						type="button"
						onClick={() => setEtiquetasAbertas(v => !v)}
						aria-expanded={etiquetasAbertas}
						className="inline-flex cursor-pointer items-center gap-1 rounded-control border border-dashed border-hairline px-2 py-0.5 text-xs font-medium text-mid-gray transition-colors hover:border-primary hover:text-accent"
					>
						<Plus aria-hidden className="size-3" />
						Etiqueta
					</button>
				</div>

				{etiquetasAbertas && (
					<Card className="flex max-w-sm flex-col gap-2">
						{etiquetasDisponiveis.length === 0 && (
							<p className="text-xs text-mid-gray">
								Nenhuma etiqueta criada ainda.
							</p>
						)}
						{etiquetasDisponiveis.map(e => {
							const aplicada = etiquetasAplicadas.has(e.etiqueta_id);
							return (
								<label
									key={e.etiqueta_id}
									className="flex cursor-pointer items-center gap-2 text-sm"
								>
									<input
										type="checkbox"
										checked={aplicada}
										disabled={pendente}
										onChange={ev =>
											agir(
												() =>
													alternarEtiqueta(
														card.pedido_id,
														e.etiqueta_id,
														ev.target.checked
													),
												"Não foi possível alterar a etiqueta"
											)
										}
										className="size-4 shrink-0 cursor-pointer rounded-sm accent-primary"
									/>
									<span
										style={{ backgroundColor: e.cor }}
										className="h-3 w-6 rounded-full"
									/>
									<span className="text-ink">{e.nome}</span>
								</label>
							);
						})}
						<div className="flex gap-1.5 border-t border-hairline pt-2">
							<Input
								className="flex-1"
								value={nomeEtiquetaNova}
								onChange={ev => setNomeEtiquetaNova(ev.target.value)}
								onKeyDown={ev => {
									if (ev.key === "Enter" && nomeEtiquetaNova.trim()) {
										const nome = nomeEtiquetaNova.trim();
										setNomeEtiquetaNova("");
										agir(async () => {
											const nova = await criarEtiqueta(nome);
											await alternarEtiqueta(
												card.pedido_id,
												nova.etiqueta_id,
												true
											);
										}, "Não foi possível criar a etiqueta");
									}
								}}
								placeholder="Nova etiqueta"
							/>
						</div>
					</Card>
				)}
			</div>

			<div className="grid gap-5 md:grid-cols-[1fr_17rem]">
				{/* ── Coluna principal ── */}
				<div className="flex min-w-0 flex-col gap-5">
					{/* Descrição */}
					<Card
						title="Descrição"
						action={
							!editandoDescricao && card.descricao_md ? (
								<Button
									variant="ghost"
									size="sm"
									onClick={() => setEditandoDescricao(true)}
								>
									<Pencil aria-hidden />
									Editar
								</Button>
							) : undefined
						}
					>
						{(() => {
							if (editandoDescricao) {
								return (
									<EditorMarkdown
										valor={card.descricao_md ?? ""}
										salvando={pendente}
										onCancelar={() => setEditandoDescricao(false)}
										onSalvar={texto => {
											setEditandoDescricao(false);
											agir(
												() =>
													atualizarCard(card.pedido_id, {
														descricao_md: texto,
													}),
												"Não foi possível salvar a descrição"
											);
										}}
									/>
								);
							}
							if (card.descricao_md?.trim()) {
								return (
									<div
										onClick={() => setEditandoDescricao(true)}
										className="-mx-2 cursor-text rounded-nested px-2 py-1 hover:bg-canvas"
									>
										<Markdown>{card.descricao_md}</Markdown>
									</div>
								);
							}
							return (
								<button
									type="button"
									onClick={() => setEditandoDescricao(true)}
									className="w-full cursor-pointer rounded-nested bg-canvas px-3 py-6 text-center text-sm text-ink/70 transition-colors hover:text-ink"
								>
									Adicionar uma descrição… Markdown funciona.
								</button>
							);
						})()}
					</Card>

					<ItensDoCard
						pedidoId={card.pedido_id}
						itens={card.itens}
						modelos={modelos}
						financeiro={financeiro}
					/>

					<Anexos
						pedidoId={card.pedido_id}
						anexos={anexos}
						pendente={card.anexosPendentes}
					/>

					<Checklists pedidoId={card.pedido_id} checklists={card.checklists} />

					<Atividade
						pedidoId={card.pedido_id}
						comentarios={card.comentarios}
						atividades={card.atividades}
						nomes={nomesPorId}
					/>

					{/*
					 * As datas que o próprio pedido guarda, e que a linha do tempo
					 * não cobre: elas são preenchidas pela passagem de status, não
					 * por alguém. "Entregue em 9/12" responde na hora o que o
					 * histórico só responde depois de procurar.
					 */}
					<Card title="Datas">
						<ul className="flex flex-col gap-1 text-xs text-mid-gray">
							<li>
								Criado em {fmtDataHora(card.created_at)}
								{card.criado_por_nome ? ` por ${card.criado_por_nome}` : ""}
							</li>
							{card.data_inicio_producao && (
								<li>Produção iniciada em {fmtData(card.data_inicio_producao)}</li>
							)}
							{card.data_conclusao_producao && (
								<li>Concluído em {fmtData(card.data_conclusao_producao)}</li>
							)}
							{card.data_entrega && (
								<li>Entregue em {fmtData(card.data_entrega)}</li>
							)}
							<li>Última alteração em {fmtDataHora(card.updated_at)}</li>
						</ul>
					</Card>
				</div>

				{/* ── Barra lateral ── */}
				<aside className="min-w-0">
					<Card className="flex flex-col gap-4">
						<div className="flex flex-col gap-1.5">
							<Input
								type="date"
								label="Prazo"
								value={card.data_prazo?.slice(0, 10) ?? ""}
								onChange={e =>
									agir(
										() =>
											atualizarCard(card.pedido_id, {
												data_prazo: e.target.value || null,
											}),
										"Não foi possível salvar o prazo"
									)
								}
							/>
							<Badge variant={PRAZO_VARIANTE[prazo]} className="self-start">
								{PRAZO_TEXTO[prazo]}
							</Badge>
							{card.data_prazo && (
								<label className="flex cursor-pointer items-center gap-1.5 text-xs text-mid-gray">
									<input
										type="checkbox"
										checked={card.prazo_concluido}
										onChange={e =>
											agir(
												() =>
													atualizarCard(card.pedido_id, {
														prazo_concluido: e.target.checked,
													}),
												"Não foi possível marcar o prazo"
											)
										}
										className="size-4 shrink-0 cursor-pointer rounded-sm accent-primary"
									/>
									Cumprido
								</label>
							)}
						</div>

						<Select
							label="Coluna"
							value={coluna.id}
							options={COLUNAS_ESTEIRA.map(c => ({
								value: c.id,
								label: c.titulo,
							}))}
							onChange={e => {
								const destino = COLUNAS_ESTEIRA.find(
									c => c.id === e.target.value
								);
								if (!destino) return;
								agir(
									() =>
										atualizarCard(card.pedido_id, {
											status: destino.statusAoEntrar,
										}),
									"Não foi possível mover"
								);
							}}
						/>

						<Select
							label="Prioridade"
							value={card.prioridade}
							options={PRIORIDADE.map(p => ({
								value: p,
								label: PRIORIDADE_LABEL[p],
							}))}
							onChange={e =>
								agir(
									() =>
										atualizarCard(card.pedido_id, {
											prioridade: e.target
												.value as (typeof PRIORIDADE)[number],
										}),
									"Não foi possível salvar"
								)
							}
						/>

						<Select
							label="Canal"
							value={card.canal}
							options={CANAL_PEDIDO.map(c => ({
								value: c,
								label: CANAL_LABEL[c],
							}))}
							onChange={e =>
								agir(
									() =>
										atualizarCard(card.pedido_id, {
											canal: e.target.value as (typeof CANAL_PEDIDO)[number],
										}),
									"Não foi possível salvar"
								)
							}
						/>

						{/*
						  * Pagamento vinha da tela antiga do pedido, que saiu do
						  * caminho. É o que decide se o card pode ir para
						  * "entregue" — perguntar isso em outra página era parte
						  * do vaivém.
						  */}
						<Select
							label="Pagamento"
							value={card.status_pagamento}
							options={STATUS_PAGAMENTO.map(p => ({
								value: p,
								label: PAGAMENTO_LABEL[p],
							}))}
							onChange={e =>
								agir(
									() =>
										atualizarCard(card.pedido_id, {
											status_pagamento: e.target
												.value as (typeof STATUS_PAGAMENTO)[number],
										}),
									"Não foi possível salvar"
								)
							}
						/>

						{card.status_pagamento !== "PENDENTE" && (
							<Select
								label="Forma"
								value={card.forma_pagamento ?? ""}
								options={[
									{ value: "", label: "Não informada" },
									...FORMA_PAGAMENTO.map(f => ({
										value: f,
										label: FORMA_LABEL[f],
									})),
								]}
								onChange={e =>
									agir(
										() =>
											atualizarCard(card.pedido_id, {
												forma_pagamento:
													(e.target.value as (typeof FORMA_PAGAMENTO)[number]) || null,
											}),
										"Não foi possível salvar"
									)
								}
							/>
						)}

						<Select
							label="Responsável"
							value={card.responsavel_id ?? ""}
							options={[
								{ value: "", label: "Ninguém" },
								...membros.map(m => ({ value: m.id, label: m.nome })),
							]}
							onChange={e =>
								agir(
									() =>
										atualizarCard(card.pedido_id, {
											responsavel_id: e.target.value || null,
										}),
									"Não foi possível salvar"
								)
							}
						/>

						<div className="flex flex-col gap-1.5">
							<Input
								label="Cliente"
								defaultValue={card.cliente_nome ?? ""}
								onBlur={e => {
									if (e.target.value !== (card.cliente_nome ?? "")) {
										agir(
											() =>
												atualizarCard(card.pedido_id, {
													cliente_nome: e.target.value,
												}),
											"Não foi possível salvar"
										);
									}
								}}
								placeholder="Nome"
							/>
							<Input
								defaultValue={card.cliente_telefone ?? ""}
								onBlur={e => {
									if (e.target.value !== (card.cliente_telefone ?? "")) {
										agir(
											() =>
												atualizarCard(card.pedido_id, {
													cliente_telefone: e.target.value,
												}),
											"Não foi possível salvar"
										);
									}
								}}
								placeholder="Telefone"
								aria-label="Telefone do cliente"
							/>
						</div>

						<div className="flex flex-col gap-1.5 border-t border-hairline pt-4">
							{/*
							  * Fica junto do cliente, e não no cabeçalho dos itens: é uma
							  * coisa que se faz COM o cliente, e o telefone que abre a
							  * conversa está logo acima.
							  */}
							<MensagemDoPedido card={card} />
							<Button
								variant="secondary"
								size="sm"
								loading={pendente}
								onClick={() =>
									startTransition(async () => {
										try {
											const r = await repetirPedido(card.pedido_id);
											showToast(`Criado ${r.numeroPedido}`, "success");
											router.push(`/producao/${r.pedidoId}`);
										} catch (e) {
											showToast(
												mensagemDeErro(e, "Não foi possível repetir o pedido"),
												"error"
											);
										}
									})
								}
							>
								<Repeat aria-hidden />
								Repetir pedido
							</Button>
							<Button
								variant="ghost"
								size="sm"
								onClick={() => {
									if (
										window.confirm(
											"Arquivar este card? Ele sai da esteira, mas os dados ficam guardados."
										)
									) {
										startTransition(async () => {
											try {
												await arquivarCard(card.pedido_id);
												router.push(voltarPara);
											} catch (e) {
												showToast(
													mensagemDeErro(e, "Não foi possível arquivar o card"),
													"error"
												);
											}
										});
									}
								}}
							>
								<Archive aria-hidden />
								Arquivar
							</Button>
						</div>
					</Card>
				</aside>
			</div>
		</div>
	);
}
