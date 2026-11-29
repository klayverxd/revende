"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	EmptyState,
	Input,
	Modal,
	Select,
	useToast,
} from "@/components/ui";
import { fmtData } from "@/lib/format";
import type { Compra, DadosFilamentos } from "@/lib/queries/filamentos";
import {
	ehPendente,
	ROTULO_SITUACAO_COMPRA,
	ROTULO_STATUS_COMPRA,
	situacaoCompra,
	STATUS_COMPRA,
	type SituacaoCompra,
} from "@/modules/filamento/estoque";
import {
	excluirCompra,
	mudarStatusCompra,
	receberCompra,
	salvarCompra,
	type EntradaCompra,
} from "../actions";

/**
 * As compras a caminho.
 *
 * Pendentes primeiro, recebidas no fim — é a ordem de quem abre a tela para
 * saber o que falta chegar. "Atrasado" não é um status: aparece sozinho
 * quando a previsão passa, e some quando a compra é recebida.
 */

const CORES: Record<SituacaoCompra, "success" | "danger" | "info"> = {
	RECEBIDO: "success",
	ATRASADO: "danger",
	A_CAMINHO: "info",
};

const HOJE = () => new Date().toISOString().slice(0, 10);

export default function ComprasView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();
	const [editando, setEditando] = useState<EntradaCompra | null>(null);
	const [recebendo, setRecebendo] = useState<Compra | null>(null);
	const hoje = HOJE();

	/** Pendentes primeiro; dentro de cada bloco, a previsão mais próxima. */
	const ordenadas = useMemo(() => {
		return [...dados.compras].sort((a, b) => {
			const pa = ehPendente(a.status) ? 0 : 1;
			const pb = ehPendente(b.status) ? 0 : 1;
			if (pa !== pb) return pa - pb;
			return (a.previsao ?? "9999").localeCompare(b.previsao ?? "9999");
		});
	}, [dados.compras]);

	const pendentes = ordenadas.filter(c => ehPendente(c.status));
	const rolosACaminho = pendentes.reduce((s, c) => s + c.rolos, 0);
	const gramasACaminho = pendentes.reduce((s, c) => s + c.rolos * c.gramas_por_rolo, 0);

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(e instanceof Error ? e.message : "Deu erro", "error");
			}
		});
	}

	return (
		<>
			<Card
				title="A caminho"
				description={
					pendentes.length === 0
						? "Nada comprado esperando chegar."
						: `${rolosACaminho} rolo(s) · ${gramasACaminho.toLocaleString("pt-BR")} g`
				}
				action={
					<Button
						onClick={() =>
							setEditando({
								tipo_id: dados.tipos[0]?.tipo_id ?? "",
								tom_id: dados.tons[0]?.tom_id ?? "",
								marca_id: dados.marcas[0]?.marca_id ?? "",
								rolos: 1,
								gramas_por_rolo: 1000,
								data_compra: HOJE(),
								status: "COMPRADO",
							})
						}
						disabled={dados.marcas.length === 0}
					>
						<Plus /> Nova compra
					</Button>
				}
			>
				{ordenadas.length === 0 ? (
					<EmptyState
						titulo="Nenhuma compra registrada"
						descricao="Registre o que você comprou e ainda não chegou — assim os indicadores já contam com o que vem."
					/>
				) : (
					<ul className="flex flex-col gap-3">
						{ordenadas.map(c => {
							const situacao = situacaoCompra(c.status, c.previsao, hoje);
							return (
								<li
									key={c.compra_id}
									className="rounded-nested border border-hairline bg-canvas p-3"
								>
									<div className="flex flex-wrap items-start justify-between gap-3">
										<div className="flex min-w-0 gap-3">
											<span
												aria-hidden
												className="mt-1 size-8 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
												style={{ backgroundColor: c.grupoCor }}
											/>
											<div className="min-w-0">
												<p className="font-medium text-ink">
													{c.rolos}× {c.tipo} {c.tom}
												</p>
												<p className="mt-0.5 text-sm text-mid-gray">
													{c.marca} · {c.gramas_por_rolo} g cada ·{" "}
													{(c.rolos * c.gramas_por_rolo).toLocaleString("pt-BR")} g no total
												</p>
												<p className="mt-1 text-xs text-mid-gray">
													{c.loja && <>{c.loja} · </>}
													{c.data_compra && <>comprada em {fmtData(c.data_compra)}</>}
													{c.previsao && <> · prevista para {fmtData(c.previsao)}</>}
													{!c.previsao && ehPendente(c.status) && (
														<> · sem previsão de chegada</>
													)}
												</p>
											</div>
										</div>

										<div className="flex shrink-0 flex-wrap items-center gap-2">
											<Badge variant={CORES[situacao]} dot>
												{ROTULO_SITUACAO_COMPRA[situacao]}
											</Badge>

											{ehPendente(c.status) && (
												<>
													<Select
														aria-label={`Status da compra de ${c.tom}`}
														value={c.status}
														disabled={ocupado}
														onChange={e =>
															rodar(
																() => mudarStatusCompra(c.compra_id, e.target.value),
																"Status atualizado",
															)
														}
														options={STATUS_COMPRA.filter(s => s !== "RECEBIDO").map(s => ({
															value: s,
															label: ROTULO_STATUS_COMPRA[s],
														}))}
														className="w-32"
													/>
													<Button
														size="sm"
														disabled={ocupado}
														onClick={() => setRecebendo(c)}
													>
														Chegou
													</Button>
												</>
											)}

											<Button
												variant="ghost"
												size="sm"
												disabled={ocupado}
												onClick={() => {
													if (!confirm("Excluir esta compra?")) return;
													rodar(() => excluirCompra(c.compra_id), "Compra excluída");
												}}
											>
												Excluir
											</Button>
										</div>
									</div>
								</li>
							);
						})}
					</ul>
				)}
			</Card>

			{editando && (
				<ModalCompra
					valor={editando}
					dados={dados}
					ocupado={ocupado}
					aoFechar={() => setEditando(null)}
					aoSalvar={v =>
						rodar(async () => {
							await salvarCompra(v);
							setEditando(null);
						}, "Compra registrada")
					}
				/>
			)}

			{recebendo && (
				<ModalReceber
					compra={recebendo}
					ocupado={ocupado}
					aoFechar={() => setRecebendo(null)}
					aoReceber={quantos =>
						rodar(async () => {
							await receberCompra(recebendo.compra_id, quantos);
							setRecebendo(null);
						}, `${quantos} rolo(s) entraram no estoque`)
					}
				/>
			)}
		</>
	);
}

function ModalCompra({
	valor,
	dados,
	ocupado,
	aoFechar,
	aoSalvar,
}: {
	valor: EntradaCompra;
	dados: DadosFilamentos;
	ocupado: boolean;
	aoFechar: () => void;
	aoSalvar: (v: EntradaCompra) => void;
}) {
	const [v, setV] = useState<EntradaCompra>(valor);
	const total = (v.rolos ?? 0) * (v.gramas_por_rolo ?? 0);

	return (
		<Modal
			open
			onClose={aoFechar}
			title="Nova compra"
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(v)} disabled={ocupado || !v.tom_id || !v.marca_id}>
						Salvar
					</Button>
				</>
			}
		>
			<div className="grid gap-4 sm:grid-cols-2">
				<Select
					label="Tipo"
					value={v.tipo_id}
					onChange={e => setV({ ...v, tipo_id: e.target.value })}
					options={dados.tipos.map(t => ({ value: t.tipo_id, label: t.nome }))}
				/>
				<Select
					label="Marca"
					value={v.marca_id}
					onChange={e => setV({ ...v, marca_id: e.target.value })}
					options={dados.marcas
						.filter(m => m.ativo)
						.map(m => ({ value: m.marca_id, label: m.nome }))}
				/>
				<Select
					label="Cor / tom"
					className="sm:col-span-2"
					value={v.tom_id}
					onChange={e => setV({ ...v, tom_id: e.target.value })}
					options={dados.tons.map(t => ({
						value: t.tom_id,
						label: `${dados.grupos.find(g => g.grupo_id === t.grupo_id)?.nome ?? "?"} · ${t.nome}`,
					}))}
				/>
				<Input
					label="Quantos rolos"
					type="number"
					value={v.rolos}
					onChange={e => setV({ ...v, rolos: Number(e.target.value) })}
				/>
				<Input
					label="Gramas por rolo"
					type="number"
					suffix="g"
					value={v.gramas_por_rolo}
					onChange={e => setV({ ...v, gramas_por_rolo: Number(e.target.value) })}
					hint={total > 0 ? `${total.toLocaleString("pt-BR")} g no total` : undefined}
				/>
				<Input
					label="Data da compra"
					type="date"
					value={v.data_compra ?? ""}
					onChange={e => setV({ ...v, data_compra: e.target.value || null })}
				/>
				<Input
					label="Previsão de chegada"
					type="date"
					value={v.previsao ?? ""}
					onChange={e => setV({ ...v, previsao: e.target.value || null })}
					hint="Sem ela, a compra nunca aparece como atrasada."
				/>
				<Input
					label="Loja"
					value={v.loja ?? ""}
					onChange={e => setV({ ...v, loja: e.target.value })}
				/>
				<Input
					label="Valor pago, com frete"
					type="number"
					step="0.01"
					value={v.valor_pago ?? ""}
					onChange={e =>
						setV({ ...v, valor_pago: e.target.value === "" ? null : Number(e.target.value) })
					}
					hint="Opcional. Alimenta o custo por kg da calculadora."
				/>
			</div>
		</Modal>
	);
}

function ModalReceber({
	compra,
	ocupado,
	aoFechar,
	aoReceber,
}: {
	compra: Compra;
	ocupado: boolean;
	aoFechar: () => void;
	aoReceber: (quantos: number) => void;
}) {
	const [quantos, setQuantos] = useState(compra.rolos);
	const diferente = quantos !== compra.rolos;

	return (
		<Modal
			open
			onClose={aoFechar}
			title="A compra chegou"
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button onClick={() => aoReceber(quantos)} disabled={ocupado || quantos < 1}>
						Lançar no estoque
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<p className="text-sm text-mid-gray">
					{compra.tipo} · {compra.tom} · {compra.marca}, {compra.gramas_por_rolo} g por
					rolo.
				</p>

				<Input
					label="Quantos rolos chegaram"
					type="number"
					value={quantos}
					onChange={e => setQuantos(Number(e.target.value))}
					autoFocus
				/>

				{/*
				 * Receber mais (ou menos) do que foi registrado acontece — a planilha
				 * já lançou 2 rolos de uma compra de 1. Aceitamos, mas dizendo.
				 */}
				{diferente && (
					<p className="flex items-start gap-2 rounded-nested bg-warning/10 p-3 text-sm text-ink">
						<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
						A compra foi registrada com {compra.rolos} rolo(s) e você está lançando{" "}
						{quantos}. Tudo bem — a compra será corrigida para {quantos}.
					</p>
				)}

				<p className="text-xs text-mid-gray">
					Cada rolo entra com o próprio Nº, na sequência, e com {compra.gramas_por_rolo} g.
				</p>
			</div>
		</Modal>
	);
}
