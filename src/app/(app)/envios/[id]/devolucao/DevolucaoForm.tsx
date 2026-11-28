"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { Button, Card, Input } from "@/components/ui";
import { clamp } from "@/lib/format";
import { registrarDevolucao } from "../../actions";

export interface DevolucaoItem {
	envio_item_id: string;
	modelo_nome: string;
	modelo_codigo: string | null;
	qtd_enviada: number;
	qtd_vendida: number;
	qtd_devolvida: number;
	qtd_com_revendedor: number;
}

interface Props {
	readonly envioId: string;
	readonly revendedorNome: string;
	readonly itens: DevolucaoItem[];
}

export default function DevolucaoForm({
	envioId,
	revendedorNome,
	itens,
}: Props) {
	const router = useRouter();
	const [isPending, startTransition] = useTransition();
	const [qtds, setQtds] = useState<Record<string, string>>(
		Object.fromEntries(
			itens.map(i => [i.envio_item_id, String(i.qtd_com_revendedor)])
		)
	);
	const [error, setError] = useState<string | null>(null);

	function devolvendo(item: DevolucaoItem) {
		return clamp(
			Math.floor(Number(qtds[item.envio_item_id] ?? "0")),
			0,
			item.qtd_com_revendedor
		);
	}

	const totalDevolvendo = itens.reduce((sum, item) => sum + devolvendo(item), 0);

	function handleSubmit() {
		setError(null);
		const payload = itens
			.map(item => ({
				envioItemId: item.envio_item_id,
				qtdDevolvida: devolvendo(item),
			}))
			.filter(i => i.qtdDevolvida > 0);

		if (!payload.length) {
			setError("Informe ao menos uma quantidade a devolver.");
			return;
		}

		startTransition(async () => {
			try {
				await registrarDevolucao(envioId, payload);
				router.push("/envios");
			} catch (e) {
				setError(
					e instanceof Error ? e.message : "Erro ao registrar devolução."
				);
			}
		});
	}

	return (
		<div className="flex max-w-lg flex-col gap-4">
			<div>
				<p className="text-sm text-ink/70">
					Revendedor:{" "}
					<span className="font-medium text-ink">{revendedorNome}</span>
				</p>
				<p className="mt-1 text-xs text-mid-gray">
					Informe quantas unidades estão sendo fisicamente devolvidas agora.
					Apenas os itens ainda com o revendedor aparecem abaixo.
				</p>
			</div>

			{itens.map(item => (
				<Card key={item.envio_item_id} className="flex flex-col gap-4">
					<div>
						<p className="text-sm font-semibold text-ink">
							{item.modelo_codigo ? `${item.modelo_codigo} - ` : ""}
							{item.modelo_nome}
						</p>
						<p className="mt-0.5 text-xs text-mid-gray">
							Com o revendedor:{" "}
							<span className="font-medium text-ink">
								{item.qtd_com_revendedor} un.
							</span>
						</p>
					</div>
					<div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
						<Input
							label="Devolvendo agora"
							type="number"
							min={0}
							max={item.qtd_com_revendedor}
							step={1}
							value={qtds[item.envio_item_id] ?? ""}
							onChange={e =>
								setQtds(prev => ({
									...prev,
									[item.envio_item_id]: e.target.value,
								}))
							}
						/>
						<div className="flex items-center justify-between gap-3 rounded-nested bg-canvas px-3 py-2.5">
							<span className="text-xs text-ink/70">Fica com o revendedor</span>
							<output className="text-base font-semibold text-ink tabular-nums">
								{Math.max(0, item.qtd_com_revendedor - devolvendo(item))} un.
							</output>
						</div>
					</div>
				</Card>
			))}

			{error && (
				<p
					role="alert"
					className="flex items-start gap-2 rounded-nested bg-danger/10 px-3 py-2 text-sm text-danger"
				>
					<TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
					{error}
				</p>
			)}

			<div className="flex flex-wrap gap-3">
				<Button
					onClick={handleSubmit}
					loading={isPending}
					disabled={totalDevolvendo === 0}
				>
					Confirmar devolução ({totalDevolvendo} un.)
				</Button>
				<Button
					variant="ghost"
					onClick={() => router.push("/envios")}
					disabled={isPending}
				>
					Cancelar
				</Button>
			</div>
		</div>
	);
}
