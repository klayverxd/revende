"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	EmptyState,
	Input,
	Modal,
	Select,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtBRL, fmtQtd, parseNum } from "@/lib/format";
import {
	salvarPrecoKwh,
	salvarPctFalhas,
	salvarEquipamento,
	toggleEquipamento,
	salvarMateriaPrima,
	toggleMateriaPrima,
	salvarCustoExtra,
	toggleCustoExtra,
} from "../actions";
import { definirEquipamentoPadrao, definirMateriaPadrao } from "./preco-actions";

export interface EquipamentoRow {
	equipamento_id: string;
	nome: string;
	potencia_watts: number;
	depreciacao_hora: number;
	valor_maquina: number | null;
	tempo_meses: number | null;
	horas_por_dia: number | null;
	dias_por_mes: number | null;
	ativa: boolean;
	/** A que a calculadora abre selecionada. Vem da migration 028. */
	padrao?: boolean;
}

export type UnidadeMedida = "kg" | "litro" | "metro" | "unidade";

export interface MateriaPrimaRow {
	materia_prima_id: string;
	nome: string;
	preco_por_unidade: number;
	unidade_medida: UnidadeMedida;
	ativo: boolean;
	padrao?: boolean;
}

export interface CustoExtraRow {
	custo_extra_id: string;
	nome: string;
	valor: number;
	ativo: boolean;
}

interface Props {
	readonly precoKwh: number;
	readonly pctFalhasPadrao: number;
	readonly equipamentos: EquipamentoRow[];
	readonly materias: MateriaPrimaRow[];
	readonly custosExtras: CustoExtraRow[];
}

/**
 * Lê um campo numérico mantendo a distinção entre "vazio/inválido" e zero:
 * `parseNum` devolve 0 para texto sem número, e aqui 0 é um valor válido que
 * seria salvo sem querer.
 */
function lerNumero(value: string): number {
	return /\d/.test(value) ? parseNum(value) : Number.NaN;
}

/** Números que não são dinheiro e precisam de casas fixas (kW, R$/h). */
function fmtDecimal(v: number, casas: number) {
	return v.toLocaleString("pt-BR", { minimumFractionDigits: casas });
}

export default function ConfigCalculadoraView({
	precoKwh,
	pctFalhasPadrao,
	equipamentos,
	materias,
	custosExtras,
}: Props) {
	const { showToast } = useToast();
	const [preco, setPreco] = useState(precoKwh ? String(precoKwh) : "");
	const [pctFalhas, setPctFalhas] = useState(
		pctFalhasPadrao ? String(pctFalhasPadrao * 100) : "5"
	);
	const precoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const pctTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

	function handlePrecoChange(value: string) {
		setPreco(value);
		if (precoTimer.current) clearTimeout(precoTimer.current);
		const val = lerNumero(value);
		if (!Number.isFinite(val) || val <= 0) return;
		precoTimer.current = setTimeout(async () => {
			try {
				await salvarPrecoKwh(val);
				showToast("Preço de energia salvo", "success");
			} catch {
				showToast("Erro ao salvar preço de energia", "error");
			}
		}, 800);
	}

	function handlePctChange(value: string) {
		setPctFalhas(value);
		if (pctTimer.current) clearTimeout(pctTimer.current);
		const val = lerNumero(value);
		if (!Number.isFinite(val) || val < 0 || val > 100) return;
		pctTimer.current = setTimeout(async () => {
			try {
				await salvarPctFalhas(val);
				showToast("% de falhas salva", "success");
			} catch {
				showToast("Erro ao salvar % de falhas", "error");
			}
		}, 800);
	}
	const [equipOpen, setEquipOpen] = useState(false);
	const [equipEdit, setEquipEdit] = useState<EquipamentoRow | null>(null);
	const [matOpen, setMatOpen] = useState(false);
	const [matEdit, setMatEdit] = useState<MateriaPrimaRow | null>(null);

	const [equipNome, setEquipNome] = useState("");
	const [equipPotKw, setEquipPotKw] = useState("");
	const [equipValor, setEquipValor] = useState("");
	const [equipMeses, setEquipMeses] = useState("");
	const [equipHorasDia, setEquipHorasDia] = useState("");
	const [equipDiasMes, setEquipDiasMes] = useState("");

	const [matNome, setMatNome] = useState("");
	const [matPreco, setMatPreco] = useState("");
	const [matUnid, setMatUnid] = useState<UnidadeMedida>("kg");

	const [extraOpen, setExtraOpen] = useState(false);
	const [extraEdit, setExtraEdit] = useState<CustoExtraRow | null>(null);
	const [extraNome, setExtraNome] = useState("");
	const [extraValor, setExtraValor] = useState("");

	function abrirEquip(e?: EquipamentoRow) {
		setEquipEdit(e ?? null);
		setEquipNome(e?.nome ?? "");
		setEquipPotKw(e ? String(e.potencia_watts / 1000) : "");
		setEquipValor(e?.valor_maquina == null ? "" : String(e.valor_maquina));
		setEquipMeses(e?.tempo_meses == null ? "" : String(e.tempo_meses));
		setEquipHorasDia(e?.horas_por_dia == null ? "" : String(e.horas_por_dia));
		setEquipDiasMes(e?.dias_por_mes == null ? "" : String(e.dias_por_mes));
		setEquipOpen(true);
	}

	function abrirMat(m?: MateriaPrimaRow) {
		setMatEdit(m ?? null);
		setMatNome(m?.nome ?? "");
		setMatPreco(m ? String(m.preco_por_unidade) : "");
		setMatUnid(m?.unidade_medida ?? "kg");
		setMatOpen(true);
	}

	function abrirExtra(x?: CustoExtraRow) {
		setExtraEdit(x ?? null);
		setExtraNome(x?.nome ?? "");
		setExtraValor(x ? String(x.valor) : "");
		setExtraOpen(true);
	}

	const alternarAtivo = useCallback(
		async (acao: () => Promise<unknown>) => {
			try {
				await acao();
				showToast("Status atualizado", "success");
			} catch (err) {
				showToast(err instanceof Error ? err.message : "Erro ao atualizar", "error");
			}
		},
		[showToast]
	);

	const colunasEquip: ColunaTabela<EquipamentoRow>[] = useMemo(
		() => [
			{
				id: "nome",
				cabecalho: "Nome",
				ordenarPor: e => e.nome,
				celula: e => <span className="font-medium text-ink">{e.nome}</span>,
			},
			{
				id: "potencia",
				cabecalho: "Potência (kW)",
				alinhamento: "direita",
				ordenarPor: e => e.potencia_watts,
				celula: e => fmtDecimal(e.potencia_watts / 1000, 2),
			},
			{
				id: "depreciacao",
				cabecalho: "Depreciação (R$/h)",
				alinhamento: "direita",
				soDesktop: true,
				ordenarPor: e => e.depreciacao_hora,
				celula: e => fmtDecimal(e.depreciacao_hora, 4),
			},
			{
				id: "ativo",
				cabecalho: "Ativo",
				soDesktop: true,
				ordenarPor: e => (e.ativa ? 1 : 0),
				celula: e => (
					<Badge variant={e.ativa ? "success" : "neutral"}>
						{e.ativa ? "Ativo" : "Inativo"}
					</Badge>
				),
			},
			{
				/**
				 * Qual a calculadora abre selecionada. Antes era "o primeiro da
				 * lista", e qual é o primeiro depende da ordenação da consulta.
				 */
				id: "padrao",
				cabecalho: "Padrão",
				ordenarPor: e => (e.padrao ? 1 : 0),
				celula: e =>
					e.padrao ? (
						<Badge variant="success">Padrão</Badge>
					) : (
						<Button
							size="sm"
							variant="ghost"
							onClick={() =>
								alternarAtivo(() => definirEquipamentoPadrao(e.equipamento_id))
							}
						>
							Tornar padrão
						</Button>
					),
			},
			{
				id: "acoes",
				cabecalho: <span className="sr-only">Ações</span>,
				alinhamento: "direita",
				celula: e => (
					<div className="inline-flex gap-1">
						<Button size="sm" variant="ghost" onClick={() => abrirEquip(e)}>
							Editar
						</Button>
						<Button
							size="sm"
							variant="outline"
							onClick={() => alternarAtivo(() => toggleEquipamento(e.equipamento_id, !e.ativa))}
						>
							{e.ativa ? "Desativar" : "Ativar"}
						</Button>
					</div>
				),
			},
		],
		[alternarAtivo]
	);

	const colunasMaterias: ColunaTabela<MateriaPrimaRow>[] = useMemo(
		() => [
			{
				id: "nome",
				cabecalho: "Nome",
				ordenarPor: m => m.nome,
				celula: m => <span className="font-medium text-ink">{m.nome}</span>,
			},
			{
				id: "preco",
				cabecalho: "Preço por unidade",
				alinhamento: "direita",
				ordenarPor: m => m.preco_por_unidade,
				celula: m => fmtBRL(m.preco_por_unidade),
			},
			{
				id: "unidade",
				cabecalho: "Unidade",
				soDesktop: true,
				ordenarPor: m => m.unidade_medida,
				celula: m => m.unidade_medida,
			},
			{
				id: "ativo",
				cabecalho: "Ativo",
				soDesktop: true,
				ordenarPor: m => (m.ativo ? 1 : 0),
				celula: m => (
					<Badge variant={m.ativo ? "success" : "neutral"}>
						{m.ativo ? "Ativo" : "Inativo"}
					</Badge>
				),
			},
			{
				id: "padrao",
				cabecalho: "Padrão",
				ordenarPor: m => (m.padrao ? 1 : 0),
				celula: m =>
					m.padrao ? (
						<Badge variant="success">Padrão</Badge>
					) : (
						<Button
							size="sm"
							variant="ghost"
							onClick={() => alternarAtivo(() => definirMateriaPadrao(m.materia_prima_id))}
						>
							Tornar padrão
						</Button>
					),
			},
			{
				id: "acoes",
				cabecalho: <span className="sr-only">Ações</span>,
				alinhamento: "direita",
				celula: m => (
					<div className="inline-flex gap-1">
						<Button size="sm" variant="ghost" onClick={() => abrirMat(m)}>
							Editar
						</Button>
						<Button
							size="sm"
							variant="outline"
							onClick={() =>
								alternarAtivo(() => toggleMateriaPrima(m.materia_prima_id, !m.ativo))
							}
						>
							{m.ativo ? "Desativar" : "Ativar"}
						</Button>
					</div>
				),
			},
		],
		[alternarAtivo]
	);

	const colunasExtras: ColunaTabela<CustoExtraRow>[] = useMemo(
		() => [
			{
				id: "nome",
				cabecalho: "Nome",
				ordenarPor: x => x.nome,
				celula: x => <span className="font-medium text-ink">{x.nome}</span>,
			},
			{
				id: "valor",
				cabecalho: "Valor por peça",
				alinhamento: "direita",
				ordenarPor: x => x.valor,
				celula: x => fmtBRL(x.valor),
			},
			{
				id: "ativo",
				cabecalho: "Ativo",
				soDesktop: true,
				ordenarPor: x => (x.ativo ? 1 : 0),
				celula: x => (
					<Badge variant={x.ativo ? "success" : "neutral"}>
						{x.ativo ? "Ativo" : "Inativo"}
					</Badge>
				),
			},
			{
				id: "acoes",
				cabecalho: <span className="sr-only">Ações</span>,
				alinhamento: "direita",
				celula: x => (
					<div className="inline-flex gap-1">
						<Button size="sm" variant="ghost" onClick={() => abrirExtra(x)}>
							Editar
						</Button>
						<Button
							size="sm"
							variant="outline"
							onClick={() => alternarAtivo(() => toggleCustoExtra(x.custo_extra_id, !x.ativo))}
						>
							{x.ativo ? "Desativar" : "Ativar"}
						</Button>
					</div>
				),
			},
		],
		[alternarAtivo]
	);

	return (
		<div className="flex flex-col gap-6">
			<Card title="Energia" description="O que entra em toda impressão, antes do material.">
				<div className="flex max-w-sm flex-wrap gap-4">
					<Input
						label="Preço por kWh (R$)"
						type="number"
						step="0.0001"
						value={preco}
						onChange={e => handlePrecoChange(e.target.value)}
						className="min-w-32 flex-1"
					/>
					<Input
						label="% de falhas padrão"
						type="number"
						step="0.1"
						suffix="%"
						tooltip="Percentual de peças descartadas por falha de impressão"
						value={pctFalhas}
						onChange={e => handlePctChange(e.target.value)}
						className="min-w-32 flex-1"
					/>
				</div>
			</Card>

			<Card
				title="Equipamentos"
				action={
					<Button size="sm" onClick={() => abrirEquip()}>
						<Plus aria-hidden />
						Adicionar equipamento
					</Button>
				}
			>
				<DataTable
					titulo="Equipamentos cadastrados"
					colunas={colunasEquip}
					linhas={equipamentos}
					chave={e => e.equipamento_id}
					vazio={
						<EmptyState
							titulo="Nenhum equipamento cadastrado"
							descricao="Cadastre a impressora para a calculadora saber energia e depreciação."
							acao={
								<Button onClick={() => abrirEquip()}>
									<Plus aria-hidden />
									Adicionar equipamento
								</Button>
							}
						/>
					}
				/>
			</Card>

			<Card
				title="Matérias-primas"
				action={
					<Button size="sm" onClick={() => abrirMat()}>
						<Plus aria-hidden />
						Adicionar matéria-prima
					</Button>
				}
			>
				<DataTable
					titulo="Matérias-primas cadastradas"
					colunas={colunasMaterias}
					linhas={materias}
					chave={m => m.materia_prima_id}
					vazio={
						<EmptyState
							titulo="Nenhuma matéria-prima cadastrada"
							descricao="Cadastre o filamento e o preço do quilo para o custo sair certo."
							acao={
								<Button onClick={() => abrirMat()}>
									<Plus aria-hidden />
									Adicionar matéria-prima
								</Button>
							}
						/>
					}
				/>
			</Card>

			<Card
				title="Custos extras"
				description="Custos por peça além da impressão, como argolas, embalagens ou acessórios."
				action={
					<Button size="sm" onClick={() => abrirExtra()}>
						<Plus aria-hidden />
						Adicionar custo extra
					</Button>
				}
			>
				<DataTable
					titulo="Custos extras cadastrados"
					colunas={colunasExtras}
					linhas={custosExtras}
					chave={x => x.custo_extra_id}
					vazio={
						<EmptyState
							titulo="Nenhum custo extra cadastrado"
							descricao="Argola, embalagem, etiqueta: cadastre e eles entram no custo da peça."
							acao={
								<Button onClick={() => abrirExtra()}>
									<Plus aria-hidden />
									Adicionar custo extra
								</Button>
							}
						/>
					}
				/>
			</Card>

			<Modal
				open={equipOpen}
				onClose={() => setEquipOpen(false)}
				title={equipEdit ? "Editar equipamento" : "Novo equipamento"}
				footer={
					<>
						<Button variant="outline" onClick={() => setEquipOpen(false)}>
							Cancelar
						</Button>
						<Button
							onClick={async () => {
								try {
									await salvarEquipamento({
										equipamento_id: equipEdit?.equipamento_id,
										nome: equipNome,
										potencia_kw: Number.parseFloat(
											equipPotKw.replace(",", ".")
										),
										valor_maquina: Number.parseFloat(
											equipValor.replace(",", ".")
										),
										tempo_meses: Number.parseInt(equipMeses, 10),
										horas_por_dia: Number.parseFloat(
											equipHorasDia.replace(",", ".")
										),
										dias_por_mes: Number.parseInt(equipDiasMes, 10),
									});
									showToast("Equipamento salvo", "success");
									setEquipOpen(false);
								} catch (err) {
									showToast(
										err instanceof Error ? err.message : "Erro ao salvar",
										"error"
									);
								}
							}}
						>
							Salvar
						</Button>
					</>
				}
			>
				{(() => {
					const meses = Number.parseInt(equipMeses, 10) || 0;
					const hDia = Number.parseFloat(equipHorasDia.replace(",", ".")) || 0;
					const dMes = Number.parseInt(equipDiasMes, 10) || 0;
					const valor = Number.parseFloat(equipValor.replace(",", ".")) || 0;
					const horasTotais = hDia * dMes * meses;
					const depHora = horasTotais > 0 ? valor / horasTotais : 0;
					return (
						<div className="flex flex-col gap-3">
							<Input
								label="Nome"
								value={equipNome}
								onChange={e => setEquipNome(e.target.value)}
							/>
							<Input
								label="Potência (kW)"
								type="number"
								step="0.001"
								placeholder="0,15"
								value={equipPotKw}
								onChange={e => setEquipPotKw(e.target.value)}
							/>
							<Input
								label="Valor da máquina (R$)"
								type="number"
								step="0.01"
								placeholder="4000,00"
								value={equipValor}
								onChange={e => setEquipValor(e.target.value)}
							/>
							<div className="grid grid-cols-3 gap-2">
								<Input
									label="Meses"
									type="number"
									min={1}
									placeholder="24"
									value={equipMeses}
									onChange={e => setEquipMeses(e.target.value)}
								/>
								<Input
									label="Horas/dia"
									type="number"
									step="0.5"
									placeholder="15"
									value={equipHorasDia}
									onChange={e => setEquipHorasDia(e.target.value)}
								/>
								<Input
									label="Dias/mês"
									type="number"
									min={1}
									max={31}
									placeholder="25"
									value={equipDiasMes}
									onChange={e => setEquipDiasMes(e.target.value)}
								/>
							</div>
							{horasTotais > 0 && (
								<dl className="flex flex-col gap-1 rounded-nested bg-canvas px-3 py-2 text-sm">
									<div className="flex justify-between gap-3 text-mid-gray">
										<dt>Horas totais no período</dt>
										<dd className="font-medium text-ink tabular-nums">
											{fmtQtd(horasTotais)} h
										</dd>
									</div>
									<div className="flex justify-between gap-3">
										<dt className="font-medium text-ink">Depreciação por hora</dt>
										<dd className="font-semibold text-accent tabular-nums">
											{depHora.toLocaleString("pt-BR", {
												style: "currency",
												currency: "BRL",
												minimumFractionDigits: 4,
											})}
										</dd>
									</div>
								</dl>
							)}
						</div>
					);
				})()}
			</Modal>

			<Modal
				open={matOpen}
				onClose={() => setMatOpen(false)}
				title={matEdit ? "Editar matéria-prima" : "Nova matéria-prima"}
				footer={
					<>
						<Button variant="outline" onClick={() => setMatOpen(false)}>
							Cancelar
						</Button>
						<Button
							onClick={async () => {
								try {
									await salvarMateriaPrima({
										materia_prima_id: matEdit?.materia_prima_id,
										nome: matNome,
										preco_por_unidade: Number.parseFloat(
											matPreco.replace(",", ".")
										),
										unidade_medida: matUnid,
									});
									showToast("Matéria-prima salva", "success");
									setMatOpen(false);
								} catch (err) {
									showToast(
										err instanceof Error ? err.message : "Erro ao salvar",
										"error"
									);
								}
							}}
						>
							Salvar
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-3">
					<Input
						label="Nome"
						value={matNome}
						onChange={e => setMatNome(e.target.value)}
					/>
					<Input
						label="Preço por unidade (R$)"
						type="number"
						step="0.0001"
						value={matPreco}
						onChange={e => setMatPreco(e.target.value)}
					/>
					<Select
						label="Unidade"
						options={[
							{ value: "kg", label: "kg" },
							{ value: "litro", label: "litro" },
							{ value: "metro", label: "metro" },
							{ value: "unidade", label: "unidade" },
						]}
						value={matUnid}
						onChange={e =>
							setMatUnid(e.target.value as "kg" | "litro" | "metro" | "unidade")
						}
					/>
				</div>
			</Modal>

			<Modal
				open={extraOpen}
				onClose={() => setExtraOpen(false)}
				title={extraEdit ? "Editar custo extra" : "Novo custo extra"}
				footer={
					<>
						<Button variant="outline" onClick={() => setExtraOpen(false)}>
							Cancelar
						</Button>
						<Button
							onClick={async () => {
								try {
									await salvarCustoExtra({
										custo_extra_id: extraEdit?.custo_extra_id,
										nome: extraNome,
										valor: Number.parseFloat(extraValor.replace(",", ".")),
									});
									showToast("Custo extra salvo", "success");
									setExtraOpen(false);
								} catch (err) {
									showToast(
										err instanceof Error ? err.message : "Erro ao salvar",
										"error"
									);
								}
							}}
						>
							Salvar
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-3">
					<Input
						label="Nome"
						placeholder="Ex: Argola para chaveiro"
						value={extraNome}
						onChange={e => setExtraNome(e.target.value)}
					/>
					<Input
						label="Valor por peça (R$)"
						type="number"
						step="0.0001"
						placeholder="0,35"
						value={extraValor}
						onChange={e => setExtraValor(e.target.value)}
					/>
				</div>
			</Modal>
		</div>
	);
}
