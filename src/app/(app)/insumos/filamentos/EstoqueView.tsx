"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, Search, TriangleAlert } from "lucide-react";
import {
	Button,
	Card,
	Combobox,
	EmptyState,
	Input,
	Modal,
	Select,
	Stat,
	useToast,
} from "@/components/ui";
import { fmtData } from "@/lib/format";
import type { Compra, DadosFilamentos, Rolo } from "@/lib/queries/filamentos";
import {
	ehPendente,
	indicadores,
	ordenarRolos,
	ROTULO_SITUACAO,
	situacaoRolo,
	SITUACOES_ROLO,
	TOTAL,
	type SituacaoRolo,
} from "@/modules/filamento/estoque";
import {
	ajustarPeso,
	baixarRolo,
	corrigirRolo,
	criarRolos,
	excluirRolo,
	receberCompra,
	type EntradaRolo,
} from "./actions";
import { seloDaNatureza } from "@/modules/filamento/natureza";
import CartaoRolo from "./CartaoRolo";
import FiltroCores from "./FiltroCores";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * A prateleira.
 *
 * Substitui quatro abas da planilha (Estoque completo, PLA, Silk e PETG), que
 * eram a mesma lista copiada três vezes — aqui o tipo é um chip.
 *
 * O filtro é estado local e nada vai para a URL: diferente do catálogo da
 * vitrine, ninguém manda "olha esse filtro" de estoque de filamento pelo
 * WhatsApp. O que se faz aqui é procurar um rolo, mexer nele e seguir.
 */

const HOJE = () => new Date().toISOString().slice(0, 10);

interface Filtro {
	busca: string;
	tipo: string | null;
	/** Várias cores ao mesmo tempo: entre elas vale OU. */
	grupos: string[];
	marca: string | null;
	situacao: SituacaoRolo | null;
}

const VAZIO: Filtro = { busca: "", tipo: null, grupos: [], marca: null, situacao: null };

export default function EstoqueView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();
	const [filtro, setFiltro] = useState<Filtro>(VAZIO);

	const [novo, setNovo] = useState<EntradaRolo | null>(null);
	const [pesando, setPesando] = useState<Rolo | null>(null);
	const [baixando, setBaixando] = useState<Rolo | null>(null);
	const [corrigindo, setCorrigindo] = useState<Rolo | null>(null);

	const ativos = useMemo(
		() => dados.rolos.filter(r => r.status === "ATIVO"),
		[dados.rolos],
	);
	const acabados = useMemo(
		() => dados.rolos.filter(r => r.status === "ACABADO"),
		[dados.rolos],
	);

	const porTipo = useMemo(
		() => indicadores("tipo", ativos, acabados, dados.compras.map(toContavel), dados.limites),
		[ativos, acabados, dados.compras, dados.limites],
	);
	const total = porTipo.get(TOTAL);

	/**
	 * Quantos rolos cada cor traria com os OUTROS filtros valendo — é o que
	 * permite apagar as cores que não existem na seleção atual, em vez de
	 * deixar tocar e cair numa lista vazia.
	 */
	const contagemPorGrupo = useMemo(() => {
		const termo = filtro.busca.trim().toLowerCase();
		const mapa = new Map<string, number>();
		for (const r of ativos) {
			if (filtro.tipo && r.tipo_id !== filtro.tipo) continue;
			if (filtro.marca && r.marca_id !== filtro.marca) continue;
			if (filtro.situacao && situacaoRolo(r.gramas, dados.limites) !== filtro.situacao)
				continue;
			if (
				termo &&
				!(
					String(r.numero) === termo ||
					r.tom.toLowerCase().includes(termo) ||
					r.marca.toLowerCase().includes(termo) ||
					r.grupo.toLowerCase().includes(termo)
				)
			)
				continue;
			mapa.set(r.grupo, (mapa.get(r.grupo) ?? 0) + 1);
		}
		return mapa;
	}, [ativos, filtro.tipo, filtro.marca, filtro.situacao, filtro.busca, dados.limites]);
	// A contagem acima ignora o próprio filtro de cor de propósito: entre
	// cores vale OU, então marcar azul não pode esconder o verde.

	const lista = useMemo(() => {
		const termo = filtro.busca.trim().toLowerCase();
		const filtrados = ativos.filter(r => {
			if (filtro.tipo && r.tipo_id !== filtro.tipo) return false;
			if (filtro.marca && r.marca_id !== filtro.marca) return false;
			if (filtro.grupos.length > 0 && !filtro.grupos.includes(r.grupo)) return false;
			if (filtro.situacao && situacaoRolo(r.gramas, dados.limites) !== filtro.situacao)
				return false;
			if (!termo) return true;
			return (
				String(r.numero) === termo ||
				r.tom.toLowerCase().includes(termo) ||
				r.marca.toLowerCase().includes(termo) ||
				r.grupo.toLowerCase().includes(termo)
			);
		});
		return ordenarRolos(filtrados);
	}, [ativos, filtro, dados.limites]);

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

	/** Os chips do topo filtram: contar e não deixar clicar seria desperdício. */
	function alternarSituacao(s: SituacaoRolo) {
		setFiltro(f => ({ ...f, situacao: f.situacao === s ? null : s }));
	}

	return (
		<>
			<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<Card>
					<Stat
						rotulo="Rolos na prateleira"
						valor={total?.rolos ?? 0}
						nota={`${(total?.gramas ?? 0).toLocaleString("pt-BR")} g`}
					/>
				</Card>
				{SITUACOES_ROLO.map(s => {
					const quantos =
						s === "ACABANDO" ? total?.acabando : s === "MEDIO" ? total?.medio : total?.ok;
					const ativo = filtro.situacao === s;
					return (
						<button
							key={s}
							type="button"
							aria-pressed={ativo}
							onClick={() => alternarSituacao(s)}
							className={`cursor-pointer rounded-card border p-4 text-left transition-colors ${
								ativo
									? "border-primary bg-primary-soft"
									: "border-hairline bg-paper shadow-card hover:bg-canvas"
							}`}
						>
							<Stat rotulo={ROTULO_SITUACAO[s]} valor={quantos ?? 0} />
						</button>
					);
				})}
			</div>

			<Card
				title="Estoque"
				description={`${lista.length} de ${ativos.length} rolos`}
				action={
					<Button
						onClick={() =>
							setNovo({
								tipo_id: dados.tipos[0]?.tipo_id ?? "",
								tom_id: dados.tons[0]?.tom_id ?? "",
								marca_id: dados.marcas[0]?.marca_id ?? "",
								gramas: 1000,
								quantidade: 1,
								observacao: "",
							})
						}
						disabled={dados.tipos.length === 0 || dados.marcas.length === 0}
					>
						<Plus /> Novo rolo
					</Button>
				}
			>
				<div className="flex flex-wrap gap-2">
					<div className="relative min-w-[200px] flex-1">
						<Search
							aria-hidden
							className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-mid-gray"
						/>
						<Input
							value={filtro.busca}
							onChange={e => setFiltro({ ...filtro, busca: e.target.value })}
							placeholder="Nº, cor ou marca"
							aria-label="Buscar rolo"
							className="[&_input]:pl-9"
						/>
					</div>
					<Select
						value={filtro.tipo ?? ""}
						onChange={e => setFiltro({ ...filtro, tipo: e.target.value || null })}
						placeholder="Todos os tipos"
						aria-label="Filtrar por tipo"
						options={dados.tipos.map(t => ({ value: t.tipo_id, label: t.nome }))}
						className="min-w-[8.5rem] flex-1 sm:max-w-36"
					/>
					{/* 15 marcas é lista demais para rolar: busca. A cor virou
					    amostra, logo abaixo — nome de cor não se procura, se vê. */}
					<Combobox
						value={filtro.marca ?? ""}
						onChange={v => setFiltro({ ...filtro, marca: v || null })}
						placeholder="Todas as marcas"
						aria-label="Filtrar por marca"
						options={[
							{ value: "", label: "Todas as marcas" },
							...dados.marcas.map(m => ({ value: m.marca_id, label: m.nome })),
						]}
						className="min-w-[8.5rem] flex-1 sm:max-w-40"
					/>
					{(filtro.tipo ||
						filtro.grupos.length > 0 ||
						filtro.marca ||
						filtro.situacao ||
						filtro.busca) && (
						<Button variant="ghost" onClick={() => setFiltro(VAZIO)}>
							Limpar
						</Button>
					)}
				</div>

				<div className="mt-4">
					<FiltroCores
						grupos={dados.grupos}
						contagem={contagemPorGrupo}
						escolhidos={filtro.grupos}
						aoMudar={g => setFiltro({ ...filtro, grupos: g })}
					/>
				</div>

				<div className="mt-5">
					{lista.length === 0 ? (
						<EmptyState
							titulo={
								ativos.length === 0 ? "Nenhum rolo cadastrado" : "Nenhum rolo com esse filtro"
							}
							descricao={
								ativos.length === 0
									? "Importe a planilha ou cadastre o primeiro rolo."
									: "Tire um filtro para ver o resto da prateleira."
							}
						/>
					) : (
						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
							{lista.map(r => (
								<CartaoRolo
									key={r.rolo_id}
									rolo={r}
									limites={dados.limites}
									ocupado={ocupado}
									aoAjustar={delta =>
										rodar(() => ajustarPeso(r.rolo_id, { delta }), `Rolo ${r.numero} atualizado`)
									}
									aoDefinirPeso={() => setPesando(r)}
									aoBaixar={() => setBaixando(r)}
									aoCorrigir={() => setCorrigindo(r)}
									aoDuplicar={() =>
										setNovo({
											tipo_id: r.tipo_id,
											tom_id: r.tom_id,
											marca_id: r.marca_id,
											gramas: 1000,
											quantidade: 1,
											observacao: "",
										})
									}
									aoExcluir={() => {
										if (
											!confirm(
												`Excluir o rolo ${r.numero}? Use isto só para cadastro errado — ` +
													"se o rolo acabou, dê baixa para ele ir para o histórico.",
											)
										)
											return;
										rodar(() => excluirRolo(r.rolo_id), `Rolo ${r.numero} excluído`);
									}}
								/>
							))}
						</div>
					)}
				</div>
			</Card>

			{/* ------------------------------------------------------ novo rolo --- */}
			{novo && (
				<ModalNovoRolo
					valor={novo}
					dados={dados}
					ocupado={ocupado}
					aoFechar={() => setNovo(null)}
					aoCriar={v =>
						rodar(async () => {
							await criarRolos(v);
							setNovo(null);
						}, "Rolo cadastrado")
					}
					aoReceber={(compraId, quantos) =>
						rodar(async () => {
							await receberCompra(compraId, quantos);
							setNovo(null);
						}, `${quantos} rolo(s) entraram no estoque`)
					}
				/>
			)}

			{/* ---------------------------------------------------- definir peso --- */}
			{pesando && (
				<ModalPeso
					rolo={pesando}
					pesoCarretel={
						dados.marcas.find(m => m.marca_id === pesando.marca_id)?.peso_carretel_g ?? null
					}
					ocupado={ocupado}
					aoFechar={() => setPesando(null)}
					aoSalvar={gramas =>
						rodar(async () => {
							await ajustarPeso(pesando.rolo_id, { gramas });
							setPesando(null);
						}, `Rolo ${pesando.numero} com ${gramas} g`)
					}
				/>
			)}

			{/* ------------------------------------------------------------ baixa --- */}
			{baixando && (
				<ModalBaixa
					rolo={baixando}
					ocupado={ocupado}
					aoFechar={() => setBaixando(null)}
					aoSalvar={(data, obs) =>
						rodar(async () => {
							await baixarRolo(baixando.rolo_id, data, obs || undefined);
							setBaixando(null);
						}, `Rolo ${baixando.numero} foi para o histórico`)
					}
				/>
			)}

			{/* --------------------------------------------------------- corrigir --- */}
			{corrigindo && (
				<ModalCorrigir
					rolo={corrigindo}
					dados={dados}
					ocupado={ocupado}
					aoFechar={() => setCorrigindo(null)}
					aoSalvar={valores =>
						rodar(async () => {
							await corrigirRolo({ rolo_id: corrigindo.rolo_id, ...valores });
							setCorrigindo(null);
						}, `Rolo ${corrigindo.numero} corrigido`)
					}
				/>
			)}
		</>
	);
}

/**
 * Os 40 tons numa lista só, com o grupo como texto auxiliar — que o Combobox
 * também usa na busca. Assim "azul" acha os quatro azuis, e "royal" acha o
 * tom direto, sem o usuário ter que lembrar em que grupo ele está.
 */
/**
 * As cores para escolher num formulário, com o grupo e, quando não é lisa, o
 * jeito da cor ao lado ("Multicolor · Bicolor", "Laranja · Outlet, não
 * volta") — escolher um bicolor achando que é cor lisa estraga a peça.
 *
 * `semOutlet` tira as cores de outlet: numa compra elas não fazem sentido,
 * porque aquela cor não se compra de novo.
 */
export function opcoesTom(dados: DadosFilamentos, { semOutlet = false } = {}) {
	return dados.tons
		.filter(t => !(semOutlet && t.natureza === "OUTLET"))
		.map(t => {
			const grupo = dados.grupos.find(g => g.grupo_id === t.grupo_id)?.nome ?? "";
			const selo = seloDaNatureza(t.natureza, t.cores);
			return {
				value: t.tom_id,
				label: t.nome,
				sublabel: selo ? `${grupo} · ${selo}` : grupo,
			};
		});
}

function toContavel(c: DadosFilamentos["compras"][number]) {
	return {
		status: c.status,
		tipo: c.tipo,
		marca: c.marca,
		rolos: c.rolos,
		gramasPorRolo: c.gramas_por_rolo,
	};
}

/* ---------------------------------------------------------------- modais --- */

/**
 * Cadastrar um rolo que, na verdade, é uma compra que chegou.
 *
 * Acontece o tempo todo: a compra foi registrada, o pacote chegou e a pessoa
 * vai direto ao "novo rolo" — e aí o mesmo rolo fica em dois lugares, a compra
 * eternamente "a caminho" e o Nº duplicado na prateleira.
 *
 * Então o modal procura, enquanto a pessoa escolhe, uma compra pendente do
 * mesmo tipo, tom e marca. Se achar, mostra e oferece o caminho curto. **Não
 * bloqueia**: um rolo pode mesmo ter vindo de fora da compra, e o aviso é um
 * atalho, não uma trava.
 */
function ModalNovoRolo({
	valor,
	dados,
	ocupado,
	aoFechar,
	aoCriar,
	aoReceber,
}: {
	valor: EntradaRolo;
	dados: DadosFilamentos;
	ocupado: boolean;
	aoFechar: () => void;
	aoCriar: (v: EntradaRolo) => void;
	aoReceber: (compraId: string, quantos: number) => void;
}) {
	const [v, setV] = useState<EntradaRolo>(valor);

	const compraIgual = useMemo<Compra | null>(() => {
		if (!v.tom_id || !v.marca_id || !v.tipo_id) return null;
		return (
			dados.compras.find(
				c =>
					ehPendente(c.status) &&
					c.tipo_id === v.tipo_id &&
					c.tom_id === v.tom_id &&
					c.marca_id === v.marca_id,
			) ?? null
		);
	}, [dados.compras, v.tipo_id, v.tom_id, v.marca_id]);

	return (
		<Modal
			open
			onClose={aoFechar}
			title="Novo rolo"
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button
						variant={compraIgual ? "outline" : "primary"}
						disabled={ocupado || !v.tom_id || !v.marca_id}
						onClick={() => aoCriar(v)}
					>
						{compraIgual ? "Cadastrar assim mesmo" : "Cadastrar"}
					</Button>
					{compraIgual && (
						<Button
							disabled={ocupado}
							onClick={() => aoReceber(compraIgual.compra_id, compraIgual.rolos)}
						>
							Marcar a compra como recebida
						</Button>
					)}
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
					hint="O grupo de cor vem do tom — não precisa escolher os dois."
				/>
				<Input
					label="Gramas"
					type="number"
					suffix="g"
					value={v.gramas}
					onChange={e => setV({ ...v, gramas: Number(e.target.value) })}
				/>
				<Input
					label="Quantos rolos iguais"
					type="number"
					value={v.quantidade}
					onChange={e => setV({ ...v, quantidade: Number(e.target.value) })}
					hint="Cada um ganha o próprio Nº."
				/>

				{compraIgual && (
					<div className="flex items-start gap-2 rounded-nested bg-warning/10 p-3 sm:col-span-2">
						<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
						<div className="text-sm text-ink">
							<p className="font-medium">
								Você já tem isto numa compra a caminho.
							</p>
							<p className="mt-1 text-ink/80">
								{compraIgual.rolos}× {compraIgual.tipo} {compraIgual.tom} ·{" "}
								{compraIgual.marca} · {compraIgual.gramas_por_rolo} g cada
								{compraIgual.data_compra && (
									<> · comprada em {fmtData(compraIgual.data_compra)}</>
								)}
								.
							</p>
							<p className="mt-1.5 text-ink/80">
								Se é este pacote que chegou, marque a compra como recebida: os rolos
								entram com o Nº da sequência e a compra sai da lista de pendentes. Se
								for outro rolo, cadastre assim mesmo.
							</p>
						</div>
					</div>
				)}
			</div>
		</Modal>
	);
}

/**
 * Os atalhos de peso: do menor para o maior, de 100 em 100.
 *
 * Eram 1000, 800, 600, 400, 200, 100 e 50 — decrescentes e com degraus
 * irregulares. Fila de números que desce se lê como engano, e degrau que
 * muda de tamanho no meio obriga a ler cada rótulo. De 100 em 100 e subindo,
 * a fila vira régua: a POSIÇÃO do botão já diz quanto é, e achar 600 g é
 * mirar, não ler.
 *
 * Para em 1000 g porque é o rolo cheio (`fracaoDoRolo`); 50 g saiu do grupo
 * por não caber no degrau, e é o único valor que volta a ser digitado — o
 * campo está logo acima, com o foco.
 */
const PESOS_ATALHO = Array.from({ length: 10 }, (_, i) => (i + 1) * 100);

function ModalPeso({
	rolo,
	pesoCarretel,
	ocupado,
	aoFechar,
	aoSalvar,
}: {
	rolo: Rolo;
	pesoCarretel: number | null;
	ocupado: boolean;
	aoFechar: () => void;
	aoSalvar: (gramas: number) => void;
}) {
	const [gramas, setGramas] = useState(rolo.gramas);
	const [balanca, setBalanca] = useState("");

	// Pesar o rolo inteiro e descontar o carretel é o jeito honesto; "no olho"
	// é o que a planilha tinha. Só aparece quando a marca tem o peso vazio
	// cadastrado — sem ele a conta não existe.
	const daBalanca =
		pesoCarretel !== null && balanca !== ""
			? Math.max(0, Math.round(Number(balanca) - pesoCarretel))
			: null;

	return (
		<Modal
			open
			onClose={aoFechar}
			title={`Peso do rolo ${rolo.numero}`}
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(gramas)} disabled={ocupado}>
						Salvar
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<p className="text-sm text-mid-gray">
					{rolo.tipo} · {rolo.tom} · {rolo.marca}
				</p>

				<Input
					label="Gramas restantes"
					type="number"
					suffix="g"
					value={gramas}
					onChange={e => setGramas(Number(e.target.value))}
					autoFocus
				/>

				<div className="flex flex-wrap gap-1.5">
					{PESOS_ATALHO.map(v => (
						<button
							key={v}
							type="button"
							onClick={() => setGramas(v)}
							className="cursor-pointer rounded-full border border-hairline px-3 py-1 text-sm text-ink transition-colors hover:bg-canvas"
						>
							{v} g
						</button>
					))}
				</div>

				{pesoCarretel !== null ? (
					<div className="rounded-nested border border-hairline p-3">
						<Input
							label="Ou pese o rolo inteiro na balança"
							type="number"
							suffix="g"
							value={balanca}
							onChange={e => setBalanca(e.target.value)}
							hint={`O carretel da ${rolo.marca} pesa ${pesoCarretel} g.`}
						/>
						{daBalanca !== null && (
							<div className="mt-2 flex items-center justify-between gap-3">
								<span className="text-sm text-ink">
									Dá <strong className="font-semibold tabular-nums">{daBalanca} g</strong> de
									filamento.
								</span>
								<Button variant="outline" size="sm" onClick={() => setGramas(daBalanca)}>
									Usar
								</Button>
							</div>
						)}
					</div>
				) : (
					<p className="text-xs text-mid-gray">
						Cadastre o peso do carretel vazio da {rolo.marca} em Marcas para poder pesar o
						rolo inteiro na balança e descontar.
					</p>
				)}
			</div>
		</Modal>
	);
}

function ModalBaixa({
	rolo,
	ocupado,
	aoFechar,
	aoSalvar,
}: {
	rolo: Rolo;
	ocupado: boolean;
	aoFechar: () => void;
	aoSalvar: (data: string, observacao: string) => void;
}) {
	const [data, setData] = useState(HOJE());
	const [obs, setObs] = useState("");

	return (
		<Modal
			open
			onClose={aoFechar}
			title={`O rolo ${rolo.numero} acabou`}
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(data, obs)} disabled={ocupado || !data}>
						Dar baixa
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<p className="text-sm text-mid-gray">
					{rolo.tipo} · {rolo.tom} · {rolo.marca} — o estoque mostrava{" "}
					<strong className="font-medium text-ink tabular-nums">{rolo.gramas} g</strong>.
				</p>
				<Input
					label="Data em que acabou"
					type="date"
					required
					value={data}
					onChange={e => setData(e.target.value)}
					hint="Obrigatória: é ela que monta o consumo por mês."
				/>
				<Input
					label="Observação"
					value={obs}
					onChange={e => setObs(e.target.value)}
					placeholder="Rendeu menos que o normal"
				/>
			</div>
		</Modal>
	);
}

function ModalCorrigir({
	rolo,
	dados,
	ocupado,
	aoFechar,
	aoSalvar,
}: {
	rolo: Rolo;
	dados: DadosFilamentos;
	ocupado: boolean;
	aoFechar: () => void;
	aoSalvar: (v: { tipo_id: string; tom_id: string; marca_id: string; observacao: string }) => void;
}) {
	const [v, setV] = useState({
		tipo_id: rolo.tipo_id,
		tom_id: rolo.tom_id,
		marca_id: rolo.marca_id,
		observacao: rolo.observacao ?? "",
	});

	return (
		<Modal
			open
			onClose={aoFechar}
			title={`Corrigir o rolo ${rolo.numero}`}
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(v)} disabled={ocupado}>
						Salvar
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<p className="text-xs text-mid-gray">
					O Nº não muda: ele está escrito na etiqueta do carretel.
				</p>
				<Select
					label="Tipo"
					value={v.tipo_id}
					onChange={e => setV({ ...v, tipo_id: e.target.value })}
					options={dados.tipos.map(t => ({ value: t.tipo_id, label: t.nome }))}
				/>
				<Combobox
					label="Cor / tom"
					value={v.tom_id}
					onChange={x => setV({ ...v, tom_id: x })}
					options={opcoesTom(dados)}
					searchPlaceholder="Buscar cor"
				/>
				<Combobox
					label="Marca"
					value={v.marca_id}
					onChange={x => setV({ ...v, marca_id: x })}
					options={dados.marcas.map(m => ({ value: m.marca_id, label: m.nome }))}
				/>
				<Input
					label="Observação"
					value={v.observacao}
					onChange={e => setV({ ...v, observacao: e.target.value })}
				/>
			</div>
		</Modal>
	);
}
