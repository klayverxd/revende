"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import {
	BotaoCancelar,
	Button,
	Combobox,
	Input,
	Modal,
	useToast,
} from "@/components/ui";
import { fmtQtd, parseNum } from "@/lib/format";
import { ROTULO_MOVIMENTO, exigeMotivo, type TipoMovimento } from "@/modules/consignado";
import { lancarLote, lancarMovimento } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Lançar um movimento na loja.
 *
 * Um modal só para os cinco tipos, porque eles diferem em duas coisas apenas:
 * quantos produtos aceitam de uma vez e se exigem motivo. Cinco modais quase
 * iguais seriam cinco lugares para a regra divergir.
 */

export interface ProdutoParaMover {
	readonly modeloId: string;
	readonly nome: string;
	readonly codigo: string | null;
	/** Quanto há em casa (ENVIO/REPOSIÇÃO) ou na loja (RETIRADA/PERDA). */
	readonly disponivel: number;
}

interface Props {
	readonly open: boolean;
	readonly onClose: () => void;
	readonly revendedorId: string;
	readonly tipo: TipoMovimento;
	readonly produtos: readonly ProdutoParaMover[];
	readonly hoje: string;
}

interface Linha {
	readonly id: string;
	readonly modeloId: string;
	readonly quantidade: string;
}

/** Tipos que aceitam vários produtos de uma vez — é como a visita acontece. */
const EM_LOTE = new Set<TipoMovimento>(["ENVIO", "REPOSICAO", "RETIRADA"]);

const DESCRICAO: Partial<Record<TipoMovimento, string>> = {
	ENVIO: "Produtos que ainda não estavam nesta loja. Saem do seu estoque.",
	REPOSICAO: "Mais peças de produtos que já estão lá. Saem do seu estoque.",
	RETIRADA: "Peças que voltam para o seu estoque.",
	PERDA: "Peça quebrada ou sumida. Você absorve: não é cobrada da loja.",
	AJUSTE: "Correção de lançamento. Positivo acrescenta, negativo tira.",
};

export default function ModalMovimento({
	open,
	onClose,
	revendedorId,
	tipo,
	produtos,
	hoje,
}: Props) {
	const { showToast } = useToast();
	const emLote = EM_LOTE.has(tipo);

	const [linhas, setLinhas] = useState<Linha[]>([
		{ id: "inicial", modeloId: "", quantidade: "1" },
	]);
	const [data, setData] = useState(hoje);
	const [motivo, setMotivo] = useState("");
	const [observacao, setObservacao] = useState("");
	const [salvando, setSalvando] = useState(false);

	const opcoes = produtos.map(p => ({
		value: p.modeloId,
		label: p.nome,
		sublabel: p.codigo
			? `${p.codigo} · ${fmtQtd(p.disponivel)} disponíveis`
			: `${fmtQtd(p.disponivel)} disponíveis`,
	}));

	function fechar() {
		setLinhas([{ id: "inicial", modeloId: "", quantidade: "1" }]);
		setMotivo("");
		setObservacao("");
		onClose();
	}

	async function salvar() {
		const itens = linhas
			.filter(l => l.modeloId && parseNum(l.quantidade) !== 0)
			.map(l => ({ modeloId: l.modeloId, quantidade: Math.abs(parseNum(l.quantidade)) }));

		if (itens.length === 0) {
			showToast("Escolha ao menos um produto e a quantidade", "error");
			return;
		}
		if (exigeMotivo(tipo) && !motivo.trim()) {
			showToast(`${ROTULO_MOVIMENTO[tipo]} precisa de motivo`, "error");
			return;
		}

		setSalvando(true);
		try {
			if (emLote) {
				await lancarLote({
					revendedorId,
					tipo: tipo as "ENVIO" | "REPOSICAO" | "RETIRADA",
					data,
					itens,
					observacao: observacao.trim() || undefined,
				});
			} else {
				// Perda e ajuste são de um produto por vez: cada um tem o seu
				// motivo, e um motivo coletivo não explicaria nenhum deles.
				for (const item of itens) {
					await lancarMovimento({
						revendedorId,
						modeloId: item.modeloId,
						tipo,
						quantidade:
							tipo === "AJUSTE" ? parseNum(linhas[0].quantidade) : item.quantidade,
						data,
						motivo: motivo.trim(),
						observacao: observacao.trim() || undefined,
					});
				}
			}
			showToast(`${ROTULO_MOVIMENTO[tipo]} registrado`, "success");
			fechar();
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Não foi possível lançar o movimento"),
				"error",
			);
		} finally {
			setSalvando(false);
		}
	}

	return (
		<Modal
			open={open}
			onClose={fechar}
			title={ROTULO_MOVIMENTO[tipo]}
			footer={
				<>
					<BotaoCancelar onClick={fechar} />
					<Button loading={salvando} onClick={salvar}>
						Registrar
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				{DESCRICAO[tipo] && <p className="text-sm text-mid-gray">{DESCRICAO[tipo]}</p>}

				<ul className="flex flex-col gap-2">
					{linhas.map((linha, idx) => (
						<li
							key={linha.id}
							className="grid grid-cols-[minmax(0,1fr)_6rem_2.25rem] items-end gap-2"
						>
							<Combobox
								aria-label={`Produto ${idx + 1}`}
								placeholder="Escolha o produto"
								searchPlaceholder="Buscar por nome ou código"
								emptyText="Nenhum produto encontrado"
								value={linha.modeloId}
								onChange={v =>
									setLinhas(prev =>
										prev.map(l => (l.id === linha.id ? { ...l, modeloId: v } : l)),
									)
								}
								options={opcoes}
							/>
							<Input
								aria-label={`Quantidade do produto ${idx + 1}`}
								type="number"
								value={linha.quantidade}
								onChange={e =>
									setLinhas(prev =>
										prev.map(l =>
											l.id === linha.id ? { ...l, quantidade: e.target.value } : l,
										),
									)
								}
							/>
							<button
								type="button"
								disabled={linhas.length === 1}
								onClick={() => setLinhas(prev => prev.filter(l => l.id !== linha.id))}
								aria-label={`Remover produto ${idx + 1}`}
								className="grid size-9 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none not-disabled:hover:bg-canvas not-disabled:hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30"
							>
								<X className="size-4" aria-hidden />
							</button>
						</li>
					))}
				</ul>

				{emLote && (
					<Button
						variant="outline"
						size="sm"
						className="self-start"
						onClick={() =>
							setLinhas(prev => [
								...prev,
								{ id: globalThis.crypto.randomUUID(), modeloId: "", quantidade: "1" },
							])
						}
					>
						<Plus aria-hidden />
						Adicionar produto
					</Button>
				)}

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<Input
						label="Data"
						type="date"
						value={data}
						onChange={e => setData(e.target.value)}
					/>
					{exigeMotivo(tipo) && (
						<Input
							label="Motivo"
							required
							hint="Fica no histórico. Sem ele a diferença vira um buraco."
							value={motivo}
							onChange={e => setMotivo(e.target.value)}
						/>
					)}
				</div>

				<Input
					label="Observação"
					value={observacao}
					onChange={e => setObservacao(e.target.value)}
				/>
			</div>
		</Modal>
	);
}
