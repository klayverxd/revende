"use client";

import { useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDownNarrowWide, PanelLeftClose, Plus, Table2 } from "lucide-react";
import { Input, PageHeading, useToast } from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL } from "@/lib/format";
import { cardCorresponde, palavrasDaBusca, sufixoDaBusca } from "@/modules/pedido/busca";
import {
	COLUNAS_ESTEIRA,
	colunaDoStatus,
	ordemEntre,
	statusAoMover,
	type ColunaEsteira,
	type PedidoStatus,
} from "@/modules/pedido/status";
import { somarFinanceiro } from "@/modules/pedido/financeiro";
import type { CardEsteira as Card } from "@/lib/queries/esteira";
import { moverCard, ordenarColunaPorPrazo } from "./actions";
import CardEsteira from "./CardEsteira";
import CapturaRapida from "./CapturaRapida";
import { useRolagemLateral } from "./useRolagemLateral";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * O kanban da esteira de produção.
 *
 * Drag-and-drop com a API nativa do HTML5 — nenhuma dependência nova. O
 * arrasto é otimista: o card se move na tela na hora e a action grava depois,
 * porque esperar o round-trip para cada arrasto tornaria o quadro pesado de
 * usar.
 *
 * **A busca filtra o quadro sem tirar coluna nenhuma do lugar.** Cada coluna
 * mostra só os cards que batem, com a contagem dos que batem, e a coluna
 * recolhida que tem resultado ganha destaque: é ali que cai o pedido já
 * entregue que alguém foi procurar. O filtro é só na tela; arrastar um card
 * com a busca ligada solta entre os vizinhos visíveis, e é ali que ele fica.
 * O termo vai para o endereço (`?q=`) por `history.replaceState`, que não
 * refaz a página a cada tecla, e volta do card pelo botão "Voltar".
 */

interface Props {
	readonly cards: Card[];
	readonly hoje: string;
	readonly nomesPorUsuario: Record<string, string>;
	/** A linha abaixo do título quando não há busca. */
	readonly descricao: string;
	readonly buscaInicial: string;
}

/** Movimento otimista aplicado sobre a lista vinda do servidor. */
type Movimento = {
	pedidoId: string;
	status: PedidoStatus;
	ordem: number;
};

export default function Esteira({
	cards,
	hoje,
	nomesPorUsuario,
	descricao,
	buscaInicial,
}: Props) {
	const { showToast } = useToast();
	const [busca, setBusca] = useState(buscaInicial);
	const buscando = palavrasDaBusca(busca).length > 0;

	function aoBuscar(termo: string) {
		setBusca(termo);
		window.history.replaceState(null, "", `/producao${sufixoDaBusca(termo)}`);
	}
	const [, startTransition] = useTransition();
	const [pendente, iniciarOrdenacao] = useTransition();

	/**
	 * Põe a coluna na ordem em que o trabalho vence.
	 *
	 * É uma reorganização de verdade, não um modo de exibição: grava a
	 * `ordem_esteira` e continua valendo depois. Dois modos de ordem — um
	 * manual e um por data — brigariam a cada arrasto, e o arrasto é a
	 * interação principal do quadro.
	 */
	function ordenarPorEntrega(coluna: ColunaEsteira) {
		iniciarOrdenacao(async () => {
			try {
				await ordenarColunaPorPrazo(coluna.id);
				showToast(`${coluna.titulo} na ordem da entrega`, "success");
			} catch (e) {
				showToast(
					mensagemDeErro(e, "Não foi possível ordenar"),
					"error"
				);
			}
		});
	}

	const [cardsOtimistas, aplicarMovimento] = useOptimistic(
		cards,
		(atuais: Card[], mov: Movimento) =>
			atuais.map(c =>
				c.pedido_id === mov.pedidoId
					? { ...c, status: mov.status, ordem_esteira: mov.ordem }
					: c
			)
	);

	const [arrastando, setArrastando] = useState<string | null>(null);
	const [colunaAlvo, setColunaAlvo] = useState<string | null>(null);
	/**
	 * A coluna que está com a janela de "nova tarefa" aberta.
	 *
	 * Uma janela só para o quadro inteiro, e não uma por coluna: montar e
	 * desmontar a cada abertura é o que faz os campos nascerem limpos sem
	 * nenhum efeito de reset.
	 */
	const [novoEm, setNovoEm] = useState<ColunaEsteira | null>(null);
	const [recolhidas, setRecolhidas] = useState<Set<string>>(
		() => new Set(COLUNAS_ESTEIRA.filter(c => c.recolhidaPorPadrao).map(c => c.id))
	);
	const arrastandoRef = useRef<string | null>(null);
	const { trilhoRef, aoArrastarSobre, aoApontar, agarrando } = useRolagemLateral();

	const porColuna = useMemo(() => {
		const mapa = new Map<string, Card[]>(
			COLUNAS_ESTEIRA.map(c => [c.id, [] as Card[]])
		);
		for (const card of cardsOtimistas) {
			if (!cardCorresponde(card, busca)) continue;
			mapa.get(colunaDoStatus(card.status).id)?.push(card);
		}
		for (const lista of mapa.values()) {
			lista.sort(
				(a, b) => (a.ordem_esteira ?? 0) - (b.ordem_esteira ?? 0)
			);
		}
		return mapa;
	}, [cardsOtimistas, busca]);

	const encontrados = buscando
		? [...porColuna.values()].reduce((soma, lista) => soma + lista.length, 0)
		: 0;
	const termo = busca.trim();

	function alternarRecolhida(id: string) {
		setRecolhidas(prev => {
			const proximo = new Set(prev);
			if (proximo.has(id)) proximo.delete(id);
			else proximo.add(id);
			return proximo;
		});
	}

	/**
	 * Solta o card na coluna, na posição do índice indicado.
	 * `indice` é a posição de inserção: 0 = topo, lista.length = fim.
	 */
	function soltar(coluna: ColunaEsteira, indice: number) {
		const pedidoId = arrastandoRef.current;
		arrastandoRef.current = null;
		setArrastando(null);
		setColunaAlvo(null);
		if (!pedidoId) return;

		const card = cardsOtimistas.find(c => c.pedido_id === pedidoId);
		if (!card) return;

		const destino = (porColuna.get(coluna.id) ?? []).filter(
			c => c.pedido_id !== pedidoId
		);
		const anterior = destino[indice - 1]?.ordem_esteira ?? null;
		const posterior = destino[indice]?.ordem_esteira ?? null;
		const ordem = ordemEntre(anterior, posterior);

		const novoStatus = statusAoMover(card.status, coluna.id);
		if (!novoStatus) return;

		// Nada mudou: mesma coluna e mesma vizinhança.
		if (novoStatus === card.status && card.ordem_esteira === ordem) return;

		startTransition(async () => {
			aplicarMovimento({ pedidoId, status: novoStatus, ordem });
			try {
				await moverCard(pedidoId, coluna.id, ordem);
			} catch (e) {
				showToast(
					mensagemDeErro(e, "Não foi possível mover o card"),
					"error"
				);
			}
		});
	}

	return (
		<div className="flex flex-col gap-4">
			<PageHeading
				titulo="Esteira de produção"
				descricao={
					<span aria-live="polite">
						{!buscando
							? descricao
							: encontrados === 0
								? `Nenhum card com “${termo}”. Tente o número do pedido ou o nome do cliente.`
								: `${encontrados} ${encontrados === 1 ? "card" : "cards"} com “${termo}”.`}
					</span>
				}
				acao={
					<div className="flex flex-wrap items-center gap-2">
						{/*
						 * Procura no que se lê na frente do card: número, título,
						 * cliente, produtos e etiquetas. Ver `@/modules/pedido/busca`.
						 */}
						<Input
							type="search"
							aria-label="Buscar card na esteira"
							placeholder="Buscar card…"
							value={busca}
							onChange={e => aoBuscar(e.target.value)}
							onKeyDown={e => {
								if (e.key === "Escape") aoBuscar("");
							}}
							className="w-full sm:w-60"
						/>
						<Link href="/producao/lista" className={buttonClasses({ variant: "outline" })}>
							<Table2 aria-hidden />
							Ver como tabela
						</Link>
					</div>
				}
			/>

			{/*
			 * `overscroll-x-contain` é o que mantém o gesto dentro do trilho.
			 * Sem ele, a rolagem encadeia: chegando ao fim das colunas o celular
			 * continua o movimento na página — e no iOS isso vira o gesto de
			 * voltar, que tira a pessoa da esteira no meio de arrastar um card.
			 *
			 * O encaixe (`snap`) só vale no celular, onde o dedo joga o trilho e
			 * ele parava no meio de um card. No desktop ele atrapalharia a
			 * rolagem automática enquanto se arrasta um card entre colunas.
			 *
			 * No desktop o trilho tem ALTURA: vai da barra superior ao rodapé da
			 * janela (10,5rem é o que fica acima e abaixo dele — 48px de barra,
			 * 24px de respiro, o cabeçalho da página e o respiro de baixo). Sem
			 * isso a coluna tinha a altura do seu conteúdo: uma coluna com dois
			 * cards virava um retalho curto no alto de uma tela vazia, e a área de
			 * soltar o card era só aquele pedaço. Quem rola por dentro agora é a
			 * lista de cards, que ganha o que sobra da coluna.
			 *
			 * `onDragOver` e `onPointerDown` são as três formas de andar de lado —
			 * borda que puxa com o card no ar, puxar o vazio e botão do meio. Ver
			 * `useRolagemLateral`.
			 */}
			<div
				ref={trilhoRef}
				onDragOver={aoArrastarSobre}
				onPointerDown={aoApontar}
				className={`flex gap-3 snap-x snap-proximity scroll-pl-4 overflow-x-auto overscroll-x-contain rolagem-fina pb-4 -mx-4 px-4 md:mx-0 md:px-0 md:h-[calc(100dvh-10.5rem)] md:snap-none md:scroll-pl-0 ${
					agarrando ? "cursor-grabbing select-none" : ""
				}`}
			>
				{COLUNAS_ESTEIRA.map(coluna => {
					const lista = porColuna.get(coluna.id) ?? [];
					const recolhida = recolhidas.has(coluna.id);
					const total = somarFinanceiro(lista.map(c => c.financeiro));
					const alvo = colunaAlvo === coluna.id;
					// Recolhida com resultado da busca: é onde cai o pedido já entregue.
					const temResultado = buscando && lista.length > 0;

					if (recolhida) {
						return (
							<button
								key={coluna.id}
								type="button"
								onClick={() => alternarRecolhida(coluna.id)}
								onDragOver={e => {
									e.preventDefault();
									setColunaAlvo(coluna.id);
								}}
								onDrop={() => soltar(coluna, 0)}
								title={`Expandir ${coluna.titulo}`}
								aria-label={
									temResultado
										? `Expandir ${coluna.titulo}: ${lista.length} ${lista.length === 1 ? "card encontrado" : "cards encontrados"}`
										: undefined
								}
								className={`flex w-11 shrink-0 snap-start cursor-pointer flex-col items-center gap-2 rounded-control border py-3 transition-colors hover:bg-primary-soft ${
									alvo || temResultado
										? "border-primary bg-primary-soft"
										: "border-hairline bg-canvas"
								}`}
							>
								<span
									className={`text-xs font-semibold tabular-nums ${
										temResultado ? "text-accent" : "text-ink"
									}`}
								>
									{lista.length}
								</span>
								<span
									className="text-[11px] font-medium text-ink/70 whitespace-nowrap"
									style={{ writingMode: "vertical-rl" }}
								>
									{coluna.titulo}
								</span>
							</button>
						);
					}

					return (
						<section
							key={coluna.id}
							className={`flex w-[16.5rem] shrink-0 snap-start flex-col rounded-card border transition-colors ${
								alvo
									? "border-primary bg-primary-soft"
									: "border-hairline bg-canvas"
							}`}
							onDragOver={e => {
								e.preventDefault();
								setColunaAlvo(coluna.id);
							}}
							onDragLeave={e => {
								// Só limpa quando o ponteiro sai da coluna de fato, não ao
								// passar sobre um card filho.
								if (!e.currentTarget.contains(e.relatedTarget as Node)) {
									setColunaAlvo(null);
								}
							}}
							onDrop={() => soltar(coluna, lista.length)}
						>
							<header className="flex items-center justify-between gap-1 px-3 pt-3 pb-1.5">
								<div className="flex min-w-0 items-center gap-1.5">
									<h2 className="truncate text-xs font-semibold tracking-wide text-ink uppercase">
										{coluna.titulo}
									</h2>
									<span className="shrink-0 text-[11px] text-ink/70 tabular-nums">
										{lista.length}
									</span>
								</div>
								<div className="flex shrink-0 items-center">
									{/*
									 * O "+" mora no CABEÇALHO, que fica fora da lista e por isso
									 * não rola junto com os cards. Antes era um campo no fim da
									 * coluna: numa coluna cheia, anotar exigia rolar até embaixo.
									 */}
									<button
										type="button"
										onClick={() => setNovoEm(coluna)}
										title="Adicionar card"
										aria-label={`Adicionar card em ${coluna.titulo}`}
										className="inline-flex size-7 cursor-pointer items-center justify-center rounded-nested text-ink/60 transition-colors hover:bg-paper hover:text-accent"
									>
										<Plus aria-hidden className="size-4" />
									</button>
									{/*
									 * Só aparece com dois cards ou mais: ordenar uma fila de um
									 * não faz nada, e o botão só ocuparia o canto.
									 */}
									{lista.length > 1 && (
										<button
											type="button"
											disabled={pendente}
											onClick={() => ordenarPorEntrega(coluna)}
											title="Ordenar pela entrega mais próxima"
											aria-label={`Ordenar ${coluna.titulo} pela entrega mais próxima`}
											className="inline-flex size-7 cursor-pointer items-center justify-center rounded-nested text-ink/60 transition-colors hover:bg-paper hover:text-ink disabled:opacity-50"
										>
											<ArrowDownNarrowWide aria-hidden className="size-4" />
										</button>
									)}
									<button
										type="button"
										onClick={() => alternarRecolhida(coluna.id)}
										title="Recolher coluna"
										aria-label={`Recolher ${coluna.titulo}`}
										className="-mr-1 inline-flex size-7 cursor-pointer items-center justify-center rounded-nested text-ink/60 transition-colors hover:bg-paper hover:text-ink"
									>
										<PanelLeftClose aria-hidden className="size-4" />
									</button>
								</div>
							</header>

							{total.receita > 0 && (
								<p className="px-3 pb-1.5 text-[11px] text-ink/70 tabular-nums">
									{fmtBRL(total.receita)}
									{total.temCustos && (
										<span className={total.lucro >= 0 ? "" : "text-danger"}>
											{" · "}
											{fmtBRL(total.lucro)}
										</span>
									)}
								</p>
							)}

							{/*
							 * No celular a coluna NÃO rola por dentro: ela cresce e quem
							 * rola é a página. Uma caixa de 540px com rolagem própria
							 * dentro de uma página que também rola rouba o gesto — o
							 * dedo move a coluna quando a pessoa queria mover a página, e
							 * a barra de rolagem aparece no meio da tela. `dvh` em vez de
							 * `vh` porque no celular a barra do navegador entra e sai, e
							 * `100vh` conta a tela com ela escondida.
							 */}
							<div className="rolagem-fina flex min-h-16 flex-1 flex-col gap-2 px-3 pb-3 md:min-h-0 md:overflow-y-auto md:overscroll-contain">
								{/*
								 * Coluna vazia convida a agir em vez de dizer "Vazio": é a
								 * segunda porta da mesma janela, e no celular é a que cai
								 * debaixo do polegar. Com busca, vazia quer dizer "nada bate
								 * aqui", e convidar a criar card ali seria responder outra
								 * pergunta.
								 */}
								{lista.length === 0 &&
									(alvo ? (
										<p className="py-6 text-center text-xs text-accent">Solte aqui</p>
									) : buscando ? (
										<p className="py-6 text-center text-xs text-ink/60">Nada aqui</p>
									) : (
										<button
											type="button"
											onClick={() => setNovoEm(coluna)}
											className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-nested border border-dashed border-hairline py-6 text-xs font-medium text-ink/60 transition-colors hover:border-primary hover:bg-primary-soft hover:text-accent"
										>
											<Plus aria-hidden className="size-4" />
											Adicionar card
										</button>
									))}

								{lista.map((card, i) => (
									<div
										key={card.pedido_id}
										onDragOver={e => {
											e.preventDefault();
											e.stopPropagation();
											setColunaAlvo(coluna.id);
										}}
										onDrop={e => {
											e.stopPropagation();
											// Solta acima ou abaixo, conforme a metade do card.
											const caixa = e.currentTarget.getBoundingClientRect();
											const acima = e.clientY < caixa.top + caixa.height / 2;
											soltar(coluna, acima ? i : i + 1);
										}}
									>
										<CardEsteira
											card={card}
											hoje={hoje}
											responsavelNome={
												card.responsavel_id
													? nomesPorUsuario[card.responsavel_id]
													: null
											}
											nomesPorUsuario={nomesPorUsuario}
											busca={termo}
											arrastando={arrastando === card.pedido_id}
											onDragStart={() => {
												arrastandoRef.current = card.pedido_id;
												setArrastando(card.pedido_id);
											}}
											onDragEnd={() => {
												arrastandoRef.current = null;
												setArrastando(null);
												setColunaAlvo(null);
											}}
										/>
									</div>
								))}
							</div>
						</section>
					);
				})}
			</div>

			{novoEm && (
				<CapturaRapida
					key={novoEm.id}
					coluna={novoEm}
					onFechar={() => setNovoEm(null)}
				/>
			)}
		</div>
	);
}
