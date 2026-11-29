"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Pencil, Plus, TriangleAlert } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	Input,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { clamp, fmtBRL, fmtData, hojeISO, parseNum } from "@/lib/format";
import { confirmarConferenciaRevendedor, salvarPrecoNoCadastro, editarDataEnvio, editarDataConferencia } from "../../actions";
import type { RevendedorResumo } from "../../types";

export interface ConferenciaItemMulti {
	envio_item_id: string;
	envio_id: string;
	modelo_id: string;
	modelo_nome: string;
	modelo_codigo: string | null;
	qtd_enviada: number;
	qtd_vendida: number;
	qtd_devolvida: number;
	preco_unitario: number | null;
	valor_minimo_unit: number | null;
}

export interface EnvioComItens {
	envio_id: string;
	data_envio: string;
	itens: ConferenciaItemMulti[];
}

interface ItemMerged {
	modelo_id: string;
	modelo_nome: string;
	modelo_codigo: string | null;
	total_restante: number;
	preco_unitario: number | null;
	valor_minimo_unit: number | null;
	/** envio_items ordered oldest-first (from server) */
	envio_items: ConferenciaItemMulti[];
}

export interface HistoricoEnvio {
	envio_id: string;
	data_envio: string;
	status: "ABERTO" | "CONFERIDO" | "ENCERRADO";
	itens: Array<{
		modelo_nome: string;
		modelo_codigo: string | null;
		qtd_enviada: number;
		qtd_vendida: number;
		qtd_devolvida: number;
	}>;
	acerto_id: string | null;
	acerto_valor: number | null;
	acerto_status: "PENDENTE" | "RECEBIDO" | null;
	data_conferencia: string | null;
}

interface Props {
	readonly revendedor: RevendedorResumo;
	readonly envios: EnvioComItens[];
	readonly historicoEnvios: HistoricoEnvio[];
}

interface LinhaVendida {
	nome: string;
	qtd: number;
	valor: number;
	semPreco: boolean;
}

function qtdRestante(item: ConferenciaItemMulti) {
	return item.qtd_enviada - item.qtd_vendida - item.qtd_devolvida;
}

/** Aggregate envio_items by modelo_id across all envios. */
function computeMergedItems(envios: EnvioComItens[]): ItemMerged[] {
	const map = new Map<string, ItemMerged>();
	for (const envio of envios) {
		for (const item of envio.itens) {
			if (!map.has(item.modelo_id)) {
				map.set(item.modelo_id, {
					modelo_id: item.modelo_id,
					modelo_nome: item.modelo_nome,
					modelo_codigo: item.modelo_codigo,
					total_restante: 0,
					preco_unitario: item.preco_unitario,
					valor_minimo_unit: item.valor_minimo_unit,
					envio_items: [],
				});
			}
			const m = map.get(item.modelo_id);
			if (!m) continue;
			m.total_restante += qtdRestante(item);
			m.envio_items.push(item);
		}
	}
	return Array.from(map.values());
}

/**
 * Distribute sold/returned/remaining back to individual envio_items oldest-first.
 * Sold drains first, then returned, remaining stays in newest items.
 */
function distribuirQuantidades(
	mergedItems: ItemMerged[],
	contadaState: Record<string, string>,
	devolvidaState: Record<string, string>
): Record<string, { qtdContada: number; qtdDevolvida: number }> {
	const result: Record<string, { qtdContada: number; qtdDevolvida: number }> =
		{};
	for (const m of mergedItems) {
		const contadaTotal = clamp(
			Math.floor(parseNum(contadaState[m.modelo_id] ?? "0")),
			0,
			m.total_restante
		);
		const devolvidaTotal = clamp(
			Math.floor(parseNum(devolvidaState[m.modelo_id] ?? "0")),
			0,
			m.total_restante - contadaTotal
		);
		let vendidaRestante = m.total_restante - contadaTotal - devolvidaTotal;
		let devolvidaRestante = devolvidaTotal;
		for (const item of m.envio_items) {
			const restante = qtdRestante(item);
			const vendidaItem = Math.min(restante, vendidaRestante);
			vendidaRestante -= vendidaItem;
			const devolvidaItem = Math.min(restante - vendidaItem, devolvidaRestante);
			devolvidaRestante -= devolvidaItem;
			result[item.envio_item_id] = {
				qtdContada: restante - vendidaItem - devolvidaItem,
				qtdDevolvida: devolvidaItem,
			};
		}
	}
	return result;
}

/** 44px de alvo: a contagem é feita em pé, dentro da loja, com o polegar. */
const BOTAO_QTD = [
	"grid size-11 shrink-0 cursor-pointer place-items-center rounded-control",
	"border border-hairline bg-paper text-ink transition-colors",
	"not-disabled:hover:bg-surface-alt disabled:cursor-not-allowed disabled:opacity-40",
	"outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
].join(" ");

/**
 * Quantidade com dois botões grandes e teclado numérico — digitar número no
 * celular, em pé, segurando uma peça na outra mão, não funciona.
 */
function CampoQuantidade({
	id,
	label,
	valor,
	max,
	aoDigitar,
	aoSair,
	aoAjustar,
}: Readonly<{
	id: string;
	label: string;
	valor: string;
	max: number;
	aoDigitar: (texto: string) => void;
	aoSair: (texto: string) => void;
	aoAjustar: (novo: number) => void;
}>) {
	const atual = clamp(Math.floor(parseNum(valor)), 0, max);

	return (
		<div className="flex flex-col gap-1.5">
			<label htmlFor={id} className="text-sm font-medium text-ink">
				{label}
			</label>
			<div className="flex items-center gap-2">
				<button
					type="button"
					onClick={() => aoAjustar(atual - 1)}
					disabled={atual <= 0}
					aria-label={`Diminuir ${label.toLowerCase()}`}
					className={BOTAO_QTD}
				>
					<Minus className="size-4" aria-hidden />
				</button>
				<Input
					id={id}
					type="number"
					placeholder="0"
					min={0}
					max={max}
					step={1}
					className="min-w-0 flex-1"
					style={{ textAlign: "center" }}
					value={valor}
					onChange={e => aoDigitar(e.target.value)}
					onBlur={e => aoSair(e.target.value)}
				/>
				<button
					type="button"
					onClick={() => aoAjustar(atual + 1)}
					disabled={atual >= max}
					aria-label={`Aumentar ${label.toLowerCase()}`}
					className={BOTAO_QTD}
				>
					<Plus className="size-4" aria-hidden />
				</button>
			</div>
		</div>
	);
}

const COLUNAS_VENDIDAS: ColunaTabela<LinhaVendida>[] = [
	{
		id: "nome",
		cabecalho: "Produto",
		celula: l => (
			<span className="flex items-center gap-1.5">
				<span className="min-w-0 truncate text-ink">{l.nome}</span>
				{l.semPreco && (
					<TriangleAlert aria-label="Sem preço" className="size-3.5 shrink-0 text-warning" />
				)}
			</span>
		),
	},
	{
		id: "qtd",
		cabecalho: "Qtd.",
		alinhamento: "direita",
		celula: l => `${l.qtd} un.`,
	},
	{
		id: "valor",
		cabecalho: "Valor",
		alinhamento: "direita",
		celula: l => <span className="font-medium text-ink">{fmtBRL(l.valor)}</span>,
	},
];

export default function ConferenciaRevendedorForm({
	revendedor,
	envios,
	historicoEnvios,
}: Props) {
	const { showToast } = useToast();
	const router = useRouter();
	const [saving, setSaving] = useState(false);
	const [usarValorManual, setUsarValorManual] = useState(false);
	const [valorManual, setValorManual] = useState("");
	const [dataConferencia, setDataConferencia] = useState(() => hojeISO());
	const [editingEnvioId, setEditingEnvioId] = useState<string | null>(null);
	const [editingData, setEditingData] = useState("");
	const [editingConferenciaId, setEditingConferenciaId] = useState<string | null>(null);
	const [editingConferenciaData, setEditingConferenciaData] = useState("");
	const [editingSaving, setEditingSaving] = useState(false);

	async function salvarDataEnvio(envioId: string) {
		if (!editingData) return;
		setEditingSaving(true);
		try {
			await editarDataEnvio(envioId, editingData);
			setEditingEnvioId(null);
			router.refresh();
		} catch {
			showToast("Erro ao salvar data do envio", "error");
		} finally {
			setEditingSaving(false);
		}
	}

	async function salvarDataConferencia(acertoId: string) {
		if (!editingConferenciaData) return;
		setEditingSaving(true);
		try {
			await editarDataConferencia(acertoId, editingConferenciaData);
			setEditingConferenciaId(null);
			router.refresh();
		} catch {
			showToast("Erro ao salvar data da conferência", "error");
		} finally {
			setEditingSaving(false);
		}
	}

	const mergedItems = useMemo(() => computeMergedItems(envios), [envios]);

	const envioDateMap = useMemo(
		() => Object.fromEntries(envios.map(e => [e.envio_id, e.data_envio])),
		[envios]
	);

	// State: modelo_id → "qtd ainda com revendedor"
	const [state, setState] = useState<Record<string, string>>(() =>
		Object.fromEntries(
			computeMergedItems(envios).map(m => [
				m.modelo_id,
				String(m.total_restante),
			])
		)
	);

	// State: modelo_id → "qtd devolvida ao estoque"
	const [devolvidaState, setDevolvidaState] = useState<Record<string, string>>(
		() =>
			Object.fromEntries(
				computeMergedItems(envios).map(m => [m.modelo_id, "0"])
			)
	);

	// State: modelo_id → preço editável (fallback quando não havia preço no envio)
	const [precoState, setPrecoState] = useState<Record<string, string>>(() =>
		Object.fromEntries(
			computeMergedItems(envios).map(m => {
				const preco =
					revendedor.modelo_acerto === "VALOR_MINIMO"
						? (m.valor_minimo_unit ?? 0)
						: (m.preco_unitario ?? 0);
				return [m.modelo_id, preco > 0 ? String(preco) : ""];
			})
		)
	);

	// State: modelo_id → salvar preço no cadastro ao confirmar
	const [salvarPrecoState, setSalvarPrecoState] = useState<Record<string, boolean>>(() =>
		Object.fromEntries(
			computeMergedItems(envios).map(m => {
				const precoOriginal =
					revendedor.modelo_acerto === "VALOR_MINIMO"
						? (m.valor_minimo_unit ?? 0)
						: (m.preco_unitario ?? 0);
				return [m.modelo_id, precoOriginal === 0];
			})
		)
	);

	function setPreco(modeloId: string, value: string) {
		setPrecoState(prev => ({ ...prev, [modeloId]: value }));
	}

	const allFilled = useMemo(
		() =>
			mergedItems
				.filter(m => m.total_restante > 0)
				.every(m => state[m.modelo_id] !== ""),
		[mergedItems, state]
	);

	const resumoGlobal = useMemo(() => {
		let totalVendida = 0;
		let totalContada = 0;
		let totalDevolvida = 0;
		let totalReceberValorMinimo = 0;
		let totalSugeridoComissao = 0;
		const linhas: LinhaVendida[] = [];

		for (const m of mergedItems) {
			const contada = clamp(
				Math.floor(parseNum(state[m.modelo_id] ?? "0")),
				0,
				m.total_restante
			);
			const devolvida = clamp(
				Math.floor(parseNum(devolvidaState[m.modelo_id] ?? "0")),
				0,
				m.total_restante - contada
			);
			const vendida = m.total_restante - contada - devolvida;
			totalVendida += vendida;
			totalContada += contada;
			totalDevolvida += devolvida;

			const precoUnit = parseNum(precoState[m.modelo_id] ?? "0");
			let valorItem = 0;
			if (revendedor.modelo_acerto === "VALOR_MINIMO") {
				valorItem = vendida * precoUnit;
				totalReceberValorMinimo += valorItem;
			} else {
				valorItem = vendida * precoUnit;
				totalSugeridoComissao += valorItem;
			}

			if (vendida > 0) {
				const nome = m.modelo_codigo
					? `${m.modelo_codigo} - ${m.modelo_nome}`
					: m.modelo_nome;
				linhas.push({ nome, qtd: vendida, valor: valorItem, semPreco: precoUnit === 0 });
			}
		}

		const comissaoTotal =
			revendedor.modelo_acerto === "COMISSAO"
				? (revendedor.comissao_fixa ?? 0) +
				  totalSugeridoComissao * (revendedor.comissao_pct ?? 0)
				: 0;
		const liquidoTotal = totalSugeridoComissao - comissaoTotal;

		return {
			totalVendida,
			totalContada,
			totalDevolvida,
			hasRemanentes: totalContada > 0,
			totalReceberValorMinimo,
			totalSugeridoComissao,
			comissaoTotal,
			liquidoTotal,
			linhas,
		};
	}, [mergedItems, revendedor, state, devolvidaState, precoState]);

	function setQtd(modeloId: string, value: string) {
		setState(prev => ({ ...prev, [modeloId]: value }));
	}

	function setDevolvida(modeloId: string, value: string) {
		setDevolvidaState(prev => ({ ...prev, [modeloId]: value }));
	}

	function buildEnviosInput(
		globalManual: number | undefined,
		perItem: Record<string, { qtdContada: number; qtdDevolvida: number }>,
		precoMap: Record<string, number>
	) {
		// Compute per-envio total using precoMap (user-edited prices take precedence over DB)
		const valorByEnvio: Record<string, number> = {};
		for (const envio of envios) {
			let total = 0;
			for (const item of envio.itens) {
				const dist = perItem[item.envio_item_id] ?? {
					qtdContada: qtdRestante(item),
					qtdDevolvida: 0,
				};
				const vendidaItem = qtdRestante(item) - dist.qtdContada - dist.qtdDevolvida;
				const preco = precoMap[item.modelo_id] ?? (item.preco_unitario ?? 0);
				total += vendidaItem * preco;
			}
			valorByEnvio[envio.envio_id] = total;
		}
		const totalComissao = Object.values(valorByEnvio).reduce((a, b) => a + b, 0);

		return envios.map((envio, idx) => {
			const itens = envio.itens.map(item => {
				const dist = perItem[item.envio_item_id] ?? {
					qtdContada: qtdRestante(item),
					qtdDevolvida: 0,
				};
				const vendidaItem = qtdRestante(item) - dist.qtdContada - dist.qtdDevolvida;
				const preco = precoMap[item.modelo_id] ?? (item.preco_unitario ?? 0);
				const valorVenda = vendidaItem * preco;
				return {
					envioItemId: item.envio_item_id,
					qtdContada: dist.qtdContada,
					qtdDevolvida: dist.qtdDevolvida,
					precoCliente: null,
					valorVenda: valorVenda > 0 ? valorVenda : undefined,
				};
			});

			/**
			 * Só rateia quando o usuário REALMENTE informou um valor manual.
			 *
			 * Antes a base era `globalManual ?? totalComissao`, então o valor
			 * calculado era reenviado como se fosse manual em toda conferência
			 * — e o servidor, vendo um número, gravava `modo_valor: "MANUAL"`
			 * sempre. O modo escolhido nunca sobrevivia.
			 */
			let valorManualEnvio: number | undefined;
			if (globalManual !== undefined) {
				valorManualEnvio =
					totalComissao > 0
						? Number(
								(globalManual * ((valorByEnvio[envio.envio_id] ?? 0) / totalComissao)).toFixed(2),
							)
						: idx === 0
							? globalManual
							: undefined;
			}

			return { envioId: envio.envio_id, itens, valorManual: valorManualEnvio };
		});
	}

	async function onConfirmar() {
		if (!allFilled) {
			showToast("Preencha todas as quantidades", "error");
			return;
		}
		if (resumoGlobal.totalVendida === 0 && resumoGlobal.totalDevolvida === 0) {
			showToast("Informe ao menos uma venda ou devolucao", "error");
			return;
		}

		const globalManual =
			revendedor.modelo_acerto === "COMISSAO" && usarValorManual
				? Math.max(0, parseNum(valorManual))
				: undefined;

		const perItem = distribuirQuantidades(mergedItems, state, devolvidaState);
		const precoMap = Object.fromEntries(
			mergedItems.map(m => [m.modelo_id, parseNum(precoState[m.modelo_id] ?? "0")])
		);
		const enviosInput = buildEnviosInput(globalManual, perItem, precoMap);

		const itensSalvar = mergedItems
			.filter(m => salvarPrecoState[m.modelo_id] && parseNum(precoState[m.modelo_id] ?? "0") > 0)
			.map(m => ({
				modelo_id: m.modelo_id,
				revendedor_id: revendedor.revendedor_id,
				preco: parseNum(precoState[m.modelo_id] ?? "0"),
				tipo: revendedor.modelo_acerto,
			}));

		setSaving(true);
		try {
			await confirmarConferenciaRevendedor(
				revendedor.revendedor_id,
				enviosInput,
				dataConferencia || undefined
			);
			if (itensSalvar.length > 0) {
				await salvarPrecoNoCadastro(itensSalvar);
			}
			const valorFinal =
				revendedor.modelo_acerto === "VALOR_MINIMO"
					? resumoGlobal.totalReceberValorMinimo
					: (globalManual ?? resumoGlobal.totalSugeridoComissao);
			const isPureReturn =
				resumoGlobal.totalVendida === 0 && resumoGlobal.totalDevolvida > 0;
			let toastMsg: string;
			if (isPureReturn) {
				toastMsg = `${resumoGlobal.totalDevolvida} un. devolvidas ao estoque`;
			} else if (resumoGlobal.hasRemanentes) {
				toastMsg = `Conferencia parcial salva — ${resumoGlobal.totalVendida} un. vendidas`;
			} else {
				toastMsg = `Conferencia concluida — ${fmtBRL(valorFinal)} a receber de ${revendedor.nome}`;
			}
			showToast(toastMsg, "success");
			router.push("/conferencias");
			router.refresh();
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao confirmar conferencia",
				"error"
			);
		} finally {
			setSaving(false);
		}
	}

	const itensPendentes = mergedItems.filter(m => m.total_restante > 0);

	return (
		<div className="flex flex-col gap-4">
			{/* Cabeçalho que acompanha a rolagem */}
			<header className="sticky top-0 z-10 bg-canvas pb-2">
				<div className="flex items-center justify-between gap-3 rounded-card border border-hairline bg-paper px-4 py-3 shadow-card">
					<div className="min-w-0">
						<p className="truncate text-sm font-semibold text-ink">
							{revendedor.nome}
						</p>
						<p className="text-xs text-mid-gray">
							{envios.length === 1 ? "1 envio" : `${envios.length} envios`} em
							aberto
							{" · "}
							{itensPendentes.length} produto(s)
						</p>
					</div>
					<Badge
						variant={
							revendedor.modelo_acerto === "VALOR_MINIMO" ? "success" : "info"
						}
					>
						{revendedor.modelo_acerto === "VALOR_MINIMO"
							? "Valor por produto"
							: "Comissao"}
					</Badge>
				</div>
			</header>

			{/* Estoque atual com o revendedor */}
			<Card
				title="Em consignação agora"
				description={`${itensPendentes.reduce((s, m) => s + m.total_restante, 0)} un. · ${itensPendentes.length} produto(s)`}
			>
				<ul className="-mx-4 divide-y divide-hairline sm:-mx-5">
					{itensPendentes.map(m => {
						const fontes = m.envio_items.filter(i => qtdRestante(i) > 0);
						return (
							<li key={m.modelo_id} className="px-4 py-3 sm:px-5">
								<div className="flex items-center justify-between gap-2">
									<span className="min-w-0 truncate text-sm font-medium text-ink">
										{m.modelo_codigo && (
											<span className="mr-1 font-normal text-ink/60">{m.modelo_codigo} —</span>
										)}
										{m.modelo_nome}
									</span>
									<span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
										{m.total_restante} un.
									</span>
								</div>
								{fontes.length > 1 && (
									<div className="mt-1.5 flex flex-wrap gap-1">
										{fontes.map(i => (
											<Badge key={i.envio_item_id} variant="info">
												env. {fmtData(envioDateMap[i.envio_id])} — {qtdRestante(i)} un.
											</Badge>
										))}
									</div>
								)}
							</li>
						);
					})}
				</ul>
			</Card>

			{/* Um card por produto agrupado */}
			{itensPendentes.map(m => {
				const qtd = state[m.modelo_id] ?? "";
				const devolvidaStr = devolvidaState[m.modelo_id] ?? "0";
				const contada =
					qtd === ""
						? 0
						: clamp(Math.floor(parseNum(qtd)), 0, m.total_restante);
				const devolvida = clamp(
					Math.floor(parseNum(devolvidaStr)),
					0,
					m.total_restante - contada
				);
				const vendida = m.total_restante - contada - devolvida;
				const maxDevolvida = m.total_restante - contada;

				return (
					<Card key={m.modelo_id} className="flex flex-col gap-4">
						<div>
							<p className="text-sm font-semibold text-ink">
								{m.modelo_codigo ? `${m.modelo_codigo} - ` : ""}
								{m.modelo_nome}
							</p>
							<p className="mt-0.5 text-xs text-mid-gray">
								{m.total_restante} un. para conferir
								{m.envio_items.length > 1 && ` · ${m.envio_items.length} envios`}
							</p>
						</div>

						{parseNum(precoState[m.modelo_id] ?? "0") === 0 && (
							<p className="flex items-start gap-2 rounded-nested bg-canvas px-3 py-2 text-xs text-ink/75">
								<TriangleAlert aria-hidden className="mt-px size-4 shrink-0 text-warning" />
								Preço não registrado no envio — informe abaixo para calcular o valor
							</p>
						)}

						<CampoQuantidade
							id={`qtd-${m.modelo_id}`}
							label="Ainda com revendedor"
							valor={qtd}
							max={m.total_restante}
							aoDigitar={v => setQtd(m.modelo_id, v)}
							aoSair={texto => {
								if (texto === "") return;
								setQtd(
									m.modelo_id,
									String(clamp(Math.floor(parseNum(texto)), 0, m.total_restante))
								);
							}}
							aoAjustar={novo =>
								setQtd(m.modelo_id, String(clamp(novo, 0, m.total_restante)))
							}
						/>

						<CampoQuantidade
							id={`dev-${m.modelo_id}`}
							label="Devolver ao estoque"
							valor={devolvidaStr}
							max={maxDevolvida}
							aoDigitar={v => setDevolvida(m.modelo_id, v)}
							aoSair={texto => {
								const v = texto === "" ? 0 : Math.floor(parseNum(texto));
								setDevolvida(m.modelo_id, String(clamp(v, 0, maxDevolvida)));
							}}
							aoAjustar={novo =>
								setDevolvida(m.modelo_id, String(clamp(novo, 0, maxDevolvida)))
							}
						/>

						<div className="flex items-center justify-between gap-3 rounded-nested bg-canvas px-3 py-2.5">
							<span className="text-sm text-ink/70">Vendido</span>
							<output className="text-lg font-semibold text-ink tabular-nums">
								{vendida} un.
							</output>
						</div>

						<Input
							id={`preco-${m.modelo_id}`}
							label={revendedor.modelo_acerto === "VALOR_MINIMO" ? "Valor mínimo / un." : "Preço / un."}
							type="number"
							step="0.01"
							min={0}
							placeholder="0,00"
							value={precoState[m.modelo_id] ?? ""}
							onChange={e => setPreco(m.modelo_id, e.target.value)}
							onBlur={e => {
								if (e.target.value !== "" && parseNum(e.target.value) < 0)
									setPreco(m.modelo_id, "0");
							}}
						/>

						{parseNum(precoState[m.modelo_id] ?? "0") > 0 && (
							<label className="-my-2 flex min-h-11 cursor-pointer items-center gap-2.5 select-none">
								<input
									type="checkbox"
									checked={salvarPrecoState[m.modelo_id] ?? false}
									onChange={e =>
										setSalvarPrecoState(prev => ({
											...prev,
											[m.modelo_id]: e.target.checked,
										}))
									}
									className="size-4 rounded-sm border-hairline accent-primary"
								/>
								<span className="text-sm text-ink/70">Salvar preço no cadastro</span>
							</label>
						)}
					</Card>
				);
			})}

			{/* Resumo em tempo real */}
			{resumoGlobal.linhas.length > 0 && (
				<Card title="Vendidos">
					<DataTable
						titulo="Produtos vendidos nesta conferência"
						colunas={COLUNAS_VENDIDAS}
						linhas={resumoGlobal.linhas}
						chave={l => l.nome}
					/>
					<dl className="mt-4 flex flex-col gap-2 border-t border-hairline pt-4 text-sm">
						{revendedor.modelo_acerto === "COMISSAO" ? (
							<>
								<div className="flex items-baseline justify-between gap-3">
									<dt className="text-ink/70">
										Total de vendas
										<span className="ml-1.5 text-xs text-mid-gray">
											{resumoGlobal.totalVendida} un.
										</span>
									</dt>
									<dd className="font-medium text-ink tabular-nums">
										{fmtBRL(resumoGlobal.totalSugeridoComissao)}
									</dd>
								</div>
								<div className="flex items-baseline justify-between gap-3">
									<dt className="text-ink/70">Comissão</dt>
									<dd className="text-ink tabular-nums">
										− {fmtBRL(resumoGlobal.comissaoTotal)}
									</dd>
								</div>
								<div className="flex items-baseline justify-between gap-3 border-t border-hairline pt-2 text-base font-semibold">
									<dt className="text-ink">Líquido a receber</dt>
									<dd className="text-ink tabular-nums">
										{fmtBRL(resumoGlobal.liquidoTotal)}
									</dd>
								</div>
							</>
						) : (
							<div className="flex items-baseline justify-between gap-3 text-base font-semibold">
								<dt className="text-ink">
									Total a receber
									<span className="ml-1.5 text-xs font-normal text-mid-gray">
										{resumoGlobal.totalVendida} un.
									</span>
								</dt>
								<dd className="text-ink tabular-nums">
									{fmtBRL(resumoGlobal.totalReceberValorMinimo)}
								</dd>
							</div>
						)}
					</dl>
				</Card>
			)}

			{/* Confirmação — VALOR_MINIMO */}
			{allFilled && revendedor.modelo_acerto === "VALOR_MINIMO" && (
				<Card className="flex flex-col gap-3">
					<p className="text-sm text-ink/70">
						A receber nesta conferencia:{" "}
						<strong className="text-base text-ink tabular-nums">
							{fmtBRL(resumoGlobal.totalReceberValorMinimo)}
						</strong>
					</p>
					<p className="text-xs text-mid-gray">
						{resumoGlobal.totalVendida} un. vendidas.
						{resumoGlobal.totalDevolvida > 0 &&
							` · ${resumoGlobal.totalDevolvida} un. devolvidas.`}
						{resumoGlobal.hasRemanentes &&
							` · ${resumoGlobal.totalContada} un. ainda com o revendedor.`}
					</p>
					<Input
						label="Data da conferência"
						type="date"
						value={dataConferencia}
						onChange={e => setDataConferencia(e.target.value)}
					/>
					<Button size="lg" onClick={onConfirmar} loading={saving}>
						{resumoGlobal.hasRemanentes
							? "Registrar conferencia parcial"
							: "Finalizar conferencia"}
					</Button>
				</Card>
			)}

			{/* Confirmação — COMISSAO */}
			{allFilled && revendedor.modelo_acerto === "COMISSAO" && (
				<Card className="flex flex-col gap-3">
					<p className="text-sm text-ink/70">
						Valor sugerido nesta conferencia:{" "}
						<strong className="text-base text-ink tabular-nums">
							{fmtBRL(resumoGlobal.totalSugeridoComissao)}
						</strong>
					</p>
					{resumoGlobal.hasRemanentes && (
						<p className="text-xs text-mid-gray">
							{resumoGlobal.totalContada} un. ainda com o revendedor.
						</p>
					)}
					<Input
						label="Data da conferência"
						type="date"
						value={dataConferencia}
						onChange={e => setDataConferencia(e.target.value)}
					/>
					<Button variant="outline" onClick={() => setUsarValorManual(v => !v)}>
						{usarValorManual
							? "Usar valor calculado"
							: "Informar valor manualmente"}
					</Button>
					{usarValorManual && (
						<Input
							label="Valor manual total"
							type="number"
							step="0.01"
							min={0}
							placeholder="0,00"
							value={valorManual}
							onChange={e => setValorManual(e.target.value)}
							onBlur={e => {
								if (e.target.value !== "" && parseNum(e.target.value) < 0)
									setValorManual("0");
							}}
						/>
					)}
					<Button size="lg" onClick={onConfirmar} loading={saving}>
						{resumoGlobal.hasRemanentes
							? "Registrar conferencia parcial"
							: "Confirmar conferencia"}
					</Button>
				</Card>
			)}

			{/* Histórico de envios */}
			{historicoEnvios.length > 0 && (
				<section className="flex flex-col gap-3 pt-2">
					<h2 className="text-xs font-semibold tracking-wide text-mid-gray uppercase">
						Histórico de envios
					</h2>
					{historicoEnvios.map(e => {
						const totalEnviado = e.itens.reduce((s, i) => s + i.qtd_enviada, 0);
						const totalVendido = e.itens.reduce((s, i) => s + i.qtd_vendida, 0);
						const totalDevolvido = e.itens.reduce((s, i) => s + i.qtd_devolvida, 0);
						const totalRestante = totalEnviado - totalVendido - totalDevolvido;
						const statusMap = {
							ABERTO: { variant: "warning" as const, label: "Em aberto" },
							CONFERIDO: { variant: "info" as const, label: "Acerto pendente" },
							ENCERRADO: { variant: "success" as const, label: "Encerrado" },
						};
						const { variant, label } = statusMap[e.status] ?? { variant: "info" as const, label: e.status };
						const isEditingEnvio = editingEnvioId === e.envio_id;
						const isEditingConf = editingConferenciaId === e.acerto_id;
						return (
							<Card key={e.envio_id} className="flex flex-col gap-3">
								{/* Cabeçalho do envio */}
								<div className="flex flex-wrap items-center justify-between gap-2">
									{isEditingEnvio ? (
										<div className="flex min-w-0 flex-wrap items-center gap-2">
											<Input
												type="date"
												aria-label="Data do envio"
												value={editingData}
												onChange={ev => setEditingData(ev.target.value)}
												className="w-40"
											/>
											<Button
												size="sm"
												onClick={() => salvarDataEnvio(e.envio_id)}
												loading={editingSaving}
											>
												Salvar
											</Button>
											<Button size="sm" variant="ghost" onClick={() => setEditingEnvioId(null)}>
												Cancelar
											</Button>
										</div>
									) : (
										<div className="flex min-w-0 items-center gap-1.5">
											<p className="truncate text-sm font-semibold text-ink">
												Envio de {fmtData(e.data_envio)}
											</p>
											<Button
												size="sm"
												variant="ghost"
												aria-label={`Editar data do envio de ${fmtData(e.data_envio)}`}
												onClick={() => {
													setEditingEnvioId(e.envio_id);
													setEditingData(e.data_envio);
												}}
											>
												<Pencil aria-hidden />
											</Button>
										</div>
									)}
									<Badge variant={variant}>{label}</Badge>
								</div>

								{/* Itens */}
								<ul className="-mx-4 divide-y divide-hairline border-y border-hairline sm:-mx-5">
									{e.itens.map(i => {
										const restante = i.qtd_enviada - i.qtd_vendida - i.qtd_devolvida;
										return (
											<li
												key={`${e.envio_id}-${i.modelo_nome}`}
												className="flex items-start justify-between gap-3 px-4 py-2 text-xs sm:px-5"
											>
												<span className="min-w-0 truncate text-ink/75">
													{i.modelo_codigo ? `${i.modelo_codigo} — ` : ""}{i.modelo_nome}
												</span>
												<span className="shrink-0 text-right text-mid-gray tabular-nums">
													{i.qtd_enviada} env.
													{i.qtd_vendida > 0 && <> · <span className="text-ink">{i.qtd_vendida} vend.</span></>}
													{i.qtd_devolvida > 0 && <> · {i.qtd_devolvida} dev.</>}
													{restante > 0 && <> · <span className="font-semibold text-ink">{restante} restam</span></>}
												</span>
											</li>
										);
									})}
								</ul>

								{/* Totais do envio */}
								<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mid-gray">
									<span>
										{totalVendido > 0 && `${totalVendido} vendidos`}
										{totalDevolvido > 0 && ` · ${totalDevolvido} devolvidos`}
										{totalVendido === 0 && totalDevolvido === 0 && `${totalEnviado} enviados`}
									</span>
									{totalRestante > 0 ? (
										<span className="font-semibold text-ink tabular-nums">
											{totalRestante} com revendedor
										</span>
									) : (
										<Badge variant="success">Todos conferidos</Badge>
									)}
								</div>

								{/* Data da conferência */}
								{e.acerto_id && (
									<div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs">
										<span className="text-mid-gray">Data da conferência</span>
										{isEditingConf ? (
											<div className="flex flex-wrap items-center gap-2">
												<Input
													type="date"
													aria-label="Data da conferência"
													value={editingConferenciaData}
													onChange={ev => setEditingConferenciaData(ev.target.value)}
													className="w-40"
												/>
												<Button
													size="sm"
													onClick={() => salvarDataConferencia(e.acerto_id!)}
													loading={editingSaving}
												>
													Salvar
												</Button>
												<Button
													size="sm"
													variant="ghost"
													onClick={() => setEditingConferenciaId(null)}
												>
													Cancelar
												</Button>
											</div>
										) : (
											<div className="flex items-center gap-1.5">
												<span className="font-medium text-ink">
													{e.data_conferencia ? fmtData(e.data_conferencia) : <span className="text-mid-gray italic">não registrada</span>}
												</span>
												<Button
													size="sm"
													variant="ghost"
													aria-label="Editar data da conferência"
													onClick={() => {
														setEditingConferenciaId(e.acerto_id);
														setEditingConferenciaData(e.data_conferencia ?? hojeISO());
													}}
												>
													<Pencil aria-hidden />
												</Button>
											</div>
										)}
									</div>
								)}

								{/* Valor do acerto */}
								{e.acerto_valor !== null && (
									<div className="flex items-center justify-between gap-2 border-t border-hairline pt-3 text-xs">
										<span className="text-mid-gray">
											{e.acerto_status === "RECEBIDO" ? "Valor recebido" : "Valor a receber"}
										</span>
										<span className="font-semibold text-ink tabular-nums">
											{fmtBRL(e.acerto_valor)}
										</span>
									</div>
								)}
							</Card>
						);
					})}
				</section>
			)}
		</div>
	);
}
