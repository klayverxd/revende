"use client";

import { useState } from "react";
import { Button, Combobox, Input, Modal, Select } from "@/components/ui";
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
				<Combobox
					label="Marca"
					value={v.marca_id}
					onChange={x => setV({ ...v, marca_id: x })}
					options={dados.marcas
						.filter(m => m.ativo)
						.map(m => ({ value: m.marca_id, label: m.nome }))}
				/>
				<Combobox
					label="Cor / tom"
					className="sm:col-span-2"
					value={v.tom_id}
					onChange={x => setV({ ...v, tom_id: x })}
					options={opcoesTom(dados)}
					searchPlaceholder="Buscar cor"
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
