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
	adicionarComponente,
	atualizarComponente,
	normalizarComponentes,
	paraInsumos,
	quantosValem,
	removerComponente,
	totalPorPeca,
	type CampoComponente,
	type ComponentePeca,
} from "@/modules/calculadora/componentes";
import {
	adicionarPlaca,
	atualizarPlaca,
	materiaDaPlaca,
	materiasDoLote,
	medidaDoMaterial,
	normalizarPlacas,
	pesoDoLote,
	placaNova,
	placasDoSnapshot,
	placasParaCusto,
	removerPlaca,
	type CampoPlaca,
	type MateriaDoSnapshot,
	type PlacaIndividual,
} from "@/modules/calculadora/placas";
import {
	BASE_FALHAS,
	calcularCusto,
	custoRepassado,
	lucroPorHoraDeMaquina,
	normalizarQuantidade,
	precoPorPeca,
} from "@/modules/custo";
import { piso as calcularPiso } from "@/modules/custo/preco";
import type { ConfigCalculadora } from "@/lib/queries/calculadora";
import DestinoPedido, {
	type ColunaOption,
	type ItemContexto,
	type PedidoOption,
} from "./DestinoPedido";
import MensagemOrcamento from "./MensagemOrcamento";
import TabelaPrecos from "./TabelaPrecos";
import type { CalculoSnapshot } from "@/lib/queries/calculo";
import { atualizarCustoProduto } from "./actions";
import ProdutoModal, { type ProdutoInitialValues } from "@/app/(app)/produtos/ProdutoModal";
import { mensagemDeErro } from "@/lib/mensagem-erro";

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
	/** Pedidos abertos, para o custo poder virar peça de um deles. */
	readonly pedidos: readonly PedidoOption[];
	readonly colunas: readonly ColunaOption[];
	readonly colunaPadrao: string;
	/** Preenchido quando se chega pelo card, por `?item=`. */
	readonly itemContexto: ItemContexto | null;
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
	/**
	 * Todas as matérias-primas do cálculo gravado. Com mais de uma, ele volta
	 * em placas diferentes — os campos `materia_*` acima só cabem uma.
	 */
	materias?: MateriaDoSnapshot[];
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
	componentes?: ComponentePeca[];
}

/**
 * Lucro sobre o custo que a tabela de preços sempre mostra.
 *
 * A escada vai até 300% porque é até ali que se decide preço: acima disso
 * a linha existia só para ser rolada por cima. Lucro maior continua cabendo
 * — é só digitar no campo de lucro desejado, que entra na tabela.
 *
 * E começa em 100%, não em 50%: com o markup mínimo em 80% (o padrão), a
 * linha de 50% nascia marcada "abaixo do mínimo" em todo cálculo. Um degrau
 * que existe só para ser proibido não é opção, é ruído — e numa mensagem de
 * WhatsApp é a primeira linha que o cliente lê.
 */
const LUCROS_PADRAO = [100, 150, 200, 250, 300];

/** A tabela de preço mostra por peça ou o lote inteiro. */
export type VisaoPreco = "peca" | "lote";

const MODOS_PLACAS = [
	{ value: "igual", label: "Placas iguais" },
	{ value: "individual", label: "Placas diferentes" },
] as const;

/**
 * Grade das linhas de placa no modo "Placas diferentes".
 *
 * Cinco colunas no estreito, com a matéria-prima numa segunda linha embaixo
 * dos números; seis a partir de `@xl`, com ela ao lado do peso. No celular
 * não cabem quatro campos e um seletor numa linha só — o nome do material
 * ficaria cortado em "PL…", que é justamente o que se precisa ler.
 *
 * O material vem DEPOIS do peso nas duas: a ordem de tabulação é a mesma, e
 * a linha se lê como se fala — "2h30, 120 g de PLA".
 */
const GRADE_PLACA =
	"grid grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.3fr)_2.25rem] @xl:grid-cols-[1.25rem_minmax(0,0.8fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.6fr)_2.25rem] items-center gap-x-1.5 gap-y-1.5 sm:gap-x-2";
/** O seletor de material: segunda linha no estreito, quinta coluna no largo. */
const CELULA_MATERIA = "col-span-3 col-start-2 row-start-2 @xl:col-span-1 @xl:col-start-5 @xl:row-start-1";
/** O botão de remover fica na primeira linha mesmo quando o material desce. */
const CELULA_REMOVER = "col-start-5 row-start-1 @xl:col-start-6";

function loadState(): Partial<PersistedState> {
	if (globalThis.window === undefined) return {};
	try {
		const raw = localStorage.getItem(LS_KEY);
		return raw ? (JSON.parse(raw) as Partial<PersistedState>) : {};
	} catch {
		return {};
	}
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
	pedidos,
	colunas,
	colunaPadrao,
	itemContexto,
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
	const [visaoPreco, setVisaoPreco] = useState<VisaoPreco>("peca");
	const [modoPlacas, setModoPlacas] = useState<ModoPlacas>("igual");
	const [unidadesInd, setUnidadesInd] = useState("1");
	// O id é só `key` do React e alvo dos handlers; nunca chega ao HTML, então
	// servidor e cliente gerarem ids diferentes não causa erro de hidratação.
	const [placasInd, setPlacasInd] = useState<PlacaIndividual[]>(() => [
		placaNova(escolherPadrao(materias)?.materia_prima_id ?? ""),
	]);
	const [componentes, setComponentes] = useState<ComponentePeca[]>([]);

	/**
	 * `true` depois que o estado salvo foi lido — e o efeito que grava espera
	 * por ele.
	 *
	 * Sem essa trava, o efeito de gravar roda na primeira pintura com os
	 * valores PADRÃO e escreve por cima do que estava guardado. Em produção o
	 * estado restaurado é regravado logo em seguida e quase ninguém vê; no
	 * desenvolvimento, com o StrictMode montando duas vezes, a segunda leitura
	 * pega o que a primeira gravação já tinha estragado — e o cálculo some ao
	 * voltar para a calculadora por navegação do cliente.
	 *
	 * Isso aparecia pouco porque dava para viver sem. Com o vaivém card →
	 * calculadora → card, perder o cálculo no caminho é o próprio fluxo
	 * quebrando.
	 */
	const [restaurado, setRestaurado] = useState(false);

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
		const materiaSalvaExiste =
			!!saved.materiaId && materias.some(m => m.materia_prima_id === saved.materiaId);
		if (materiaSalvaExiste) setMateriaId(saved.materiaId!);
		if (saved.materiaQtd !== undefined) setMateriaQtd(saved.materiaQtd);
		if (saved.custoExtraId !== undefined) setCustoExtraId(saved.custoExtraId);
		if (saved.custoExtraVal !== undefined) setCustoExtraVal(saved.custoExtraVal);
		if (saved.modoPlacas) setModoPlacas(saved.modoPlacas);
		if (saved.unidadesInd !== undefined) setUnidadesInd(saved.unidadesInd);
		// normalizarPlacas reemite id repetido ou ausente: o localStorage pode
		// guardar um estado já corrompido pela versão que numerava com contador.
		// E dá material a quem não tem: placa salva antes do material por placa
		// era calculada com o da tela, então é ele que ela recebe — o custo do
		// cálculo restaurado não muda.
		const salvas = normalizarPlacas(saved.placasInd, {
			materiaReserva: materiaSalvaExiste
				? saved.materiaId
				: (escolherPadrao(materias)?.materia_prima_id ?? ""),
			materiasValidas: materias.map(m => m.materia_prima_id),
		});
		if (salvas.length > 0) setPlacasInd(salvas);
		setComponentes(normalizarComponentes(saved.componentes));
		setRestaurado(true);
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

	// Carrega um cálculo gravado em outra tela (ex.: página do produto)
	useEffect(() => {
		if (globalThis.window === undefined) return;
		const raw = localStorage.getItem(LOAD_KEY);
		if (!raw) return;
		localStorage.removeItem(LOAD_KEY);
		try {
			const load = JSON.parse(raw) as LoadState;
			if (load.equipamento_id) setEquipamentoId(load.equipamento_id);
			/*
			 * Cálculo com mais de um material só existe no modo "placas
			 * diferentes", e só nele cabe de volta. Pelo caminho de baixo ele
			 * voltaria com o primeiro material e o peso dele — e o resto do
			 * material sumiria do custo sem aviso.
			 */
			if (load.materias && load.materias.length > 1) {
				setPlacasInd(placasDoSnapshot(load.materias, load.tempo_impressao_min, materias));
				setUnidadesInd(String(Math.max(1, load.quantidade_total)));
				if (load.custo_extra_id) {
					// O campo da tela é o valor do LOTE; o que chega é por peça.
					setCustoExtraId(load.custo_extra_id);
					setCustoExtraVal(
						String(arredondar(load.custo_extra_unitario * Math.max(1, load.quantidade_total), 4))
					);
				}
				setModoPlacas("individual");
				return;
			}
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

	// Persiste o estado a cada mudança — nunca antes de ter lido o que havia.
	useEffect(() => {
		if (!restaurado) return;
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
			componentes,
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
		componentes,
		restaurado,
	]);

	// --- Componentes da peça: a lógica está em @/modules/calculadora/componentes ---
	function addComponente() {
		setComponentes(adicionarComponente);
	}
	function removeComponente(id: string) {
		setComponentes(lista => removerComponente(lista, id));
	}
	function updateComponente(id: string, campo: CampoComponente, valor: string) {
		setComponentes(lista => atualizarComponente(lista, id, campo, valor));
	}
	/** Escolher do cadastro preenche nome e custo; "Outro" libera os campos. */
	function escolherInsumo(id: string, insumoId: string) {
		setComponentes(lista => {
			let nova = atualizarComponente(lista, id, "insumoId", insumoId);
			const item = config.insumos.find(i => i.insumo_id === insumoId);
			if (item) {
				nova = atualizarComponente(nova, id, "nome", item.nome);
				nova = atualizarComponente(nova, id, "valor", String(item.custo_unitario));
			}
			return nova;
		});
	}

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
	const totalComponentes = totalPorPeca(componentes);
	const qtdTotalInd = Math.max(1, parseNum(unidadesInd) || 1);
	const qtdTotal = isIndividual ? qtdTotalInd : qtdPorPlaca * placas;

	const precoMaterial = selectedMat?.preco_por_unidade ?? 0;
	const unidadeMaterial = selectedMat?.unidade_medida;

	/**
	 * Cada placa com a SUA matéria-prima — e o seu preço por kg. A reserva é
	 * a da tela, para uma placa cujo material foi desativado depois de salvo.
	 */
	const materiasNoLote = useMemo(
		() => (isIndividual ? materiasDoLote(placasInd, materias, materiaId) : []),
		[isIndividual, placasInd, materias, materiaId]
	);

	const custo = calcularCusto({
		placas: isIndividual
			? placasParaCusto(placasInd, materias, materiaId)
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
		insumos: paraInsumos(componentes),
		custoExtraLote: custoExtraTotal,
	});

	/**
	 * O que o usuário digitou, sem conversão — é o que ele confere na tela.
	 * Nulo quando as placas pesam em unidades diferentes (g e ml não somam).
	 */
	const pesoTotalPlacas = pesoDoLote(materiasNoLote);

	/**
	 * A medida de cada placa vem do material DELA. Quando todas medem igual,
	 * a unidade fica no cabeçalho da coluna, como sempre; quando não, cada
	 * campo mostra a sua.
	 */
	const medidasDasPlacas = placasInd.map(p =>
		medidaDoMaterial(materiaDaPlaca(p, materias, materiaId)?.unidade_medida)
	);
	const medidaComum = medidasDasPlacas.every(m => m.sufixo === medidasDasPlacas[0]?.sufixo)
		? (medidasDasPlacas[0] ?? medida)
		: null;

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
	 * A escada padrão, mais o markup de varejo configurado e o que o usuário
	 * digitou. O varejo vem do cadastro para que a linha que importa esteja
	 * sempre na tabela, e não só na cabeça de alguém.
	 *
	 * **O markup de atacado NÃO entra aqui.** Ele empurrava uma linha quebrada
	 * (175%) no meio da escada redonda, e atacado não é um preço a mais na
	 * mesma lista: é outro preço, por faixa de quantidade, que a própria
	 * tabela já mostra embaixo ("Atacado para N peças").
	 */
	const lucrosDaTabela = [
		...new Set([
			...LUCROS_PADRAO,
			config.preco.markupVarejoPct,
			...(lucroDesejado > 0 ? [lucroDesejado] : []),
		]),
	]
		.filter(p => p > 0)
		.sort((a, b) => a - b);

	const piso = calcularPiso(custo, config.preco.markupMinimoPct);

	/** Com que markups o produto novo nasce precificado, ao salvar no catálogo. */
	const markupsDoProduto = useMemo(
		() => ({
			varejoPct: config.preco.markupVarejoPct,
			atacadoPct: config.preco.markupAtacadoPct,
		}),
		[config.preco.markupVarejoPct, config.preco.markupAtacadoPct]
	);

	/**
	 * Lucro por hora de impressora ocupada — o número que decide a fila.
	 *
	 * Usa o lucro que o usuário digitou; sem ele, o markup de varejo
	 * configurado. Duas peças com o mesmo lucro por unidade rendem muito
	 * diferente quando uma leva 40 minutos e a outra leva seis horas.
	 */
	const lucroReferencia = lucroDesejado > 0 ? lucroDesejado : config.preco.markupVarejoPct;
	const lucroPorHora = lucroPorHoraDeMaquina(
		custo,
		precoPorPeca(custo, lucroReferencia).ganho,
	);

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
		/*
		 * Uma linha por matéria-prima, com a quantidade na unidade em que ela
		 * é cobrada. `materias_primas` sempre foi uma lista (JSONB) — só nunca
		 * tinha recebido mais de um item. Antes, o modo "placas diferentes"
		 * gravava o peso de TODAS as placas no material da tela, e um cálculo
		 * PLA + PETG ficava registrado como tudo PLA.
		 */
		const materiasPrimas = isIndividual
			? materiasNoLote.map(m => ({
					materia_prima_id: m.materia.materia_prima_id,
					quantidade: arredondar(m.cobrada, 4),
				}))
			: materiaId
				? [
						{
							materia_prima_id: materiaId,
							quantidade: arredondar(
								normalizarQuantidade(parseNum(materiaQtd), unidadeMaterial) * placas,
								4
							),
						},
					]
				: [];

		return {
			equipamento_id: equipamentoId,
			tempo_impressao_min: arredondar(custo.horasMaquina * 60, 2),
			materias_primas: materiasPrimas,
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
			// Componentes e custo extra nascem no preço do produto sem markup,
			// como na tabela — o produto sai com o preço que se acabou de ver.
			custo_repassado: custoRepassado(custo),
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
				mensagemDeErro(err, "Não foi possível atualizar o custo. Tente de novo."),
				"error"
			);
		} finally {
			setSalvando(false);
		}
	}

	const semCadastro = equipamentos.length === 0 || materias.length === 0;
	const temCusto = custoUnitario > 0;

	/**
	 * O peso do lote para a mensagem de orçamento.
	 *
	 * Vai na unidade de quem PESA (g, ml), não na de quem compra (kg, litro):
	 * a mensagem é lida ao lado da balança, e "0,07 kg" é um número que
	 * ninguém reconhece. E vai separado do material porque é o fatiador que
	 * o diz — existe mesmo sem material escolhido.
	 */
	const pesoDoOrcamento = useMemo(() => {
		// Placas em unidades diferentes não têm total: cada material diz o seu.
		if (isIndividual) return pesoDoLote(materiasNoLote);
		return { quantidade: parseNum(materiaQtd) * placas, sufixo: medida.sufixo };
	}, [isIndividual, materiasNoLote, materiaQtd, placas, medida.sufixo]);

	/**
	 * Com que matéria-prima o preço foi fechado — uma por material no modo
	 * "placas diferentes", cada uma com quanto dela vai no lote.
	 */
	const materiasDoOrcamento = useMemo(() => {
		if (isIndividual) {
			return materiasNoLote.map(m => ({
				nome: m.materia.nome,
				precoPorUnidade: m.materia.preco_por_unidade,
				unidade: m.materia.unidade_medida,
				quantidade: m.digitada,
				sufixo: m.sufixo,
			}));
		}
		return selectedMat
			? [
					{
						nome: selectedMat.nome,
						precoPorUnidade: selectedMat.preco_por_unidade,
						unidade: selectedMat.unidade_medida,
					},
				]
			: [];
	}, [isIndividual, materiasNoLote, selectedMat]);

	const componentesDoOrcamento = useMemo(
		() =>
			componentes.map(c => ({
				nome: c.nome,
				quantidadePorPeca: parseNum(c.qtd),
				custoUnitario: parseNum(c.valor),
			})),
		[componentes]
	);

	return (
		<MotionConfig reducedMotion="user">
			{/*
			  * A composição muda com um propósito: o PREÇO fica acima da dobra.
			  *
			  * A tabela de canais era a última coisa da página, e quem faz um
			  * orçamento mexe no peso, rola até embaixo, olha o preço, rola de
			  * volta. A entrada virou uma faixa compacta no topo — é pouca coisa
			  * para preencher — e o resultado ocupa o resto da tela.
			  */}
			<div className="flex flex-col gap-4 sm:gap-5">
				{/* ── O que o fatiador informa ───────────────────────────────── */}
				<Card title="Impressão" className="@container">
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

					{/*
					  * Larguras ATADAS ao conteúdo, não à coluna. Os dois selects
					  * ocupavam metade do card cada e ficavam com 400px para um nome
					  * de impressora — o olho percorria a largura inteira para ler
					  * "Kobra X".
					  */}
					<div className="flex flex-wrap items-end gap-3">
						<Select
							label="Impressora"
							value={equipamentoId}
							onChange={e => setEquipamentoId(e.target.value)}
							options={equipamentos.map(e => ({ value: e.equipamento_id, label: e.nome }))}
							className="w-full @sm:w-52"
						/>
						{/*
						  * No modo "placas diferentes" cada placa escolhe a sua, e um
						  * seletor geral aqui em cima seria um segundo lugar para a
						  * mesma resposta — mudar este e ver nada acontecer.
						  */}
						{!isIndividual && (
							<Select
								label="Matéria-prima"
								value={materiaId}
								onChange={e => setMateriaId(e.target.value)}
								options={materias.map(m => ({ value: m.materia_prima_id, label: m.nome }))}
								className="w-full @sm:w-44"
							/>
						)}
						<SegmentedControl
							label="Como são as placas"
							options={MODOS_PLACAS}
							value={modoPlacas}
							onChange={setModoPlacas}
							className="w-full @sm:w-auto"
						/>
					</div>

					<div className="mt-3 flex flex-wrap items-end gap-3">
						{isIndividual ? (
							<div className="flex w-full flex-col gap-2">
								<div className={`${GRADE_PLACA} text-xs font-medium text-mid-gray`} aria-hidden>
									<span>#</span>
									<span>Horas</span>
									<span>Minutos</span>
									<span>
										{medidaComum
											? `${medidaComum.rotulo} (${medidaComum.sufixo})`
											: "Quantidade"}
									</span>
									<span className="hidden @xl:block">Matéria-prima</span>
									<span />
								</div>

								<ul className="flex flex-col gap-3 @xl:gap-2">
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
													aria-label={`${medidasDasPlacas[idx].rotulo} da placa ${idx + 1}, em ${medidasDasPlacas[idx].sufixo}`}
													type="number"
													step="0.1"
													suffix={medidaComum ? undefined : medidasDasPlacas[idx].sufixo}
													value={placa.peso}
													onChange={e => updatePlaca(placa.id, "peso", e.target.value)}
												/>
												<Select
													aria-label={`Matéria-prima da placa ${idx + 1}`}
													value={
														materiaDaPlaca(placa, materias, materiaId)?.materia_prima_id ?? ""
													}
													onChange={e => updatePlaca(placa.id, "materiaId", e.target.value)}
													options={materias.map(m => ({
														value: m.materia_prima_id,
														label: m.nome,
													}))}
													className={CELULA_MATERIA}
												/>
												<button
													type="button"
													onClick={() => removePlaca(placa.id)}
													disabled={placasInd.length === 1}
													aria-label={`Remover placa ${idx + 1}`}
													className={`${CELULA_REMOVER} grid size-9 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none not-disabled:hover:bg-canvas not-disabled:hover:text-ink focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-30`}
												>
													<X className="size-4" aria-hidden />
												</button>
											</motion.li>
										))}
									</AnimatePresence>
								</ul>

								{placasInd.length > 1 && (
									<div
										className={`${GRADE_PLACA} border-t border-hairline pt-2 text-sm font-medium text-ink tabular-nums`}
									>
										<span />
										<span className="col-span-2">Total {fmtTempo(custo.horasMaquina * 60)}</span>
										<span>
											{pesoTotalPlacas
												? `${fmtQtd(pesoTotalPlacas.quantidade)} ${pesoTotalPlacas.sufixo}`
												: null}
										</span>
										<span />
									</div>
								)}

								<div className="mt-1 flex flex-wrap items-end justify-between gap-3">
									<Button variant="outline" size="sm" onClick={addPlaca}>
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
							<>
								<fieldset className="flex w-full flex-col gap-1.5 @sm:w-auto">
									<legend className={`${LABEL} mb-1.5`}>Tempo por placa</legend>
									<div className="flex gap-2">
										<Input
											aria-label="Horas"
											type="number"
											suffix="h"
											value={tempoHInput}
											onChange={e => setTempoHInput(e.target.value)}
											className="w-full @sm:w-24"
										/>
										<Input
											aria-label="Minutos"
											type="number"
											suffix="min"
											value={tempoMInput}
											onChange={e => setTempoMInput(e.target.value)}
											className="w-full @sm:w-28"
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
									className="w-[calc(50%-0.375rem)] @sm:w-32"
								/>
								<Input
									label="Peças por placa"
									type="number"
									value={quantidade}
									onChange={e => setQuantidade(e.target.value)}
									className="w-[calc(50%-0.375rem)] @sm:w-32"
								/>
								<Input
									label="Placas"
									type="number"
									value={numPlacas}
									onChange={e => setnumPlacas(e.target.value)}
									className="w-full @sm:w-24"
								/>
							</>
						)}

						{/*
						  * O custo extra é do LOTE e sempre repassado: entra depois da
						  * margem, soma o mesmo no preço e não muda o lucro. Havia um
						  * interruptor para fazê-lo entrar na margem; ninguém usava a
						  * segunda opção, e uma escolha que só tem uma resposta certa
						  * é uma chance de errar.
						  */}
						<Select
							label="Custo extra do lote"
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
							className="w-full @sm:w-52"
						/>
						<Input
							label="Valor"
							type="number"
							step="0.01"
							suffix="R$"
							value={custoExtraVal}
							onChange={e => setCustoExtraVal(e.target.value)}
							className="w-full @sm:w-32"
						/>
						{custoExtraTotal > 0 && (
							<p className="pb-2.5 text-sm text-mid-gray">
								Somado uma vez ao lote e repassado no preço:{" "}
								<strong className="font-medium text-ink">
									{fmtBRL(custo.unidade.extra)}
								</strong>{" "}
								por peça, sem mexer no lucro.
							</p>
						)}
					</div>
				</Card>

				{/*
				  * Os componentes da peça — e por que eles ficam em outro card.
				  *
				  * O card de cima é o que sai da impressora: tempo, peso, placas. Este
				  * é o que entra na peça depois dela. Os dois entram no CUSTO, mas só
				  * a impressão leva lucro: os componentes vão para o preço pelo que
				  * custam (decisão do usuário, 2026-12-07 — ver `custoRepassado`).
				  * Antes eles entravam na base do markup, e uma argola de R$0,35 a
				  * 300% virava R$1,40 no preço e R$1,05 de lucro que não saiu da
				  * impressora.
				  */}
				<Card
					title="Componentes da peça"
					description="Argola, embalagem, adesivo, tag NFC — o que entra em cada peça e não sai da impressora."
					className="@container"
				>
					{componentes.length === 0 ? (
						<p className="text-sm text-mid-gray">
							Nenhum por enquanto. Um vaso é só plástico; um chaveiro quase nunca é.
						</p>
					) : (
						<ul className="flex flex-col gap-2">
							<AnimatePresence initial={false}>
								{componentes.map((c, idx) => (
									<motion.li
										key={c.id}
										layout
										initial={{ opacity: 0, y: -4 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0 }}
										transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
										className="flex flex-wrap items-end gap-2"
									>
										{config.insumos.length > 0 ? (
											<Select
												aria-label={`Componente ${idx + 1}`}
												value={c.insumoId}
												onChange={e => escolherInsumo(c.id, e.target.value)}
												options={[
													{ value: "", label: "Outro…" },
													...config.insumos.map(i => ({
														value: i.insumo_id,
														label: i.nome,
													})),
												]}
												className="min-w-0 flex-1 basis-full @sm:basis-40"
											/>
										) : null}
										{!c.insumoId && (
											<Input
												aria-label={`Nome do componente ${idx + 1}`}
												placeholder="Argola"
												value={c.nome}
												onChange={e => updateComponente(c.id, "nome", e.target.value)}
												className="min-w-0 flex-1 basis-full @sm:basis-40"
											/>
										)}
										<Input
											aria-label={`Quantas por peça — componente ${idx + 1}`}
											type="number"
											step="1"
											suffix="/peça"
											value={c.qtd}
											onChange={e => updateComponente(c.id, "qtd", e.target.value)}
											className="w-[calc(50%-1.5rem)] @sm:w-28"
										/>
										<Input
											aria-label={`Custo de cada um — componente ${idx + 1}`}
											type="number"
											step="0.01"
											suffix="R$"
											value={c.valor}
											onChange={e => updateComponente(c.id, "valor", e.target.value)}
											className="w-[calc(50%-1.5rem)] @sm:w-32"
										/>
										<button
											type="button"
											onClick={() => removeComponente(c.id)}
											aria-label={`Remover componente ${idx + 1}`}
											className="grid size-9 cursor-pointer place-items-center rounded-control text-mid-gray transition-colors duration-150 outline-none hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
										>
											<X className="size-4" aria-hidden />
										</button>
									</motion.li>
								))}
							</AnimatePresence>
						</ul>
					)}

					<div className="mt-3 flex flex-wrap items-center justify-between gap-3">
						<Button variant="outline" size="sm" onClick={addComponente}>
							<Plus aria-hidden />
							Adicionar componente
						</Button>
						{totalComponentes > 0 && (
							<p className="text-sm text-mid-gray">
								<strong className="font-medium text-ink tabular-nums">
									{fmtBRL(totalComponentes)}
								</strong>{" "}
								por peça, em {plural(quantosValem(componentes), "item", "itens")} — entra
								no preço pelo custo, sem lucro em cima.
							</p>
						)}
					</div>
				</Card>

				{/* ── O resultado, lado a lado: o custo e o que cobrar ────────── */}
				<div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-[21rem_minmax(0,1fr)]">
					<Card aria-labelledby="custo-por-peca">
						<h2 id="custo-por-peca" className="text-sm font-medium text-mid-gray">
							Custo por peça
						</h2>
						<p className="mt-1 text-4xl font-semibold tracking-tight text-ink tabular-nums">
							<AnimatedNumber value={custoUnitario} format={fmtBRLZero} />
						</p>
						<p className="mt-1 text-sm text-mid-gray">
							{temCusto ? resumoLote : "Preencha o tempo e o peso da placa."}
						</p>

						<h3 className="mt-5 text-sm font-medium text-ink">Composição do lote</h3>
						<dl className="mt-1.5 text-sm">
							<LinhaCusto rotulo="Matéria-prima" valor={composicao.material} />
							<LinhaCusto rotulo="Energia" valor={composicao.energia} />
							<LinhaCusto rotulo="Depreciação" valor={composicao.depreciacao} />
							<LinhaCusto rotulo={`Falhas (${fmtPct(falhas)})`} valor={composicao.falhas} />
							{composicao.insumos > 0 && (
								<LinhaCusto rotulo="Componentes" valor={composicao.insumos} />
							)}
							{custoExtraTotal > 0 && (
								<LinhaCusto rotulo="Custo extra" valor={custoExtraTotal} />
							)}
							<div className="mt-1 flex items-baseline justify-between gap-3 border-t border-hairline pt-2.5">
								<dt className="font-medium text-ink">Total do lote</dt>
								<dd className="font-semibold text-ink tabular-nums">
									{fmtBRLZero(custoTotalGeral)}
								</dd>
							</div>
						</dl>

						{temCusto && (
							<p className="mt-4 text-xs text-mid-gray">
								{fmtTempo(custo.horasMaquina * 60)} de impressora · {fmtBRL(lucroPorHora)}{" "}
								de lucro por hora a {fmtQtd(lucroReferencia)}%
							</p>
						)}
					</Card>

					<Card
						title="Preço por canal"
						description={
							visaoPreco === "lote"
								? `O lote de ${fmtQtd(qtdTotal)} peças em cada canal. A comissão e a taxa de cada um já estão no preço.`
								: "Quanto cobrar em cada canal para ganhar o mesmo por peça."
						}
						action={
							<div className="flex flex-wrap items-end justify-end gap-3">
								<Input
									label="Lucro desejado"
									type="number"
									step="0.1"
									suffix="%"
									value={lucroCustom}
									onChange={e => setLucroCustom(e.target.value)}
									className="w-32"
								/>
								{qtdTotal > 1 && (
									<SegmentedControl
										label="Ver os valores"
										value={visaoPreco}
										onChange={setVisaoPreco}
										options={[
											{ value: "peca" as const, label: "Por peça" },
											{ value: "lote" as const, label: `Lote (${fmtQtd(qtdTotal)})` },
										]}
									/>
								)}
								{/*
								  * `lucroReferencia` e não `lucroDesejado`: com o campo de
								  * lucro em branco o desejado é ZERO, e a mensagem saía sem
								  * dizer qual é o NOSSO preço — justamente a linha que ela
								  * precisa para responder o cliente.
								  */}
								{temCusto && (
									<MensagemOrcamento
										custo={custo}
										canais={config.canais}
										markups={lucrosDaTabela}
										markupSugerido={lucroReferencia}
										peso={pesoDoOrcamento}
										materias={materiasDoOrcamento}
										componentes={componentesDoOrcamento}
										impressora={equip?.nome}
										piso={piso}
										quantidade={qtdTotal}
										nomeSugerido={novoNome}
									/>
								)}
							</div>
						}
					>
						{temCusto ? (
							<TabelaPrecos
								custo={custo}
								canais={config.canais}
								markups={lucrosDaTabela}
								markupDestacado={lucroDesejado}
								piso={piso}
								faixasAtacado={config.faixasAtacado}
								markupVarejoPct={config.preco.markupVarejoPct}
								quantidade={qtdTotal}
								fator={fatorVisao}
								visao={visaoPreco}
							/>
						) : (
							<p className="rounded-nested bg-canvas px-4 py-10 text-center text-sm text-ink/75">
								Preencha o tempo e o peso da placa para ver os preços.
							</p>
						)}

						{!config.configurada && (
							<p className="mt-3 px-4 text-xs text-mid-gray sm:px-5">
								{config.semCanaisCadastrados ? (
									<>
										Nenhum canal cadastrado ainda: a tabela usa os de fábrica.{" "}
										<Link
											href="/calculadora/config/preco"
											className="font-medium text-accent underline underline-offset-2"
										>
											Cadastrar os seus
										</Link>
										.
									</>
								) : (
									<>
										Canais, preço mínimo e atacado estão nos valores de fábrica: a
										migration 028 ainda não foi aplicada neste banco.
									</>
								)}
							</p>
						)}
					</Card>
				</div>

				{/*
				  * O que fazer com o número — e são dois lugares, não um.
				  *
				  * A grade de duas colunas tinha sido desfeita quando sobrou um card
				  * só: metade da largura vazia no desktop parece algo que não
				  * carregou. Com o destino "pedido" ela volta a ter o que pôr dos
				  * dois lados.
				  *
				  * A ordem importa. O catálogo vem primeiro porque é o destino de
				  * quem está organizando o que vende; o pedido vem depois porque é o
				  * destino de quem está no meio de um atendimento — e esse chega
				  * aqui pelo botão, não procurando.
				  */}
				<div className="grid gap-4 xl:grid-cols-2 xl:items-start">
					<Card
						title="Salvar no catálogo"
						description={
							temCusto
								? `Guarda ${fmtBRL(custoUnitario)} como custo de produção do produto.`
								: "Com o custo calculado, ele pode ir para um produto."
						}
						className="@container"
					>
						<div className="flex flex-col gap-3">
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
							<Button onClick={abrirModalCriar} className="w-full @sm:w-auto @sm:self-start">
								<PackagePlus aria-hidden />
								Salvar como novo produto
							</Button>
						</div>

						<div className="my-5 flex items-center gap-3 text-xs text-mid-gray" aria-hidden>
							<span className="h-px flex-1 bg-hairline" />
							ou
							<span className="h-px flex-1 bg-hairline" />
						</div>

						<div className="flex flex-col gap-3 @sm:flex-row @sm:items-end">
							<Combobox
								label="Produto existente"
								placeholder="Escolha o produto"
								searchPlaceholder="Buscar por nome ou código"
								value={modeloExistente}
								onChange={setModeloExistente}
								options={modelos.map(m => ({
									value: m.modelo_id,
									label: m.nome,
									sublabel: m.codigo,
								}))}
								className="min-w-0 flex-1"
							/>
							<Button
								variant="outline"
								loading={salvando}
								disabled={!temCusto}
								onClick={atualizarProdutoExistente}
							>
								<RefreshCw aria-hidden />
								Atualizar custo
							</Button>
						</div>
					</Card>

					<DestinoPedido
						pedidos={pedidos}
						colunas={colunas}
						colunaPadrao={colunaPadrao}
						item={itemContexto}
						nomeSugerido={novoNome}
						quantidadeSugerida={qtdTotal}
						custoUnitario={arredondar(custoUnitario, 4)}
						precoSugerido={precoPorPeca(custo, lucroReferencia).preco}
						temCusto={temCusto}
						snapshot={buildSnapshot}
					/>
				</div>
			</div>

			<ProdutoModal
				open={modalCriarAberto}
				onClose={() => setModalCriarAberto(false)}
				onCreated={handleProdutoCriado}
				initialValues={modalInitialValues}
				markups={markupsDoProduto}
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
