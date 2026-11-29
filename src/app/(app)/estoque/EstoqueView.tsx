"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import {
	Combobox,
	Badge,
	Button,
	Card,
	DataTable,
	EmptyState,
	Input,
	Modal,
	SegmentedControl,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtData, fmtQtd } from "@/lib/format";
import ProducaoModal from "./ProducaoModal";
import { registrarBaixaConsignacao, type EstoqueCalculadoRow } from "./actions";

export interface ModeloOption {
	modelo_id: string;
	nome: string;
	codigo: string | null;
	custo_producao: number | null;
}

export interface RevendedorOption {
	revendedor_id: string;
	nome: string;
}

export interface MovimentoProducao {
	producao_id: string;
	modelo_id: string;
	quantidade: number;
	custo_unitario: number | null;
	data_producao: string;
	observacao: string | null;
}

export interface MovimentoConsignacao {
	envio_item_id: string;
	modelo_id: string;
	modelo_nome: string;
	modelo_codigo: string | null;
	revendedor_id: string;
	revendedor_nome: string;
	data_envio: string;
	status_envio: "ABERTO" | "CONFERIDO" | "ENCERRADO";
	qtd_enviada: number;
	qtd_vendida: number | null;
	qtd_devolvida: number | null;
}

interface Props {
	readonly estoque: EstoqueCalculadoRow[];
	readonly modelos: ModeloOption[];
	readonly revendedores: RevendedorOption[];
	readonly producoes: MovimentoProducao[];
	readonly consignacao: MovimentoConsignacao[];
}

type Aba = "global" | "ponto";

const ABAS: readonly { value: Aba; label: string }[] = [
	{ value: "global", label: "Visão global" },
	{ value: "ponto", label: "Por ponto de venda" },
];

type StatusLabel = "OK" | "ATENCAO" | "REPOR" | "SEM_ESTOQUE";

type TipoEvento = "producao" | "envio" | "venda" | "devolucao";

/** Verde e laranja só aparecem como ponto — regra da identidade. */
const PONTO_EVENTO: Record<TipoEvento, string> = {
	producao: "bg-success",
	envio: "bg-primary",
	venda: "bg-warning",
	devolucao: "bg-mid-gray",
};

function statusLabel(status: StatusLabel) {
	if (status === "ATENCAO") return "ATENÇÃO";
	if (status === "SEM_ESTOQUE") return "SEM ESTOQUE";
	return status;
}

function statusVariant(status: StatusLabel) {
	if (status === "OK") return "success" as const;
	if (status === "ATENCAO") return "warning" as const;
	return "danger" as const;
}

function eventDateValue(date: string) {
	return new Date(`${date}T00:00:00`).getTime();
}

export default function EstoqueView({
	estoque,
	modelos,
	revendedores,
	producoes,
	consignacao,
}: Props) {
	const router = useRouter();
	const [, startTransition] = useTransition();
	const { showToast } = useToast();
	const [aba, setAba] = useState<Aba>("global");
	const [openModal, setOpenModal] = useState(false);
	const [revendedorId, setRevendedorId] = useState(
		revendedores[0]?.revendedor_id ?? ""
	);
	const [drawerModeloId, setDrawerModeloId] = useState<string | null>(null);
	const [baixaItem, setBaixaItem] = useState<MovimentoConsignacao | null>(null);
	const [qtdBaixa, setQtdBaixa] = useState("1");
	const [salvandoBaixa, setSalvandoBaixa] = useState(false);
	const [filtro, setFiltro] = useState("");

	const revendedorOptions = useMemo(
		() =>
			revendedores.map(r => ({
				value: r.revendedor_id,
				label: r.nome,
			})),
		[revendedores]
	);

	const porRevendedor = useMemo(() => {
		if (!revendedorId) return [];
		return consignacao
			.filter(c => c.revendedor_id === revendedorId)
			.sort(
				(a, b) => eventDateValue(b.data_envio) - eventDateValue(a.data_envio)
			);
	}, [consignacao, revendedorId]);

	const modeloSelecionado = useMemo(
		() => estoque.find(e => e.modelo_id === drawerModeloId) ?? null,
		[drawerModeloId, estoque]
	);

	const filteredEstoque = useMemo(() => {
		const normalize = (s: string) =>
			s
				.normalize("NFD")
				.replace(/[̀-ͯ]/g, "")
				.toLowerCase();
		const q = normalize(filtro.trim());
		if (!q) return estoque;
		return estoque.filter(
			r =>
				normalize(r.nome).includes(q) || normalize(r.codigo ?? "").includes(q)
		);
	}, [estoque, filtro]);

	const timeline = useMemo(() => {
		if (!drawerModeloId) return [];

		const eventos: Array<{
			id: string;
			tipo: TipoEvento;
			data: string;
			titulo: string;
			detalhe: string;
		}> = [];

		for (const p of producoes) {
			if (p.modelo_id !== drawerModeloId) continue;
			eventos.push({
				id: `p-${p.producao_id}`,
				tipo: "producao",
				data: p.data_producao,
				titulo: "Produção",
				detalhe: `Entrada de ${p.quantidade} un.`,
			});
		}

		for (const c of consignacao) {
			if (c.modelo_id !== drawerModeloId) continue;
			eventos.push({
				id: `e-${c.envio_item_id}`,
				tipo: "envio",
				data: c.data_envio,
				titulo: "Envio",
				detalhe: `${c.revendedor_nome} recebeu ${c.qtd_enviada} un.`,
			});
			if ((c.qtd_vendida ?? 0) > 0) {
				eventos.push({
					id: `v-${c.envio_item_id}`,
					tipo: "venda",
					data: c.data_envio,
					titulo: "Conferência",
					detalhe: `${c.qtd_vendida} un. vendidas`,
				});
			}
			if ((c.qtd_devolvida ?? 0) > 0) {
				eventos.push({
					id: `d-${c.envio_item_id}`,
					tipo: "devolucao",
					data: c.data_envio,
					titulo: "Devolução",
					detalhe: `${c.qtd_devolvida} un. devolvidas`,
				});
			}
		}

		return eventos.sort(
			(a, b) => eventDateValue(b.data) - eventDateValue(a.data)
		);
	}, [consignacao, drawerModeloId, producoes]);

	const colunasGlobal: ColunaTabela<EstoqueCalculadoRow>[] = useMemo(
		() => [
			{
				id: "codigo",
				cabecalho: "Código",
				soDesktop: true,
				ordenarPor: r => r.codigo,
				celula: r => <span className="font-mono text-xs text-mid-gray">{r.codigo}</span>,
			},
			{
				id: "nome",
				cabecalho: "Produto",
				ordenarPor: r => r.nome,
				celula: r => (
					<>
						<span className="font-medium text-ink">{r.nome}</span>
						<span className="block font-mono text-xs text-mid-gray sm:hidden">{r.codigo}</span>
					</>
				),
			},
			{
				id: "estoque_inicial",
				cabecalho: "Estoque inicial",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.estoque_inicial,
				celula: r => fmtQtd(r.estoque_inicial),
			},
			{
				id: "entradas",
				cabecalho: "Entradas",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.entradas,
				celula: r => fmtQtd(r.entradas),
			},
			{
				id: "saidas",
				cabecalho: "Saídas",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.saidas,
				celula: r => fmtQtd(r.saidas),
			},
			{
				id: "minimo",
				cabecalho: "Mínimo",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.estoque_minimo,
				celula: r => fmtQtd(r.estoque_minimo),
			},
			{
				id: "consignacao",
				cabecalho: "Em consignação",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.em_consignacao,
				celula: r =>
					r.em_consignacao > 0 ? (
						<span className="inline-flex items-center gap-1.5 text-ink">
							<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
							{fmtQtd(r.em_consignacao)}
						</span>
					) : (
						<span className="text-ink/60">—</span>
					),
			},
			{
				id: "disponivel",
				cabecalho: "Disponível",
				alinhamento: "direita",
				ordenarPor: r => r.disponivel,
				celula: r => <span className="font-semibold text-ink">{fmtQtd(r.disponivel)}</span>,
			},
			{
				id: "status",
				cabecalho: "Status",
				ordenarPor: r => r.status,
				celula: r => <Badge variant={statusVariant(r.status)}>{statusLabel(r.status)}</Badge>,
			},
		],
		[]
	);

	const colunasPonto: ColunaTabela<MovimentoConsignacao>[] = useMemo(
		() => [
			{
				id: "produto",
				cabecalho: "Produto",
				ordenarPor: r => r.modelo_nome,
				celula: r => (
					<>
						<span className="font-medium text-ink">{r.modelo_nome}</span>
						<span className="block font-mono text-xs text-mid-gray">
							{r.modelo_codigo ?? "—"}
						</span>
					</>
				),
			},
			{
				id: "enviada",
				cabecalho: "Qtd enviada",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.qtd_enviada,
				celula: r => fmtQtd(r.qtd_enviada),
			},
			{
				id: "vendida",
				cabecalho: "Qtd vendida",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.qtd_vendida ?? 0,
				celula: r => fmtQtd(r.qtd_vendida ?? 0),
			},
			{
				id: "devolvida",
				cabecalho: "Qtd devolvida",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: r => r.qtd_devolvida ?? 0,
				celula: r => fmtQtd(r.qtd_devolvida ?? 0),
			},
			{
				id: "consignado",
				cabecalho: "Em consignação",
				alinhamento: "direita",
				ordenarPor: r => r.qtd_enviada - (r.qtd_vendida ?? 0) - (r.qtd_devolvida ?? 0),
				celula: r => (
					<span className="font-semibold text-ink">
						{fmtQtd(r.qtd_enviada - (r.qtd_vendida ?? 0) - (r.qtd_devolvida ?? 0))}
					</span>
				),
			},
			{
				id: "data",
				cabecalho: "Data do envio",
				soDesktop: true,
				ordenarPor: r => r.data_envio,
				celula: r => <span className="tabular-nums">{fmtData(r.data_envio)}</span>,
			},
			{
				id: "acoes",
				cabecalho: <span className="sr-only">Ações</span>,
				alinhamento: "direita",
				celula: r => {
					const consignado = r.qtd_enviada - (r.qtd_vendida ?? 0) - (r.qtd_devolvida ?? 0);
					if (consignado > 0 && r.status_envio !== "ABERTO") {
						return (
							<Button
								variant="outline"
								size="sm"
								onClick={() => {
									setBaixaItem(r);
									setQtdBaixa("1");
								}}
							>
								Registrar baixa
							</Button>
						);
					}
					return <span className="text-xs text-ink/60">—</span>;
				},
			},
		],
		[]
	);

	async function confirmarBaixa() {
		if (!baixaItem) return;
		const vendida = baixaItem.qtd_vendida ?? 0;
		const devolvida = baixaItem.qtd_devolvida ?? 0;
		const max = baixaItem.qtd_enviada - vendida - devolvida;
		const qtd = Math.max(0, Math.floor(Number(qtdBaixa)));

		if (qtd <= 0) {
			showToast("Informe uma quantidade válida", "error");
			return;
		}
		if (qtd > max) {
			showToast("Quantidade maior que o saldo em consignação", "error");
			return;
		}

		setSalvandoBaixa(true);
		try {
			await registrarBaixaConsignacao(baixaItem.envio_item_id, qtd);
			showToast("Baixa registrada com sucesso", "success");
			setBaixaItem(null);
			startTransition(() => router.refresh());
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao registrar baixa",
				"error"
			);
		} finally {
			setSalvandoBaixa(false);
		}
	}

	const saldoBaixa = baixaItem
		? baixaItem.qtd_enviada - (baixaItem.qtd_vendida ?? 0) - (baixaItem.qtd_devolvida ?? 0)
		: 0;

	return (
		<>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<SegmentedControl
					label="Como ver o estoque"
					options={ABAS}
					value={aba}
					onChange={setAba}
				/>
				<Button onClick={() => setOpenModal(true)}>
					<Plus aria-hidden />
					Registrar produção
				</Button>
			</div>

			{aba === "global" ? (
				<div className="flex flex-col gap-4">
					<Input
						type="search"
						aria-label="Filtrar produtos"
						placeholder="Filtrar por nome ou código"
						value={filtro}
						onChange={e => setFiltro(e.target.value)}
						className="sm:max-w-sm"
					/>
					<Card>
						<DataTable
							titulo="Estoque por produto"
							colunas={colunasGlobal}
							linhas={filteredEstoque}
							chave={r => r.modelo_id}
							aoClicarLinha={r => setDrawerModeloId(r.modelo_id)}
							vazio={
								<EmptyState
									titulo={
										filtro ? "Nenhum produto com esse filtro" : "Nenhum produto no estoque"
									}
									descricao={
										filtro
											? "Tente outro nome ou outro código."
											: "Registre a primeira produção para o estoque começar a contar."
									}
									acao={
										filtro ? undefined : (
											<Button onClick={() => setOpenModal(true)}>
												<Plus aria-hidden />
												Registrar produção
											</Button>
										)
									}
								/>
							}
						/>
					</Card>
				</div>
			) : (
				<div className="flex flex-col gap-4">
					<Combobox
						label="Revendedor"
						options={revendedorOptions}
						placeholder="Selecione"
						searchPlaceholder="Buscar loja"
						value={revendedorId}
						onChange={setRevendedorId}
						className="sm:max-w-sm"
					/>
					<Card>
						<DataTable
							titulo="Consignação por ponto de venda"
							colunas={colunasPonto}
							linhas={porRevendedor}
							chave={r => r.envio_item_id}
							vazio={
								<EmptyState
									titulo="Nada em consignação nesta loja"
									descricao="Registre um envio para esta loja e as quantidades aparecem aqui."
								/>
							}
						/>
					</Card>
				</div>
			)}

			<ProducaoModal
				open={openModal}
				onClose={() => setOpenModal(false)}
				modelos={modelos}
			/>

			<Modal
				open={Boolean(baixaItem)}
				onClose={() => setBaixaItem(null)}
				title="Baixa individual de consignação"
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => setBaixaItem(null)}
							disabled={salvandoBaixa}
						>
							Cancelar
						</Button>
						<Button onClick={confirmarBaixa} loading={salvandoBaixa}>
							Confirmar baixa
						</Button>
					</>
				}
			>
				{baixaItem && (
					<div className="flex flex-col gap-3">
						<dl className="flex flex-col gap-1 text-sm">
							<div className="flex gap-2">
								<dt className="text-mid-gray">Produto:</dt>
								<dd className="font-medium text-ink">{baixaItem.modelo_nome}</dd>
							</div>
							<div className="flex gap-2">
								<dt className="text-mid-gray">Revendedor:</dt>
								<dd className="font-medium text-ink">{baixaItem.revendedor_nome}</dd>
							</div>
							<div className="flex gap-2">
								<dt className="text-mid-gray">Saldo em consignação:</dt>
								<dd className="font-medium text-ink tabular-nums">{fmtQtd(saldoBaixa)} un.</dd>
							</div>
						</dl>
						<Input
							label="Quantidade para baixa"
							type="number"
							min={1}
							max={Math.max(0, saldoBaixa)}
							value={qtdBaixa}
							onChange={e => setQtdBaixa(e.target.value)}
						/>
					</div>
				)}
			</Modal>

			{drawerModeloId && (
				<div className="fixed inset-0 z-40">
					<button
						type="button"
						aria-label="Fechar histórico"
						tabIndex={-1}
						onClick={() => setDrawerModeloId(null)}
						className="absolute inset-0 cursor-default bg-ink/40"
					/>
					<aside
						aria-label="Histórico de movimentações"
						className="absolute top-0 right-0 flex h-full w-full max-w-md flex-col border-l border-hairline bg-paper shadow-[0_0_0_1px_rgb(23_23_23/0.05),0_24px_48px_-12px_rgb(0_0_0/0.25)]"
					>
						<div className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
							<div className="min-w-0">
								<h2 className="text-base font-semibold text-ink">
									Histórico de movimentações
								</h2>
								<p className="mt-0.5 text-xs text-mid-gray">
									{modeloSelecionado?.nome ?? "Produto"} · saldo atual{" "}
									{fmtQtd(modeloSelecionado?.disponivel ?? 0)}
								</p>
							</div>
							<button
								type="button"
								onClick={() => setDrawerModeloId(null)}
								aria-label="Fechar"
								className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-control text-mid-gray outline-none transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
							>
								<X className="size-4" aria-hidden />
							</button>
						</div>
						<div className="flex-1 overflow-y-auto p-4">
							{timeline.length === 0 ? (
								<EmptyState
									titulo="Nenhuma movimentação neste produto"
									descricao="Produções, envios e conferências aparecem aqui assim que acontecerem."
								/>
							) : (
								<ul className="flex flex-col gap-2">
									{timeline.map(item => (
										<li
											key={item.id}
											className="rounded-nested border border-hairline bg-paper px-3 py-2"
										>
											<div className="flex items-center justify-between gap-2">
												<span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
													<span
														aria-hidden
														className={`size-1.5 shrink-0 rounded-full ${PONTO_EVENTO[item.tipo]}`}
													/>
													{item.titulo}
												</span>
												<span className="text-xs text-mid-gray tabular-nums">
													{fmtData(item.data)}
												</span>
											</div>
											<p className="mt-1 text-xs text-mid-gray">{item.detalhe}</p>
										</li>
									))}
								</ul>
							)}
						</div>
					</aside>
				</div>
			)}
		</>
	);
}
