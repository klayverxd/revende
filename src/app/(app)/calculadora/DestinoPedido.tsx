"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Button, Card, Combobox, Input, Select, SegmentedControl, useToast } from "@/components/ui";
import { fmtBRL, fmtQtd, parseNum } from "@/lib/format";
import type { CalculoSnapshot } from "@/lib/queries/calculo";
import {
	criarPedidoDoCalculo,
	usarCustoEmItem,
	usarCustoEmPedido,
} from "./destinoActions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * O custo indo para um PEDIDO — o irmão de "Salvar no catálogo".
 *
 * O catálogo resolve o produto que se repete. Não resolve "20 chaveiros de
 * bola de esporte": uma venda de verdade, que precisa entrar no financeiro, e
 * um produto que não vale cadastrar. Daqui o custo vai para um item livre,
 * que o financeiro conta igual.
 *
 * Três situações, e a primeira só aparece quando se chega por ela:
 *
 *   1. VIM DE UM ITEM (`?item=`). O card mandou para cá com o item já
 *      escolhido. Um botão só, e volta para o card.
 *   2. PEDIDO NOVO. O caminho do atendimento: o cliente pergunta, você
 *      calcula, manda o orçamento, e se der certo vira card — com o preço
 *      que foi para o orçamento, não um redigitado.
 *   3. PEDIDO QUE JÁ EXISTE. Mais uma peça num pedido que está rolando.
 */

export interface PedidoOption {
	pedido_id: string;
	numero_pedido: string;
	titulo: string | null;
	cliente_nome: string | null;
}

export interface ColunaOption {
	id: string;
	titulo: string;
}

/** De onde o card mandou: o item que está esperando um custo. */
export interface ItemContexto {
	pedidoId: string;
	itemId: string;
	numeroPedido: string;
	descricao: string;
	quantidade: number;
}

interface Props {
	pedidos: readonly PedidoOption[];
	colunas: readonly ColunaOption[];
	/** A coluna em que um pedido nascido de um cálculo cai por padrão. */
	colunaPadrao: string;
	item: ItemContexto | null;
	nomeSugerido: string;
	quantidadeSugerida: number;
	custoUnitario: number;
	precoSugerido: number;
	temCusto: boolean;
	snapshot: () => CalculoSnapshot;
}

type Modo = "novo" | "existente";

export default function DestinoPedido({
	pedidos,
	colunas,
	colunaPadrao,
	item,
	nomeSugerido,
	quantidadeSugerida,
	custoUnitario,
	precoSugerido,
	temCusto,
	snapshot,
}: Props) {
	const router = useRouter();
	const { showToast } = useToast();

	const [modo, setModo] = useState<Modo>("novo");
	const [descricao, setDescricao] = useState("");
	const [quantidade, setQuantidade] = useState("");
	const [coluna, setColuna] = useState(colunaPadrao);
	const [cliente, setCliente] = useState("");
	const [pedidoId, setPedidoId] = useState("");
	const [salvando, setSalvando] = useState(false);

	/**
	 * Os campos nascem vazios e caem no sugerido na hora de enviar.
	 *
	 * Preencher o estado com o sugerido congelaria o valor: quem mexesse na
	 * calculadora depois continuaria mandando o número velho, sem perceber.
	 */
	const descricaoFinal = descricao.trim() || nomeSugerido.trim();
	const qtdDigitada = parseNum(quantidade);
	const qtdFinal = qtdDigitada > 0 ? Math.round(qtdDigitada) : quantidadeSugerida;

	const pronto = temCusto && custoUnitario > 0;

	async function envolver(acao: () => Promise<void>, erro: string) {
		setSalvando(true);
		try {
			await acao();
		} catch (e) {
			showToast(mensagemDeErro(e, erro), "error");
		} finally {
			setSalvando(false);
		}
	}

	function usarNoItem() {
		if (!item) return;
		return envolver(async () => {
			await usarCustoEmItem({
				pedidoId: item.pedidoId,
				itemId: item.itemId,
				custoUnit: custoUnitario,
				precoVendaUnit: null,
				calculo: snapshot(),
			});
			showToast(`Custo gravado em ${item.numeroPedido}`, "success");
			router.push(`/producao/${item.pedidoId}`);
		}, "Não foi possível gravar o custo no item");
	}

	function criarPedido() {
		if (!descricaoFinal) {
			showToast("Diga o que é a peça antes de criar o pedido", "error");
			return;
		}
		return envolver(async () => {
			const { pedidoId: novo, numeroPedido } = await criarPedidoDoCalculo({
				colunaId: coluna,
				titulo: descricaoFinal,
				clienteNome: cliente.trim() || undefined,
				descricao: descricaoFinal,
				quantidade: qtdFinal,
				custoUnit: custoUnitario,
				precoVendaUnit: precoSugerido > 0 ? precoSugerido : null,
				calculo: snapshot(),
			});
			showToast(`${numeroPedido} criado`, "success");
			router.push(`/producao/${novo}`);
		}, "Não foi possível criar o pedido");
	}

	function acrescentar() {
		if (!pedidoId) {
			showToast("Escolha o pedido que vai receber a peça", "error");
			return;
		}
		if (!descricaoFinal) {
			showToast("Diga o que é a peça", "error");
			return;
		}
		return envolver(async () => {
			await usarCustoEmPedido({
				pedidoId,
				descricao: descricaoFinal,
				quantidade: qtdFinal,
				custoUnit: custoUnitario,
				precoVendaUnit: precoSugerido > 0 ? precoSugerido : null,
				calculo: snapshot(),
			});
			showToast("Peça acrescentada ao pedido", "success");
			router.push(`/producao/${pedidoId}`);
		}, "Não foi possível acrescentar a peça");
	}

	// ── 1. vim de um item ───────────────────────────────────────────────────
	if (item) {
		return (
			<Card
				title="Usar neste item"
				description={`${item.descricao} · ${item.numeroPedido}`}
			>
				<Resumo
					custoUnitario={custoUnitario}
					preco={null}
					quantidade={item.quantidade}
					rotuloQtd="no pedido"
					quantidadeCalculo={quantidadeSugerida}
					pronto={pronto}
				/>
				<div className="mt-4 flex flex-wrap items-center gap-3">
					<Button onClick={usarNoItem} loading={salvando} disabled={!pronto}>
						<ArrowRight aria-hidden />
						Gravar o custo e voltar
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => router.push(`/producao/${item.pedidoId}`)}
					>
						Voltar sem gravar
					</Button>
				</div>
			</Card>
		);
	}

	// ── 2 e 3. pedido novo ou já existente ──────────────────────────────────
	return (
		<Card
			title="Usar num pedido"
			description="Vira uma peça do pedido, sem passar pelo catálogo."
			className="@container"
		>
			<div className="flex flex-col gap-4">
				<SegmentedControl
					label="Para onde"
					value={modo}
					onChange={(v: Modo) => setModo(v)}
					options={[
						{ value: "novo", label: "Pedido novo" },
						{ value: "existente", label: "Pedido que já existe" },
					]}
				/>

				{modo === "existente" && (
					<Combobox
						label="Pedido"
						placeholder="Escolha o pedido"
						searchPlaceholder="Buscar por número, título ou cliente"
						emptyText="Nenhum pedido aberto"
						value={pedidoId}
						onChange={setPedidoId}
						options={pedidos.map(p => ({
							value: p.pedido_id,
							label: p.titulo || p.numero_pedido,
							sublabel: [p.numero_pedido, p.cliente_nome].filter(Boolean).join(" · "),
						}))}
					/>
				)}

				<div className="flex flex-col gap-3 @sm:flex-row">
					<Input
						label="O que é"
						placeholder={nomeSugerido || "Ex.: chaveiro de bola de esporte"}
						value={descricao}
						onChange={e => setDescricao(e.target.value)}
						className="@sm:flex-1"
					/>
					<Input
						label="Quantas o cliente quer"
						type="number"
						inputMode="numeric"
						placeholder={String(quantidadeSugerida)}
						value={quantidade}
						onChange={e => setQuantidade(e.target.value)}
						className="@sm:w-44"
					/>
				</div>

				{modo === "novo" && (
					<div className="flex flex-col gap-3 @sm:flex-row">
						<Select
							label="Em que coluna"
							value={coluna}
							onChange={e => setColuna(e.target.value)}
							options={colunas.map(c => ({ value: c.id, label: c.titulo }))}
							className="@sm:w-48"
						/>
						<Input
							label="Cliente (opcional)"
							placeholder="Quem pediu"
							value={cliente}
							onChange={e => setCliente(e.target.value)}
							className="@sm:flex-1"
						/>
					</div>
				)}

				<Resumo
					custoUnitario={custoUnitario}
					preco={precoSugerido > 0 ? precoSugerido : null}
					quantidade={qtdFinal}
					rotuloQtd="para o cliente"
					quantidadeCalculo={quantidadeSugerida}
					pronto={pronto}
				/>

				<div>
					{modo === "novo" ? (
						<Button onClick={criarPedido} loading={salvando} disabled={!pronto}>
							<ClipboardList aria-hidden />
							Criar o pedido
						</Button>
					) : (
						<Button onClick={acrescentar} loading={salvando} disabled={!pronto}>
							<ArrowRight aria-hidden />
							Acrescentar ao pedido
						</Button>
					)}
				</div>
			</div>
		</Card>
	);
}

/**
 * O resumo — e o aviso que existe por um motivo só.
 *
 * A calculadora pensa em LOTE (11 peças numa placa); o pedido pensa nas peças
 * que o cliente quer. São números diferentes, e o que vai para o item é
 * sempre o custo POR PEÇA. Confundir os dois não gera erro nenhum: gera um
 * custo vinte vezes maior num pedido que parece certo. Por isso, quando as
 * duas quantidades não batem, as duas aparecem escritas.
 */
function Resumo({
	custoUnitario,
	preco,
	quantidade,
	rotuloQtd,
	quantidadeCalculo,
	pronto,
}: {
	custoUnitario: number;
	preco: number | null;
	quantidade: number;
	rotuloQtd: string;
	quantidadeCalculo: number;
	pronto: boolean;
}) {
	if (!pronto) {
		return (
			<p className="rounded-nested bg-canvas p-3 text-sm text-ink/70">
				Monte o cálculo acima — com o custo pronto, ele pode ir para um pedido.
			</p>
		);
	}

	return (
		<div className="rounded-nested bg-canvas p-3">
			<dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
				<Par rotulo="Custo por peça" valor={fmtBRL(custoUnitario)} />
				{preco != null && <Par rotulo="Preço por peça" valor={fmtBRL(preco)} />}
				<Par rotulo={`Peças ${rotuloQtd}`} valor={fmtQtd(quantidade)} />
			</dl>
			{quantidade !== quantidadeCalculo && (
				<p className="mt-2 flex items-start gap-2 text-xs text-ink/70">
					<span aria-hidden className="mt-1 size-2 shrink-0 rounded-full bg-warning" />
					<span>
						O cálculo acima é de um lote de {fmtQtd(quantidadeCalculo)}. O que vai para o
						pedido é o custo <strong>por peça</strong>, então a diferença não atrapalha —
						mas confira se o lote dá conta das {fmtQtd(quantidade)}.
					</span>
				</p>
			)}
		</div>
	);
}

function Par({ rotulo, valor }: { rotulo: string; valor: string }) {
	return (
		<div>
			<dt className="text-xs text-ink/60">{rotulo}</dt>
			<dd className="font-medium tabular-nums text-ink">{valor}</dd>
		</div>
	);
}
