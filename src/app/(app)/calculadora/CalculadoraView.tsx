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
} from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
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
import {
	BASE_FALHAS,
	calcularCusto,
	normalizarQuantidade,
	type ModoExtra,
} from "@/modules/custo";
import { piso as calcularPiso } from "@/modules/custo/preco";
import {
	etapasParaMotor,
	insumosParaMotor,
	normalizarLinhas,
	type LinhaEtapa,
	type LinhaInsumo,
} from "@/modules/calculadora/acabamento";
import type { ConfigCalculadora } from "@/lib/queries/calculadora";
import ConsignadoInverso from "./ConsignadoInverso";
import SecaoAcabamento from "./SecaoAcabamento";
import TabelaPrecos from "./TabelaPrecos";
import { atualizarCustoProduto, type CalculoSnapshot } from "./actions";
import ProdutoModal, { type ProdutoInitialValues } from "@/app/(app)/produtos/ProdutoModal";

export interface EquipamentoAtivo {
	equipamento_id: string;
	nome: string;
	potencia_watts: number;
	depreciacao_hora: number;
	/** O que a calculadora abre selecionado. Antes era "o primeiro da lista". */
	padrao?: boolean;
}

export interface MateriaPrimaAtiva {
	materia_prima_id: string;
	nome: string;
	preco_por_unidade: number;
	unidade_medida: string;
	padrao?: boolean;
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
	readonly config: ConfigCalculadora;
}

/**
 * O que a tela abre selecionado.
 *
 * Era `lista[0]`, e qual é o primeiro depende da ordenação da consulta:
 * bastava renomear um equipamento para a calculadora passar a abrir com
 * outro, sem ninguém notar. Agora é cadastro, com a lista como último
 * recurso.
 */
function escolherPadrao<T extends { padrao?: boolean }>(lista: readonly T[]): T | undefined {
	return lista.find(x => x.padrao) ?? lista[0];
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
	modoExtra?: ModoExtra;
	modoPlacas?: ModoPlacas;
	unidadesInd?: string;
	placasInd?: PlacaIndividual[];
	etapas?: LinhaEtapa[];
	insumos?: LinhaInsumo[];
	embalagemId?: string;
	modelagemHoras?: string;
	modelagemValorHora?: string;
	precoPrateleira?: string;
	comissaoRevendaPct?: number;
}

/** Lucro sobre o custo que a tabela de preços sempre mostra. */
const LUCROS_PADRAO = [50, 100, 150, 200, 250, 300, 400];

const MODOS_EXTRA = [
	{ value: "repassado" as const, label: "Repassado" },
	{ value: "margem" as const, label: "Entra na margem" },
];

/** A tabela de preço mostra por peça ou o lote inteiro. */
export type VisaoPreco = "peca" | "lote";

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

export default function CalculadoraView({
	precoKwh,
	pctFalhasPadrao,
	equipamentos,
	materias,
	modelos,
	custosExtras,
	config,
}: Props) {
	const { showToast } = useToast();

	const [equipamentoId, setEquipamentoId] = useState(
		escolherPadrao(equipamentos)?.equipamento_id ?? "",
	);
	const [tempoHInput, setTempoHInput] = useState("0");
	const [tempoMInput, setTempoMInput] = useState("0");
	const [quantidade, setQuantidade] = useState("1");
	const [numPlacas, setnumPlacas] = useState("1");
	const [materiaId, setMateriaId] = useState(
		escolherPadrao(materias)?.materia_prima_id ?? "",
	);
	const [materiaQtd, setMateriaQtd] = useState("0");
	const [custoExtraId, setCustoExtraId] = useState("");
	const [custoExtraVal, setCustoExtraVal] = useState("0");
	const [modoExtra, setModoExtra] = useState<ModoExtra>("repassado");
	const [visaoPreco, setVisaoPreco] = useState<VisaoPreco>("peca");
	const [modoPlacas, setModoPlacas] = useState<ModoPlacas>("igual");
	const [unidadesInd, setUnidadesInd] = useState("1");
	// O id é só `key` do React e alvo dos handlers; nunca chega ao HTML, então
	// servidor e cliente gerarem ids diferentes não causa erro de hidratação.
	const [placasInd, setPlacasInd] = useState<PlacaIndividual[]>(() => [placaNova()]);

	// --- Acabamento: o que acontece depois que a impressora para ---
	const [etapas, setEtapas] = useState<readonly LinhaEtapa[]>([]);
	const [insumos, setInsumos] = useState<readonly LinhaInsumo[]>([]);
	const [embalagemId, setEmbalagemId] = useState(
		() => config.embalagens.find(e => e.padrao)?.embalagem_id ?? "",
	);
	const [modelagemHoras, setModelagemHoras] = useState("0");
	const [modelagemValorHora, setModelagemValorHora] = useState(
		() => String(config.maoDeObra.find(t => /modelagem/i.test(t.nome))?.valor_hora ?? 50),
	);
	const [precoPrateleira, setPrecoPrateleira] = useState("");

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
		if (saved.modoExtra === "repassado" || saved.modoExtra === "margem")
			setModoExtra(saved.modoExtra);
		if (saved.modoPlacas) setModoPlacas(saved.modoPlacas);
		if (saved.unidadesInd !== undefined) setUnidadesInd(saved.unidadesInd);
		// normalizarPlacas reemite id repetido ou ausente: o localStorage pode
		// guardar um estado já corrompido pela versão que numerava com contador.
		const salvas = normalizarPlacas(saved.placasInd);
		if (salvas.length > 0) setPlacasInd(salvas);
		setEtapas(
			normalizarLinhas<LinhaEtapa>(saved.etapas, ["tipoId", "minutos"], {
				tipoId: "",
				minutos: "0",
			}),
		);
		setInsumos(
			normalizarLinhas<LinhaInsumo>(saved.insumos, ["insumoId", "quantidade"], {
				insumoId: "",
				quantidade: "1",
			}),
		);
		if (saved.embalagemId !== undefined) setEmbalagemId(saved.embalagemId);
		if (saved.modelagemHoras !== undefined) setModelagemHoras(saved.modelagemHoras);
		if (saved.modelagemValorHora !== undefined)
			setModelagemValorHora(saved.modelagemValorHora);
		if (saved.precoPrateleira !== undefined) setPrecoPrateleira(saved.precoPrateleira);
		if (typeof saved.comissaoRevendaPct === "number")
			setComissaoRevendaPct(saved.comissaoRevendaPct);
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
			modoExtra,
			modoPlacas,
			unidadesInd,
			placasInd,
			etapas: [...etapas],
			insumos: [...insumos],
			embalagemId,
			modelagemHoras,
			modelagemValorHora,
			precoPrateleira,
			comissaoRevendaPct,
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
		modoExtra,
		modoPlacas,
		unidadesInd,
		placasInd,
		etapas,
		insumos,
		embalagemId,
		modelagemHoras,
		modelagemValorHora,
		precoPrateleira,
		comissaoRevendaPct,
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
	/**
	 * A conta é a do motor único (`@/modules/custo`), a mesma da venda direta.
	 *
	 * Antes cada tela tinha a sua, e elas discordavam em unidade do material,
	 * placas, custo extra e arredondamento — o mesmo produto dava dois custos
	 * conforme onde fosse calculado.
	 */
	const custoExtraTotal = parseNum(custoExtraVal);
	const qtdTotalInd = Math.max(1, parseNum(unidadesInd) || 1);
	const qtdTotal = isIndividual ? qtdTotalInd : qtdPorPlaca * placas;

	const precoMaterial = selectedMat?.preco_por_unidade ?? 0;
	const unidadeMaterial = selectedMat?.unidade_medida;
	const embalagemEscolhida = config.embalagens.find(e => e.embalagem_id === embalagemId);

	const custo = calcularCusto({
		placas: isIndividual
			? placasInd.map(p => ({
					horas: parseNum(p.tempoH) + parseNum(p.tempoM) / 60,
					materiais: [
						{
							quantidade: normalizarQuantidade(parseNum(p.peso), unidadeMaterial),
							precoPorUnidade: precoMaterial,
						},
					],
				}))
			: [
					{
						horas: tempoHoras,
						materiais: [
							{
								quantidade: normalizarQuantidade(parseNum(materiaQtd), unidadeMaterial),
								precoPorUnidade: precoMaterial,
							},
						],
					},
				],
		repeticoes: isIndividual ? 1 : placas,
		unidades: qtdTotal,
		potenciaWatts: equip?.potencia_watts ?? 0,
		depreciacaoHora: equip?.depreciacao_hora ?? 0,
		precoKwh,
		pctFalhas: falhas,
		baseFalhas: BASE_FALHAS,
		maoDeObra: etapasParaMotor(etapas, config.maoDeObra, parseNum),
		insumos: insumosParaMotor(insumos, config.insumos, parseNum),
		embalagemPorUnidade: embalagemEscolhida?.custo ?? 0,
		modelagemHoras: parseNum(modelagemHoras),
		modelagemValorHora: parseNum(modelagemValorHora),
		custoExtraLote: custoExtraTotal,
	});

	/** O que o usuário digitou, sem conversão — é o que ele confere na tela. */
	const totalPesoDigitado = placasInd.reduce((acc, p) => acc + parseNum(p.peso), 0);

	const custoTotalGeral = custo.lote.total;
	const custoUnitario = custo.unidade.total;
	const composicao = custo.lote;

	let resumoLote: string;
	if (isIndividual) {
		resumoLote = `${plural(qtdTotalInd, "peça", "peças")} · ${plural(placasInd.length, "placa", "placas")} diferentes`;
	} else if (placas > 1) {
		resumoLote = `${plural(qtdTotal, "peça", "peças")} · ${fmtQtd(placas)} placas de ${fmtQtd(qtdPorPlaca)}`;
	} else {
		resumoLote = `${plural(qtdPorPlaca, "peça", "peças")} · 1 placa`;
	}

	// === PREÇO POR CANAL ===
	const lucroDesejado = parseNum(lucroCustom);
	/**
	 * A escada padrão, mais o que está configurado (varejo e atacado) e o que
	 * o usuário digitou. O varejo e o atacado vêm do cadastro para que a linha
	 * que importa esteja sempre na tabela, e não só na cabeça de alguém.
	 */
	const lucrosDaTabela = [
		...new Set([
			...LUCROS_PADRAO,
			config.preco.markupVarejoPct,
			config.preco.markupAtacadoPct,
			...(lucroDesejado > 0 ? [lucroDesejado] : []),
		]),
	]
		.filter(p => p > 0)
		.sort((a, b) => a - b);

	const piso = calcularPiso(custo, config.preco.markupMinimoPct);

	/** Multiplicador da visão: 1 para "por peça", a quantidade para "o lote". */
	const fatorVisao = visaoPreco === "lote" ? qtdTotal : 1;

	/**
	 * O snapshot guarda o LOTE em todas as parcelas.
	 *
	 * Antes o modo "placas iguais" gravava o custo de UMA placa em energia,
	 * material, depreciação e falhas, mas o total do lote em `custo_total`:
	 * com 3 placas, as parcelas não somavam o próprio total. O modo
	 * "individual" já gravava o lote. Agora os dois gravam a mesma coisa.
	 */
	function buildSnapshot(): CalculoSnapshot {
		const materiaInterna = isIndividual
			? placasInd.reduce(
					(acc, p) => acc + normalizarQuantidade(parseNum(p.peso), unidadeMaterial),
					0,
				)
			: normalizarQuantidade(parseNum(materiaQtd), unidadeMaterial) * placas;

		return {
			equipamento_id: equipamentoId,
			tempo_impressao_min: arredondar(custo.horasMaquina * 60, 2),
			materias_primas: materiaId
				? [{ materia_prima_id: materiaId, quantidade: arredondar(materiaInterna, 4) }]
				: [],
			pct_falhas: falhas,
			custo_energia: arredondar(custo.lote.energia, 4),
			custo_materias_primas: arredondar(custo.lote.material, 4),
			custo_depreciacao: arredondar(custo.lote.depreciacao, 4),
			custo_falhas: arredondar(custo.lote.falhas, 4),
			custo_mao_de_obra: arredondar(custo.lote.maoDeObra, 4),
			custo_insumos: arredondar(custo.lote.insumos, 4),
			custo_embalagem: arredondar(custo.lote.embalagem, 4),
			custo_modelagem: arredondar(custo.lote.modelagem, 4),
			custo_extra: arredondar(custoExtraTotal, 4),
			custo_total: arredondar(custoTotalGeral, 4),
			quantidade: qtdTotal,
			num_placas: isIndividual ? placasInd.length : placas,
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
								className="font-medium text-accent underline underline-offset-2"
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
											Total {fmtTempo(custo.horasMaquina * 60)}
										</span>
										<span>
											{fmtQtd(totalPesoDigitado)} {medida.sufixo}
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
							hint="Fixo para o lote inteiro, somado uma vez."
							value={custoExtraVal}
							onChange={e => setCustoExtraVal(e.target.value)}
						/>
					</div>

					{custoExtraTotal > 0 && (
						<div className="mt-4 rounded-nested border border-hairline p-3">
							<SegmentedControl
								label="O que fazer com o custo extra no preço"
								value={modoExtra}
								onChange={setModoExtra}
								options={MODOS_EXTRA}
							/>
							<p className="mt-2 text-sm text-mid-gray">
								{modoExtra === "repassado" ? (
									<>
										{fmtBRL(custoExtraTotal)} entram depois da margem:{" "}
										<strong className="font-medium text-ink">
											{fmtBRL(custoExtraTotal)}
										</strong>{" "}
										a mais no lote, {fmtBRL(custo.unidade.extra)} por peça, e o lucro não
										muda. Para despesa do lote — frete, uma compra avulsa.
									</>
								) : (
									<>
										{fmtBRL(custoExtraTotal)} entram antes, como qualquer custo: com{" "}
										{fmtQtd(lucroDesejado > 0 ? lucroDesejado : 300)}% de lucro viram{" "}
										<strong className="font-medium text-ink">
											{fmtBRL(
												custoExtraTotal *
													(1 + (lucroDesejado > 0 ? lucroDesejado : 300) / 100),
											)}
										</strong>{" "}
										no lote. Para insumo que faz parte da peça — argola, ímã, LED.
									</>
								)}
							</p>
						</div>
					)}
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
								<LinhaCusto rotulo="Matéria-prima" valor={composicao.material} />
								<LinhaCusto rotulo="Energia" valor={composicao.energia} />
								<LinhaCusto rotulo="Depreciação" valor={composicao.depreciacao} />
								<LinhaCusto rotulo={`Falhas (${fmtPct(falhas)})`} valor={composicao.falhas} />
								{composicao.maoDeObra > 0 && (
									<LinhaCusto rotulo="Mão de obra" valor={composicao.maoDeObra} />
								)}
								{composicao.insumos > 0 && (
									<LinhaCusto rotulo="Insumos" valor={composicao.insumos} />
								)}
								{composicao.embalagem > 0 && (
									<LinhaCusto rotulo="Embalagem" valor={composicao.embalagem} />
								)}
								{composicao.modelagem > 0 && (
									<LinhaCusto rotulo="Modelagem" valor={composicao.modelagem} />
								)}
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

				{/* ── Acabamento: o que acontece depois da impressora ──────── */}
				<Card
					title="Acabamento e montagem"
					description="O tempo de mão de obra, os insumos que não são impressos e a embalagem. É onde está a maior parte do custo de uma peça pequena."
					className="@container xl:col-start-1 xl:row-start-2"
				>
					<SecaoAcabamento
						tipos={config.maoDeObra}
						insumosCadastrados={config.insumos}
						embalagens={config.embalagens}
						etapas={etapas}
						onEtapas={fn => setEtapas(prev => fn(prev))}
						insumos={insumos}
						onInsumos={fn => setInsumos(prev => fn(prev))}
						embalagemId={embalagemId}
						onEmbalagem={setEmbalagemId}
						modelagemHoras={modelagemHoras}
						onModelagemHoras={setModelagemHoras}
						modelagemValorHora={modelagemValorHora}
						onModelagemValorHora={setModelagemValorHora}
						unidades={qtdTotal}
						custoMaoDeObra={custo.unidade.maoDeObra}
						custoInsumos={custo.unidade.insumos}
						custoEmbalagem={custo.unidade.embalagem}
						custoModelagem={custo.unidade.modelagem}
					/>
				</Card>

				{/* ── Saída: preço por canal ────────────────────────────────── */}
				<Card
					title="Preço por canal"
					description={
						visaoPreco === "lote"
							? `Quanto o lote inteiro de ${fmtQtd(qtdTotal)} peças rende em cada canal.`
							: "Quanto cobrar em cada canal para ganhar o mesmo por peça."
					}
					className="xl:col-span-2 xl:row-start-3"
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
						{qtdTotal > 1 && (
							<SegmentedControl
								label="Ver os valores"
								value={visaoPreco}
								onChange={setVisaoPreco}
								options={[
									{ value: "peca" as const, label: "Por peça" },
									{ value: "lote" as const, label: `O lote (${fmtQtd(qtdTotal)})` },
								]}
							/>
						)}
					</div>

					{temCusto ? (
						<TabelaPrecos
							custo={custo}
							canais={config.canais}
							markups={lucrosDaTabela}
							markupDestacado={lucroDesejado}
							modoExtra={modoExtra}
							piso={piso}
							faixasAtacado={config.faixasAtacado}
							markupVarejoPct={config.preco.markupVarejoPct}
							quantidade={qtdTotal}
							fator={fatorVisao}
							visao={visaoPreco}
						/>
					) : (
						<p className="mt-5 rounded-nested bg-canvas px-4 py-6 text-center text-sm text-ink/75">
							Preencha o tempo e o peso da placa para ver os preços.
						</p>
					)}

					{!config.configurada && (
						<p className="mt-4 text-xs text-mid-gray">
							Canais, preço mínimo e atacado estão nos valores de fábrica: a migration
							028 ainda não foi aplicada neste banco.
						</p>
					)}
				</Card>

				{/* ── Consignado: a loja diz o preço, você descobre o lucro ── */}
				<Card
					title="Consignado: o preço que a loja oferece"
					description="A parceira fala “aqui eu vendo a R$8” — a pergunta é se vale. É o caminho inverso do da tabela."
					className="@container xl:col-span-2 xl:row-start-4"
				>
					<ConsignadoInverso
						custo={custo}
						preco={precoPrateleira}
						onPreco={setPrecoPrateleira}
						comissaoPct={comissaoRevendaPct}
						onComissaoPct={setComissaoRevendaPct}
					/>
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
