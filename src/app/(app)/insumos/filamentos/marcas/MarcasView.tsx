"use client";

import { useMemo, useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	Input,
	Modal,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import type { DadosFilamentos } from "@/lib/queries/filamentos";
import {
	alertaMarca,
	indicadores,
	textoAlertaMarca,
	type AlertaMarca,
	type Indicadores,
} from "@/modules/filamento/estoque";
import { excluirMarca, salvarMarca, type EntradaMarca } from "../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Indicadores por marca, e o alerta de cada uma.
 *
 * O alerta é o que a planilha fazia melhor e é o motivo desta tela existir:
 * "todos os rolos da Sunlu estão acabando" é a frase que faz comprar antes de
 * parar a impressora.
 */

const CORES: Record<AlertaMarca, "success" | "warning" | "danger" | "neutral"> = {
	OK: "success",
	ALGUNS: "warning",
	TODOS: "danger",
	SEM_ESTOQUE: "neutral",
};

interface Linha extends Indicadores {
	marca_id: string;
	nome: string;
	peso_carretel_g: number | null;
	ativo: boolean;
}

export default function MarcasView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();
	const [editando, setEditando] = useState<EntradaMarca | null>(null);

	const linhas = useMemo<Linha[]>(() => {
		const ativos = dados.rolos.filter(r => r.status === "ATIVO");
		const acabados = dados.rolos.filter(r => r.status === "ACABADO");
		const porMarca = indicadores(
			"marca",
			ativos,
			acabados,
			dados.compras.map(c => ({
				status: c.status,
				tipo: c.tipo,
				marca: c.marca,
				rolos: c.rolos,
				gramasPorRolo: c.gramas_por_rolo,
			})),
			dados.limites,
		);

		return dados.marcas.map(m => ({
			marca_id: m.marca_id,
			nome: m.nome,
			peso_carretel_g: m.peso_carretel_g,
			ativo: m.ativo,
			...(porMarca.get(m.nome) ?? {
				rolos: 0,
				gramas: 0,
				acabando: 0,
				medio: 0,
				ok: 0,
				rolosACaminho: 0,
				gramasACaminho: 0,
				acabaram: 0,
			}),
		}));
	}, [dados]);

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Deu erro"), "error");
			}
		});
	}

	const colunas: ColunaTabela<Linha>[] = [
		{
			id: "nome",
			cabecalho: "Marca",
			ordenarPor: l => l.nome,
			celula: l => (
				<span className={l.ativo ? "font-medium text-ink" : "text-mid-gray line-through"}>
					{l.nome}
				</span>
			),
		},
		{
			id: "alerta",
			cabecalho: "Alerta",
			ordenarPor: l => ["TODOS", "ALGUNS", "OK", "SEM_ESTOQUE"].indexOf(alertaMarca(l)),
			celula: l => (
				<Badge variant={CORES[alertaMarca(l)]} dot={alertaMarca(l) !== "SEM_ESTOQUE"}>
					{textoAlertaMarca(l)}
				</Badge>
			),
		},
		{
			id: "rolos",
			cabecalho: "Rolos",
			alinhamento: "direita",
			ordenarPor: l => l.rolos,
			celula: l => l.rolos,
		},
		{
			id: "gramas",
			cabecalho: "Total",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: l => l.gramas,
			celula: l => `${l.gramas.toLocaleString("pt-BR")} g`,
		},
		{
			id: "faixas",
			cabecalho: "Acabando / Médio / OK",
			alinhamento: "direita",
			soDesktop: true,
			celula: l => (
				<span className="tabular-nums">
					<span className={l.acabando > 0 ? "font-semibold text-danger" : ""}>
						{l.acabando}
					</span>
					{" / "}
					{l.medio}
					{" / "}
					{l.ok}
				</span>
			),
		},
		{
			id: "caminho",
			cabecalho: "A caminho",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: l => l.rolosACaminho,
			celula: l => (l.rolosACaminho > 0 ? `${l.rolosACaminho} rolo(s)` : "—"),
		},
		{
			id: "acabaram",
			cabecalho: "Já acabaram",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: l => l.acabaram,
			celula: l => l.acabaram,
		},
		{
			id: "carretel",
			cabecalho: "Carretel",
			alinhamento: "direita",
			soDesktop: true,
			celula: l =>
				l.peso_carretel_g === null ? (
					<span className="text-mid-gray">—</span>
				) : (
					`${l.peso_carretel_g} g`
				),
		},
		{
			id: "acao",
			cabecalho: "",
			larguraClasse: "w-12",
			celula: l => (
				<Button
					variant="ghost"
					size="sm"
					aria-label={`Editar ${l.nome}`}
					disabled={ocupado}
					onClick={() =>
						setEditando({
							marca_id: l.marca_id,
							nome: l.nome,
							peso_carretel_g: l.peso_carretel_g,
							ativo: l.ativo,
						})
					}
				>
					<Pencil />
				</Button>
			),
		},
	];

	return (
		<>
			<Card
				title="Marcas"
				description="Quanto cada uma tem na prateleira, e qual está prestes a sumir."
				action={
					<Button
						variant="outline"
						onClick={() => setEditando({ nome: "", peso_carretel_g: null, ativo: true })}
					>
						<Plus /> Nova marca
					</Button>
				}
			>
				<DataTable
					titulo="Indicadores por marca"
					colunas={colunas}
					linhas={linhas}
					chave={l => l.marca_id}
					vazio="Nenhuma marca cadastrada."
				/>
				<p className="mt-4 text-xs text-mid-gray">
					O <strong className="font-medium text-ink">carretel</strong> é o peso do rolo
					vazio. Com ele, dá para pesar o rolo inteiro na balança e o sistema calcula
					quanto sobrou de filamento — bem mais honesto que estimar no olho.
				</p>
			</Card>

			{editando && (
				<Modal
					open
					onClose={() => setEditando(null)}
					title={editando.marca_id ? "Editar marca" : "Nova marca"}
					footer={
						<>
							<Button
								variant="outline"
								onClick={() => setEditando(null)}
								disabled={ocupado}
							>
								Cancelar
							</Button>
							{editando.marca_id && (
								<Button
									variant="danger"
									disabled={ocupado}
									onClick={() => {
										if (!confirm(`Excluir a marca “${editando.nome}”?`)) return;
										rodar(async () => {
											await excluirMarca(editando.marca_id as string);
											setEditando(null);
										}, "Marca excluída");
									}}
								>
									Excluir
								</Button>
							)}
							<Button
								disabled={ocupado || !editando.nome.trim()}
								onClick={() =>
									rodar(async () => {
										await salvarMarca(editando);
										setEditando(null);
									}, "Marca salva")
								}
							>
								Salvar
							</Button>
						</>
					}
				>
					<div className="flex flex-col gap-4">
						<Input
							label="Nome"
							required
							value={editando.nome}
							onChange={e => setEditando({ ...editando, nome: e.target.value })}
							placeholder="Sunlu"
						/>
						<Input
							label="Peso do carretel vazio"
							type="number"
							suffix="g"
							value={editando.peso_carretel_g ?? ""}
							onChange={e =>
								setEditando({
									...editando,
									peso_carretel_g: e.target.value === "" ? null : Number(e.target.value),
								})
							}
							hint="Opcional. Pese um carretel que acabou de acabar — serve para todos da marca."
						/>
						<label className="flex items-center gap-2 text-sm text-ink">
							<input
								type="checkbox"
								className="size-4 accent-primary"
								checked={editando.ativo ?? true}
								onChange={e => setEditando({ ...editando, ativo: e.target.checked })}
							/>
							Aparece nas listas de cadastro
						</label>
						<p className="text-xs text-mid-gray">
							Desativar é melhor que excluir numa marca que você já usou: ela some das
							listas novas e continua no histórico dos rolos antigos.
						</p>
					</div>
				</Modal>
			)}
		</>
	);
}
