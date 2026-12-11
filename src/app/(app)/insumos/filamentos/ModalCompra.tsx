"use client";

import { useState } from "react";
import { Button, Combobox, Input, Modal, SegmentedControl, Select } from "@/components/ui";
import type { DadosFilamentos } from "@/lib/queries/filamentos";
import type { EntradaCompra } from "./actions";
import { opcoesTom } from "./EstoqueView";

/**
 * Registrar uma compra.
 *
 * Morava dentro de `compras/ComprasView`. Saiu de lá quando a tela "Comprar"
 * passou a precisar do mesmo formulário: a lista por cor termina num botão
 * que já abre esta janela com tipo e tom preenchidos, e duplicar o formulário
 * daria duas versões do mesmo cadastro para divergirem no dia em que um campo
 * mudar.
 */
export default function ModalCompra({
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
	const outlet = v.outlet === true;
	const semCor = !v.tom_id && !outlet;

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
					<Button onClick={() => aoSalvar(v)} disabled={ocupado || semCor || !v.marca_id}>
						Salvar
					</Button>
				</>
			}
		>
			<div className="grid gap-4 sm:grid-cols-2">
				{/*
				 * Outlet é a sobra da troca de cor na fábrica: a loja manda a cor
				 * que tiver, e ela só se descobre ao abrir o pacote. Por isso a
				 * compra entra sem cor, e a cor é dita no "Chegou".
				 */}
				{dados.temNatureza && (
					<div className="sm:col-span-2">
						<p className="mb-1.5 text-sm font-medium text-ink">Que compra é esta?</p>
						<SegmentedControl
							label="Que compra é esta?"
							value={outlet ? "OUTLET" : "COMUM"}
							onChange={x =>
								setV(
									x === "OUTLET"
										? { ...v, outlet: true, tom_id: null }
										: { ...v, outlet: false, tom_id: "" },
								)
							}
							options={[
								{ value: "COMUM", label: "Cor escolhida" },
								{ value: "OUTLET", label: "Outlet, cor a definir" },
							]}
						/>
						{outlet && (
							<p className="mt-2 text-xs text-mid-gray">
								A cor só se sabe quando o pacote chegar. No &ldquo;Chegou&rdquo; você diz
								qual veio, e ela entra como cor de outlet: fora da conta de compra e
								fora do site.
							</p>
						)}
					</div>
				)}
				<Select
					label="Tipo"
					value={v.tipo_id}
					onChange={e => setV({ ...v, tipo_id: e.target.value })}
					options={dados.tipos.map(t => ({ value: t.tipo_id, label: t.nome }))}
				/>
				<Combobox
					label="Marca"
					value={v.marca_id}
					onChange={x => setV({ ...v, marca_id: x })}
					options={dados.marcas
						.filter(m => m.ativo)
						.map(m => ({ value: m.marca_id, label: m.nome }))}
				/>
				{!outlet && (
					<Combobox
						label="Cor / tom"
						className="sm:col-span-2"
						value={v.tom_id ?? ""}
						onChange={x => setV({ ...v, tom_id: x })}
						options={opcoesTom(dados, { semOutlet: true })}
						searchPlaceholder="Buscar cor"
						hint={
							dados.temNatureza
								? "Cor de outlet não aparece aqui: ela não se compra de novo."
								: undefined
						}
					/>
				)}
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
