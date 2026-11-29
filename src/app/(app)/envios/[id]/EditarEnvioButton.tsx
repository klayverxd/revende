"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, TriangleAlert } from "lucide-react";
import {
	Combobox, Button, Input, Modal, useToast } from "@/components/ui";
import { editarEnvio, trocarRevendedor } from "../actions";

interface Props {
	envioId: string;
	dataAtual: string;
	observacaoAtual: string;
	revendedorAtualId: string;
	revendedores: { revendedor_id: string; nome: string }[];
}

export default function EditarEnvioButton({
	envioId,
	dataAtual,
	observacaoAtual,
	revendedorAtualId,
	revendedores,
}: Readonly<Props>) {
	const [open, setOpen] = useState(false);
	const [dataEnvio, setDataEnvio] = useState(dataAtual);
	const [observacao, setObservacao] = useState(observacaoAtual);
	const [revendedorId, setRevendedorId] = useState(revendedorAtualId);
	const [salvando, setSalvando] = useState(false);
	const { showToast } = useToast();
	const router = useRouter();

	const options = revendedores.map(r => ({
		value: r.revendedor_id,
		label: r.nome,
	}));

	function handleOpen() {
		setDataEnvio(dataAtual);
		setObservacao(observacaoAtual);
		setRevendedorId(revendedorAtualId);
		setOpen(true);
	}

	async function handleConfirmar() {
		setSalvando(true);
		try {
			const promises: Promise<void>[] = [
				editarEnvio(envioId, { dataEnvio, observacao }),
			];
			if (revendedorId !== revendedorAtualId) {
				promises.push(trocarRevendedor(envioId, revendedorId));
			}
			await Promise.all(promises);
			showToast("Envio atualizado com sucesso", "success");
			setOpen(false);
			router.refresh();
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Erro ao salvar", "error");
		} finally {
			setSalvando(false);
		}
	}

	return (
		<>
			<Button variant="outline" onClick={handleOpen}>
				<Pencil aria-hidden />
				Editar envio
			</Button>

			<Modal
				open={open}
				onClose={() => setOpen(false)}
				title="Editar envio"
				footer={
					<>
						<Button
							variant="outline"
							onClick={() => setOpen(false)}
							disabled={salvando}
						>
							Cancelar
						</Button>
						<Button onClick={handleConfirmar} loading={salvando}>
							Salvar
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<Combobox
						label="Revendedor"
						searchPlaceholder="Buscar loja"
						options={options}
						value={revendedorId}
						onChange={setRevendedorId}
					/>
					{revendedorId !== revendedorAtualId && (
						<p className="flex items-start gap-2 rounded-nested bg-canvas px-3 py-2 text-xs text-ink/75">
							<TriangleAlert aria-hidden className="mt-px size-4 shrink-0 text-warning" />
							Os preços dos itens serão re-calculados com base nas tabelas do
							novo revendedor.
						</p>
					)}
					<Input
						label="Data do envio"
						type="date"
						value={dataEnvio}
						onChange={e => setDataEnvio(e.target.value)}
					/>
					<div className="flex flex-col gap-1.5">
						<label htmlFor="observacao" className="text-sm font-medium text-ink">
							Observação
						</label>
						<textarea
							id="observacao"
							rows={3}
							className="w-full rounded-control border border-transparent bg-canvas px-3 py-2 text-base text-ink outline-none transition-[background-color,border-color,box-shadow] duration-150 placeholder:text-ink/60 focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring sm:text-sm"
							placeholder="Opcional"
							value={observacao}
							onChange={e => setObservacao(e.target.value)}
						/>
					</div>
				</div>
			</Modal>
		</>
	);
}
