"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { PackagePlus, Plus, RefreshCw, X } from "lucide-react";
import { useToast } from "@/components/ui";
import {
	AnimatedNumber,
	Button,
	Card,
	Combobox,
	Input,
	SegmentedControl,
	Select,
} from "@/components/oficina";
import { HINT, LABEL } from "@/components/oficina/field-classes";
import { arredondar, fmtBRL, fmtBRLZero, fmtPct, fmtQtd, fmtTempo, parseNum } from "@/lib/format";
import {
	adicionarPlaca,
	atualizarPlaca,
	normalizarPlacas,
	placaNova,
	removerPlaca,
	type CampoPlaca,
	type PlacaIndividual,
} from "@/modules/calculadora/placas";
import { precoConsignado, precoShopee } from "@/modules/preco/canais";
import { atualizarCustoProduto, type CalculoSnapshot } from "./actions";
import ProdutoModal, { type ProdutoInitialValues } from "@/app/(app)/produtos/ProdutoModal";

export interface EquipamentoAtivo {
	equipamento_id: string;
	nome: string;
	potencia_watts: number;
	depreciacao_hora: number;
}

export interface MateriaPrimaAtiva {
	materia_prima_id: string;
	nome: string;
	preco_por_unidade: number;
	unidade_medida: string;
}

export interface ModeloOption {
	modelo_id: string;
	nome: string;
	codigo: string;
}

export interface CustoExtraAtivo {
	custo_extra_id: string;
	nome: string;
	valor: number;
}

type ModoPlacas = "igual" | "individual";

interface Props {
	readonly precoKwh: number;
	readonly pctFalhasPadrao: number;
	readonly equipamentos: EquipamentoAtivo[];
	readonly materias: MateriaPrimaAtiva[];
	readonly modelos: ModeloOption[];
	readonly custosExtras: CustoExtraAtivo[];
}

const LS_KEY = "calculadora_state";
const LOAD_KEY = "calculadora_load";

interface LoadState {
	equipamento_id: string;
	tempo_impressao_min: number;
	num_placas: number;
	quantidade_total: number;
	materia_prima_id: string;
	materia_qtd_internal: number;
	custo_extra_id: string | null;
	custo_extra_unitario: number;
}

interface PersistedState {
	equipamentoId: string;
	tempoHInput: string;
	tempoMInput: string;
	quantidade: string;
	numPlacas: string;
	materiaId: string;
	materiaQtd: string;
	custoExtraId: string;
	custoExtraVal: string;
	modoPlacas?: ModoPlacas;
	unidadesInd?: string;
	placasInd?: PlacaIndividual[];
}

/** Lucro sobre o custo que a tabela de preços sempre mostra. */
const LUCROS_PADRAO = [50, 100, 150, 200, 250, 300, 400];

const MODOS_PLACAS = [
	{ value: "igual", label: "Placas iguais" },
	{ value: "individual", label: "Placas diferentes" },
] as const;

/** Grade das linhas de placa no modo "Placas diferentes". */
const GRADE_PLACA =
	"grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_2.25rem] items-center gap-1.5 sm:gap-2";

function loadState(): Partial<PersistedState> {
	if (globalThis.window === undefined) return {};
	try {
		const raw = localStorage.getItem(LS_KEY);
		return raw ? (JSON.parse(raw) as Partial<PersistedState>) : {};
	} catch {
		return {};
	}
}

function converterParaUnidadeInterna(valor: number, unidade: string | undefined): number {
	if (unidade === "kg") return valor / 1000;
	if (unidade === "litro") return valor / 1000;
	return valor;
}

/** Como o material é medido no fatiador: kg vira gramas, litro vira ml. */
function medidaDoMaterial(unidade: string | undefined): { rotulo: string; sufixo: string } {
	if (unidade === "kg") return { rotulo: "Peso", sufixo: "g" };
	if (unidade === "litro") return { rotulo: "Volume", sufixo: "ml" };
	if (unidade === "metro") return { rotulo: "Comprimento", sufixo: "m" };
	return { rotulo: "Quantidade", sufixo: "un" };
}

function plural(n: number, um: string, varios: string) {
	return `${fmtQtd(n)} ${n === 1 ? um : varios}`;
}

function fmtLucro(pct: number) {
	return fmtPct(pct, { fracao: false, casas: Number.isInteger(pct) ? 0 : 1 });
}


export default function CalculadoraView({
	precoKwh,
	pctFalhasPadrao,
	equipamentos,
	materias,
	modelos,
	custosExtras,
}: Props) {
	const { showToast } = useToast();

	const [equipamentoId, setEquipamentoId] = useState(equipamentos[0]?.equipamento_id ?? "");
	const [tempoHInput, setTempoHInput] = useState("0");
	const [tempoMInput, setTempoMInput] = useState("0");
	const [quantidade, setQuantidade] = useState("1");
	const [numPlacas, setnumPlacas] = useState("1");
	const [materiaId, setMateriaId] = useState(materias[0]?.materia_prima_id ?? "");
	const [materiaQtd, setMateriaQtd] = useState("0");
	const [custoExtraId, setCustoExtraId] = useState("");
	const [custoExtraVal, setCustoExtraVal] = useState("0");
	const [modoPlacas, setModoPlacas] = useState<ModoPlacas>("igual");
	const [unidadesInd, setUnidadesInd] = useState("1");
	// O id é só `key` do React e alvo dos handlers; nunca chega ao HTML, então
	// servidor e cliente gerarem ids diferentes não causa erro de hidratação.
	const [placasInd, setPlacasInd] = useState<PlacaIndividual[]>(() => [placaNova()]);

	// Restaura o último cálculo depois da hidratação
	useEffect(() => {
		const saved = loadState();
		if (saved.equipamentoId) {
			const exists = equipamentos.some(e => e.equipamento_id === saved.equipamentoId);
			if (exists) setEquipamentoId(saved.equipamentoId);
		}
		if (saved.tempoHInput !== undefined) setTempoHInput(saved.tempoHInput);
		if (saved.tempoMInput !== undefined) setTempoMInput(saved.tempoMInput);
		if (saved.quantidade !== undefined) setQuantidade(saved.quantidade);
		if (saved.numPlacas !== undefined) setnumPlacas(saved.numPlacas);
		if (saved.materiaId) {
			const exists = materias.some(m => m.materia_prima_id === saved.materiaId);
			if (exists) setMateriaId(saved.materiaId);
		}
		if (saved.materiaQtd !== undefined) setMateriaQtd(saved.materiaQtd);
		if (saved.custoExtraId !== undefined) setCustoExtraId(saved.custoExtraId);
		if (saved.custoExtraVal !== undefined) setCustoExtraVal(saved.custoExtraVal);
		if (saved.modoPlacas) setModoPlacas(saved.modoPlacas);
		if (saved.unidadesInd !== undefined) setUnidadesInd(saved.unidadesInd);
		// normalizarPlacas reemite id repetido ou ausente: o localStorage pode
		// guardar um estado já corrompido pela versão que numerava com contador.
		const salvas = normalizarPlacas(saved.placasInd);
		if (salvas.length > 0) setPlacasInd(salvas);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const [salvando, setSalvando] = useState(false);
	const [novoNome, setNovoNome] = useState("");
	const [modeloExistente, setModeloExistente] = useState("");
	const [modalCriarAberto, setModalCriarAberto] = useState(false);
	const [modalInitialValues, setModalInitialValues] = useState<ProdutoInitialValues>({});

	const similaresAoNovo = useMemo(() => {
		const q = novoNome
			.trim()
			.normalize("NFD")
			.replaceAll(/[̀-ͯ]/g, "")
			.toLowerCase();
		if (q.length < 2) return [];
		const palavras = q.split(/\s+/).filter(p => p.length > 2);
		return modelos.filter(m => {
			const nome = m.nome
				.normalize("NFD")
				.replaceAll(/[̀-ͯ]/g, "")
				.toLowerCase();
			if (nome.includes(q) || q.includes(nome)) return true;
			return palavras.some(p => nome.includes(p));
		});
	}, [novoNome, modelos]);
	const [lucroCustom, setLucroCustom] = useState("");
	const [comissaoRevendaPct, setComissaoRevendaPct] = useState(30);

	// Carrega um cálculo gravado em outra tela (ex.: página do produto)
	useEffect(() => {
		if (globalThis.window === undefined) return;
		const raw = localStorage.getItem(LOAD_KEY);
		if (!raw) return;
		localStorage.removeItem(LOAD_KEY);
		try {
			const load = JSON.parse(raw) as LoadState;
			if (load.equipamento_id) setEquipamentoId(load.equipamento_id);
			const h = Math.floor(load.tempo_impressao_min / 60);
			const m = Math.round(load.tempo_impressao_min % 60);
			setTempoHInput(String(h));
			setTempoMInput(String(m));
			const placas = Math.max(1, load.num_placas);
			setnumPlacas(String(placas));
			const qtdPorPlaca = load.quantidade_total > 0 ? load.quantidade_total / placas : 1;
			setQuantidade(String(qtdPorPlaca));
			if (load.materia_prima_id) {
				setMateriaId(load.materia_prima_id);
				const mat = materias.find(m => m.materia_prima_id === load.materia_prima_id);
				const displayQtd =
					mat?.unidade_medida === "kg" || mat?.unidade_medida === "litro"
						? load.materia_qtd_internal * 1000
						: load.materia_qtd_internal;
				setMateriaQtd(String(arredondar(displayQtd, 4)));
			}
			if (load.custo_extra_id) {
				setCustoExtraId(load.custo_extra_id);
				setCustoExtraVal(String(arredondar(load.custo_extra_unitario, 4)));
			}
			setModoPlacas("igual");
		} catch {
			// ignora parse error
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// Persiste o estado a cada mudança
	useEffect(() => {
		const state: PersistedState = {
			equipamentoId,
			tempoHInput,
			tempoMInput,
			quantidade,
			numPlacas,
			materiaId,
			materiaQtd,
			custoExtraId,
			custoExtraVal,
			modoPlacas,
			unidadesInd,
			placasInd,
		};
		try {
			localStorage.setItem(LS_KEY, JSON.stringify(state));
		} catch {
			// armazenamento cheio ou bloqueado: o cálculo só não sobrevive ao recarregar
		}
	}, [
		equipamentoId,
		tempoHInput,
		tempoMInput,
		quantidade,
		numPlacas,
		materiaId,
		materiaQtd,
		custoExtraId,
		custoExtraVal,
		modoPlacas,
		unidadesInd,
		placasInd,
	]);

	// --- Placas individuais: a lógica está em @/modules/calculadora/placas ---
	function addPlaca() {
		setPlacasInd(adicionarPlaca);
	}
	function removePlaca(id: string) {
		setPlacasInd(prev => removerPlaca(prev, id));
	}
	function updatePlaca(id: string, campo: CampoPlaca, valor: string) {
		setPlacasInd(prev => atualizarPlaca(prev, id, campo, valor));
	}

	const equip = equipamentos.find(e => e.equipamento_id === equipamentoId);
	const selectedMat = materias.find(m => m.materia_prima_id === materiaId);
	const medida = medidaDoMaterial(selectedMat?.unidade_medida);
	const falhas = pctFalhasPadrao;
	const isIndividual = modoPlacas === "individual";

	// === MODO IGUAL (por placa, depois × numPlacas) ===
	const tempoHoras = parseNum(tempoHInput) + parseNum(tempoMInput) / 60;
	const qtdPorPlaca = parseNum(quantidade);
	const placas = Math.max(1, parseNum(numPlacas) || 1);
	const qtdMateriaInterna = converterParaUnidadeInterna(
		parseNum(materiaQtd),
		selectedMat?.unidade_medida
	);
	const custoMatIgual = qtdMateriaInterna * (selectedMat?.preco_por_unidade ?? 0);
	const custoEnergiaIgual = ((equip?.potencia_watts ?? 0) / 1000) * precoKwh * tempoHoras;
	const custoDeprecIgual = (equip?.depreciacao_hora ?? 0) * tempoHoras;
	const custoFalhasIgual = custoMatIgual * falhas;
	const custoTotalPlaca = custoMatIgual + custoEnergiaIgual + custoDeprecIgual + custoFalhasIgual;
	const qtdTotalIgual = qtdPorPlaca * placas;

	// === MODO INDIVIDUAL (soma de todas as placas) ===
	let custoMatInd = 0;
	let totalTempoHorasInd = 0;
	let totalMateriaDigitada = 0;
	for (const p of placasInd) {
		totalTempoHorasInd += parseNum(p.tempoH) + parseNum(p.tempoM) / 60;
		totalMateriaDigitada += parseNum(p.peso);
		custoMatInd +=
			converterParaUnidadeInterna(parseNum(p.peso), selectedMat?.unidade_medida) *
			(selectedMat?.preco_por_unidade ?? 0);
	}
	const custoEnergiaInd = ((equip?.potencia_watts ?? 0) / 1000) * precoKwh * totalTempoHorasInd;
	const custoDeprecInd = (equip?.depreciacao_hora ?? 0) * totalTempoHorasInd;
	const custoFalhasInd = custoMatInd * falhas;

	// === VALORES UNIFICADOS ===
	const custoExtraTotal = parseNum(custoExtraVal);
	const qtdTotalInd = Math.max(1, parseNum(unidadesInd) || 1);
	const qtdTotal = isIndividual ? qtdTotalInd : qtdTotalIgual;

	// Total geral: igual multiplica por placas; individual já tem tudo somado
	const custoTotalGeral = isIndividual
		? custoMatInd + custoEnergiaInd + custoDeprecInd + custoFalhasInd + custoExtraTotal
		: custoTotalPlaca * placas + custoExtraTotal;

	const custoUnitario = qtdTotal > 0 ? custoTotalGeral / qtdTotal : 0;

	// Composição do lote inteiro nos dois modos, para que as parcelas somem o total
	const composicao = isIndividual
		? {
				materia: custoMatInd,
				energia: custoEnergiaInd,
				depreciacao: custoDeprecInd,
				falhas: custoFalhasInd,
			}
		: {
				materia: custoMatIgual * placas,
				energia: custoEnergiaIgual * placas,
				depreciacao: custoDeprecIgual * placas,
				falhas: custoFalhasIgual * placas,
			};

	let resumoLote: string;
	if (isIndividual) {
		resumoLote = `${plural(qtdTotalInd, "peça", "peças")} · ${plural(placasInd.length, "placa", "placas")} diferentes`;
	} else if (placas > 1) {
		resumoLote = `${plural(qtdTotal, "peça", "peças")} · ${fmtQtd(placas)} placas de ${fmtQtd(qtdPorPlaca)}`;
	} else {
		resumoLote = `${plural(qtdPorPlaca, "peça", "peças")} · 1 placa`;
	}

	// === PREÇO POR CANAL ===
	const comissaoRevendaFrac = comissaoRevendaPct / 100;
	const lucroDesejado = parseNum(lucroCustom);
	const lucrosDaTabela = [...new Set([...LUCROS_PADRAO, ...(lucroDesejado > 0 ? [lucroDesejado] : [])])].sort(
		(a, b) => a - b
	);
	const linhasPreco =
		custoUnitario > 0
			? lucrosDaTabela.map(pct => {
					const ganho = (custoUnitario * pct) / 100;
					const recebe = custoUnitario + ganho;
					return {
						pct,
						ganho,
						direto: recebe,
						shopee: precoShopee(recebe),
						consignado: precoConsignado(recebe, comissaoRevendaFrac),
					};
				})
			: [];

	function buildSnapshot(): CalculoSnapshot {
		if (isIndividual) {
			const totalMateriaInterna = placasInd.reduce(
				(s, p) => s + converterParaUnidadeInterna(parseNum(p.peso), selectedMat?.unidade_medida),
				0
			);
			return {
				equipamento_id: equipamentoId,
				tempo_impressao_min: arredondar(totalTempoHorasInd * 60, 2),
				materias_primas: materiaId
					? [{ materia_prima_id: materiaId, quantidade: arredondar(totalMateriaInterna, 4) }]
					: [],
				pct_falhas: falhas,
				custo_energia: arredondar(custoEnergiaInd, 4),
				custo_materias_primas: arredondar(custoMatInd, 4),
				custo_depreciacao: arredondar(custoDeprecInd, 4),
				custo_falhas: arredondar(custoFalhasInd, 4),
				custo_extra: arredondar(custoExtraTotal, 4),
				custo_total: arredondar(custoTotalGeral, 4),
				quantidade: qtdTotalInd,
				num_placas: placasInd.length,
				custo_unitario: arredondar(custoUnitario, 4),
				custo_extra_id: custoExtraId || null,
			};
		}
		return {
			equipamento_id: equipamentoId,
			tempo_impressao_min: tempoHoras * 60,
			materias_primas: materiaId
				? [{ materia_prima_id: materiaId, quantidade: qtdMateriaInterna }]
				: [],
			pct_falhas: falhas,
			custo_energia: arredondar(custoEnergiaIgual, 4),
			custo_materias_primas: arredondar(custoMatIgual, 4),
			custo_depreciacao: arredondar(custoDeprecIgual, 4),
			custo_falhas: arredondar(custoFalhasIgual, 4),
			custo_extra: arredondar(custoExtraTotal, 4),
			custo_total: arredondar(custoTotalGeral, 4),
			quantidade: qtdTotalIgual,
			num_placas: placas,
			custo_unitario: arredondar(custoUnitario, 4),
			custo_extra_id: custoExtraId || null,
		};
	}

	function abrirModalCriar() {
		setModalInitialValues({
			nome: novoNome.trim() || undefined,
			custo_producao: custoUnitario > 0 ? String(arredondar(custoUnitario, 4)) : undefined,
		});
		setModalCriarAberto(true);
	}

	async function handleProdutoCriado(modeloId: string) {
		setModalCriarAberto(false);
		setNovoNome("");
		try {
			await atualizarCustoProduto(modeloId, arredondar(custoUnitario, 4), buildSnapshot());
		} catch {
			// snapshot é secundário — produto já foi criado com sucesso
		}
	}

	async function atualizarProdutoExistente() {
		if (!modeloExistente) {
			showToast("Escolha o produto que vai receber o custo", "error");
			return;
		}
		setSalvando(true);
		try {
			await atualizarCustoProduto(modeloExistente, arredondar(custoUnitario, 4), buildSnapshot());
			showToast("Custo do produto atualizado", "success");
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Não foi possível atualizar o custo. Tente de novo.",
				"error"
			);
		} finally {
			setSalvando(false);
		}
	}

	const semCadastro = equipamentos.length === 0 || materias.length === 0;
	const temCusto = custoUnitario > 0;

	return (
		<MotionConfig reducedMotion="user">
			<div className="grid grid-cols-1 items-start gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_23.75rem]">
				{/* ── Entrada: o que o fatiador informa ─────────────────────── */}
				<Card title="Impressão" className="@container xl:col-start-1 xl:row-start-1">
					{semCadastro && (
						<p className="mb-4 rounded-nested bg-canvas px-4 py-3 text-sm text-ink">
							Para calcular, cadastre ao menos uma impressora e uma matéria-prima em{" "}
							<Link
								href="/calculadora/config"
								className="font-medium text-primary underline underline-offset-2"
							>
								Configurar custos
							</Link>
							.
						</p>
					)}

					<div className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
						<Select
							label="Impressora"
							value={equipamentoId}
							onChange={e => setEquipamentoId(e.target.value)}
							options={equipamentos.map(e => ({ value: e.equipamento_id, label: e.nome }))}
						/>
						<Select
							label="Matéria-prima"
							value={materiaId}
							onChange={e => setMateriaId(e.target.value)}
							options={materias.map(m => ({ value: m.materia_prima_id, label: m.nome }))}
						/>
					</div>

					<div className="mt-6 flex flex-col gap-4">
						<SegmentedControl
							label="Como são as placas"
							options={MODOS_PLACAS}
							value={modoPlacas}
							onChange={setModoPlacas}
							className="w-full @lg:w-auto @lg:self-start"
						/>

						{isIndividual ? (
							<div className="flex flex-col gap-2">
								<div className={`${GRADE_PLACA} text-xs font-medium text-mid-gray`} aria-hidden>
									<span>#</span>
									<span>Horas</span>
									<span>Minutos</span>
									<span>
										{medida.rotulo} ({medida.sufixo})
									</span>
									<span />
								</div>

								<ul className="flex flex-col gap-2">
									<AnimatePresence initial={false} mode="popLayout">
										{placasInd.map((placa, idx) => (
											<motion.li
												key={placa.id}
												layout
												initial={{ opacity: 0, y: -4 }}
												animate={{ opacity: 1, y: 0 }}
												exit={{ opacity: 0 }}
												transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
												className={GRADE_PLACA}
											>
												<span className="text-sm text-mid-gray tabular-nums">{idx + 1}</span>
												<Input
													aria-label={`Horas da placa ${idx + 1}`}
													type="number"
													value={placa.tempoH}
													onChange={e => updatePlaca(placa.id, "tempoH", e.target.value)}
												/>
												<Input
													aria-label={`Minutos da placa ${idx + 1}`}
													type="number"
													value={placa.tempoM}
													onChange={e => updatePlaca(placa.id, "tempoM", e.target.value)}
												/>
												<Input
													aria-label={`${medida.rotulo} da placa ${idx + 1}, em ${medida.sufixo}`}
													type="number"
													step="0.1"
													value={placa.peso}
													onChange={e => updatePlaca(placa.id, "peso", e.target.value)}
												/>
												<button
													type="button"
													onClick={() => removePlaca(placa.id)}
													disabled={placasInd.length === 1}
													aria-label={`Remover placa ${idx + 1}`}
													className="grid size-9 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none not-disabled:hover:bg-canvas not-disabled:hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30"
												>
													<X className="size-4" aria-hidden />
												</button>
											</motion.li>
										))}
									</AnimatePresence>
								</ul>

								{placasInd.length > 1 && (
									<div className={`${GRADE_PLACA} border-t border-hairline pt-2 text-sm font-medium text-ink tabular-nums`}>
										<span />
										<span className="col-span-2">
											Total {fmtTempo(totalTempoHorasInd * 60)}
										</span>
										<span>
											{fmtQtd(totalMateriaDigitada)} {medida.sufixo}
										</span>
										<span />
									</div>
								)}

								<div className="mt-2 flex flex-wrap items-end justify-between gap-3">
									<Button variant="outline" onClick={addPlaca}>
										<Plus aria-hidden />
										Adicionar placa
									</Button>
									<Input
										label="Peças no total"
										type="number"
										value={unidadesInd}
										onChange={e => setUnidadesInd(e.target.value)}
										className="w-32"
									/>
								</div>
							</div>
						) : (
							<div className="grid grid-cols-2 gap-4 @md:grid-cols-4">
								<fieldset className="col-span-2 flex flex-col gap-1.5">
									<legend className={`${LABEL} mb-1.5`}>Tempo por placa</legend>
									<div className="grid grid-cols-2 gap-2">
										<Input
											aria-label="Horas"
											type="number"
											suffix="h"
											value={tempoHInput}
											onChange={e => setTempoHInput(e.target.value)}
										/>
										<Input
											aria-label="Minutos"
											type="number"
											suffix="min"
											value={tempoMInput}
											onChange={e => setTempoMInput(e.target.value)}
										/>
									</div>
								</fieldset>
								<Input
									label={`${medida.rotulo} por placa`}
									type="number"
									step="0.1"
									suffix={medida.sufixo}
									value={materiaQtd}
									onChange={e => setMateriaQtd(e.target.value)}
								/>
								<Input
									label="Peças por placa"
									type="number"
									value={quantidade}
									onChange={e => setQuantidade(e.target.value)}
								/>
								<Input
									label="Placas"
									type="number"
									hint="Quantas vezes vai imprimir"
									value={numPlacas}
									onChange={e => setnumPlacas(e.target.value)}
									className="col-span-2 @md:col-span-1"
								/>
							</div>
						)}
					</div>

					<div className="mt-6 grid grid-cols-1 gap-4 border-t border-hairline pt-5 @lg:grid-cols-2">
						<Select
							label="Custo extra"
							value={custoExtraId}
							onChange={e => {
								const id = e.target.value;
								setCustoExtraId(id);
								const item = custosExtras.find(x => x.custo_extra_id === id);
								if (item) setCustoExtraVal(String(item.valor));
								else if (!id) setCustoExtraVal("0");
							}}
							options={[
								{ value: "", label: "Nenhum" },
								...custosExtras.map(x => ({ value: x.custo_extra_id, label: x.nome })),
							]}
						/>
						<Input
							label="Valor do custo extra (R$)"
							type="number"
							step="0.01"
							hint="Fixo para o lote inteiro: frete, embalagem, consumíveis."
							value={custoExtraVal}
							onChange={e => setCustoExtraVal(e.target.value)}
						/>
					</div>
				</Card>

				{/* ── Resultado: custo por peça e onde guardá-lo ─────────────── */}
				<Card
					aria-labelledby="custo-por-peca"
					className="@container xl:col-start-2 xl:row-span-2 xl:row-start-1"
				>
					<div className="grid grid-cols-1 gap-6 @3xl:grid-cols-2 @3xl:gap-10">
						<div>
							<h2 id="custo-por-peca" className="text-sm font-medium text-mid-gray">
								Custo por peça
							</h2>
							<p className="mt-1 text-4xl font-semibold tracking-tight text-ink tabular-nums">
								<AnimatedNumber value={custoUnitario} format={fmtBRLZero} />
							</p>
							<p className="mt-1 text-sm text-mid-gray">
								{temCusto ? resumoLote : "Preencha o tempo e o peso da placa."}
							</p>

							<h3 className="mt-6 text-sm font-medium text-ink">Composição do lote</h3>
							<dl className="mt-2 text-sm">
								<LinhaCusto rotulo="Matéria-prima" valor={composicao.materia} />
								<LinhaCusto rotulo="Energia" valor={composicao.energia} />
								<LinhaCusto rotulo="Depreciação" valor={composicao.depreciacao} />
								<LinhaCusto rotulo={`Falhas (${fmtPct(falhas)})`} valor={composicao.falhas} />
								{custoExtraTotal > 0 && <LinhaCusto rotulo="Custo extra" valor={custoExtraTotal} />}
								<div className="mt-1 flex items-baseline justify-between gap-3 border-t border-hairline pt-2.5">
									<dt className="font-medium text-ink">Total</dt>
									<dd className="font-semibold text-ink tabular-nums">{fmtBRLZero(custoTotalGeral)}</dd>
								</div>
							</dl>
						</div>

						<div className="border-t border-hairline pt-5 @3xl:border-t-0 @3xl:border-l @3xl:pt-0 @3xl:pl-10">
							<h3 className="text-sm font-semibold text-ink">Salvar no catálogo</h3>
							<p className="mt-0.5 text-sm text-mid-gray">
								{temCusto
									? `Guarda ${fmtBRL(custoUnitario)} como custo de produção do produto.`
									: "Com o custo calculado, ele pode ir para um produto."}
							</p>

							<div className="mt-4 flex flex-col gap-3">
								<Input
									label="Nome do novo produto"
									value={novoNome}
									onChange={e => setNovoNome(e.target.value)}
								/>
								{similaresAoNovo.length > 0 && (
									<div className="rounded-nested bg-canvas p-3">
										<p className="flex items-center gap-2 text-sm font-medium text-ink">
											<span aria-hidden className="size-2 shrink-0 rounded-full bg-warning" />
											Já existe produto com nome parecido
										</p>
										<ul className="mt-2 flex flex-col gap-1.5">
											{similaresAoNovo.slice(0, 5).map(m => (
												<li key={m.modelo_id} className="flex items-center justify-between gap-2">
													<span className="min-w-0 truncate text-sm text-ink/75">
														{m.codigo ? `${m.codigo} · ` : ""}
														{m.nome}
													</span>
													<Button
														variant="outline"
														size="sm"
														onClick={() => {
															setModeloExistente(m.modelo_id);
															setNovoNome("");
														}}
													>
														Usar este
													</Button>
												</li>
											))}
										</ul>
									</div>
								)}
								<Button onClick={abrirModalCriar} className="w-full">
									<PackagePlus aria-hidden />
									Salvar como novo produto
								</Button>
							</div>

							<div className="my-5 flex items-center gap-3 text-xs text-mid-gray" aria-hidden>
								<span className="h-px flex-1 bg-hairline" />
								ou
								<span className="h-px flex-1 bg-hairline" />
							</div>

							<div className="flex flex-col gap-3">
								<Combobox
									label="Produto existente"
									placeholder="Escolha o produto"
									searchPlaceholder="Buscar por nome ou código"
									value={modeloExistente}
									onChange={setModeloExistente}
									options={modelos.map(m => ({ value: m.modelo_id, label: m.nome, sublabel: m.codigo }))}
								/>
								<Button
									variant="outline"
									loading={salvando}
									disabled={!temCusto}
									onClick={atualizarProdutoExistente}
									className="w-full"
								>
									<RefreshCw aria-hidden />
									Atualizar custo do produto
								</Button>
							</div>
						</div>
					</div>
				</Card>

				{/* ── Saída: preço por canal ────────────────────────────────── */}
				<Card
					title="Preço por canal"
					description="Quanto cobrar em cada canal para ganhar o mesmo por peça."
					className="xl:col-start-1 xl:row-start-2"
				>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<Input
							label="Lucro desejado"
							type="number"
							step="0.1"
							suffix="%"
							hint="Sobre o custo. A linha fica destacada na tabela."
							value={lucroCustom}
							onChange={e => setLucroCustom(e.target.value)}
						/>
						<div className="flex flex-col gap-1.5">
							<label htmlFor="comissao-consignado" className={LABEL}>
								Comissão do consignatário
							</label>
							<div className="flex h-10 items-center gap-3 sm:h-9">
								<input
									id="comissao-consignado"
									type="range"
									min={5}
									max={50}
									step={5}
									value={comissaoRevendaPct}
									onChange={e => setComissaoRevendaPct(Number(e.target.value))}
									aria-valuetext={`${comissaoRevendaPct}%`}
									aria-describedby="comissao-consignado-dica"
									className="h-1.5 flex-1 cursor-pointer rounded-full accent-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
								/>
								<output
									htmlFor="comissao-consignado"
									className="w-10 text-right text-sm font-medium text-ink tabular-nums"
								>
									{comissaoRevendaPct}%
								</output>
							</div>
							<p id="comissao-consignado-dica" className={HINT}>
								Fica com o estabelecimento; você recebe {100 - comissaoRevendaPct}%.
							</p>
						</div>
					</div>

					{linhasPreco.length > 0 ? (
						<div className="-mx-4 mt-5 overflow-x-auto sm:-mx-5">
							<table className="w-full text-sm">
								<caption className="sr-only">
									Preço por peça em cada canal de venda, para cada lucro sobre o custo
								</caption>
								<thead>
									<tr className="border-b border-hairline text-xs font-medium text-mid-gray">
										<th scope="col" className="py-2 pr-2 pl-4 text-left font-medium sm:pl-5">
											Lucro
										</th>
										<th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
											Você ganha
										</th>
										<th scope="col" className="px-2 py-2 text-right font-medium">
											Venda direta
										</th>
										<th scope="col" className="px-2 py-2 text-right font-medium">
											Shopee
										</th>
										<th scope="col" className="py-2 pr-4 pl-2 text-right font-medium sm:pr-5">
											Consignado
										</th>
									</tr>
								</thead>
								<tbody>
									{linhasPreco.map(linha => {
										const destacada = linha.pct === lucroDesejado;
										return (
											<tr
												key={linha.pct}
												className={`border-b border-hairline tabular-nums last:border-0 ${
													destacada ? "bg-primary-soft" : "hover:bg-surface-alt"
												}`}
											>
												<th
													scope="row"
													className={`py-2.5 pr-2 pl-4 text-left align-top sm:pl-5 ${
														destacada ? "font-semibold text-primary" : "font-medium text-ink"
													}`}
												>
													{fmtLucro(linha.pct)}
													{destacada && <span className="sr-only"> (lucro desejado)</span>}
													<span className="block text-xs font-normal text-ink/65 sm:hidden">
														+{fmtBRL(linha.ganho)}
													</span>
												</th>
												<td className="hidden px-2 py-2.5 text-right align-top text-ink/75 sm:table-cell">
													+{fmtBRL(linha.ganho)}
												</td>
												<td className={`px-2 py-2.5 text-right align-top text-ink ${destacada ? "font-semibold" : "font-medium"}`}>
													{fmtBRL(linha.direto)}
												</td>
												<td className={`px-2 py-2.5 text-right align-top text-ink ${destacada ? "font-semibold" : "font-medium"}`}>
													{fmtBRL(linha.shopee?.preco)}
													<span className="hidden text-xs font-normal text-ink/65 sm:block">
														{linha.shopee?.faixa.rotulo}
													</span>
												</td>
												<td
													className={`py-2.5 pr-4 pl-2 text-right align-top text-ink sm:pr-5 ${destacada ? "font-semibold" : "font-medium"}`}
												>
													{fmtBRL(linha.consignado?.preco)}
													<span className="hidden text-xs font-normal text-ink/65 sm:block">
														comissão {fmtBRL(linha.consignado?.comissao)}
													</span>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					) : (
						<p className="mt-5 rounded-nested bg-canvas px-4 py-6 text-center text-sm text-ink/75">
							Preencha o tempo e o peso da placa para ver os preços.
						</p>
					)}

					<p className="mt-4 text-xs text-mid-gray">
						Em todos os canais você recebe o mesmo valor por peça: a taxa da Shopee (tabela 2026)
						e a comissão do consignatário já estão somadas ao preço.
					</p>
				</Card>
			</div>

			<ProdutoModal
				open={modalCriarAberto}
				onClose={() => setModalCriarAberto(false)}
				onCreated={handleProdutoCriado}
				initialValues={modalInitialValues}
			/>
		</MotionConfig>
	);
}

function LinhaCusto({ rotulo, valor }: { rotulo: string; valor: number }) {
	return (
		<div className="flex items-baseline justify-between gap-3 py-1.5">
			<dt className="text-mid-gray">{rotulo}</dt>
			<dd className="text-ink tabular-nums">{fmtBRLZero(valor)}</dd>
		</div>
	);
}
