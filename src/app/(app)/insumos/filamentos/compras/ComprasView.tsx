"use client";

import { useMemo, useState, useTransition } from "react";
import { Plus, TriangleAlert } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	Combobox,
	EmptyState,
	Input,
	Modal,
	SegmentedControl,
	Select,
	useToast,
} from "@/components/ui";
import { fmtData } from "@/lib/format";
import type { Compra, DadosFilamentos } from "@/lib/queries/filamentos";
import {
	ehPendente,
	ROTULO_SITUACAO_COMPRA,
	ROTULO_STATUS_COMPRA,
	situacaoCompra,
	STATUS_COMPRA,
	type SituacaoCompra,
} from "@/modules/filamento/estoque";
import { nomeLivre } from "@/modules/filamento/natureza";
import {
	excluirCompra,
	mudarStatusCompra,
	receberCompra,
	salvarCompra,
	type CorQueChegou,
	type EntradaCompra,
} from "../actions";
import ModalCompra from "../ModalCompra";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * As compras a caminho.
 *
 * Pendentes primeiro, recebidas no fim — é a ordem de quem abre a tela para
 * saber o que falta chegar. "Atrasado" não é um status: aparece sozinho
 * quando a previsão passa, e some quando a compra é recebida.
 */

const CORES: Record<SituacaoCompra, "success" | "danger" | "info"> = {
	RECEBIDO: "success",
	ATRASADO: "danger",
	A_CAMINHO: "info",
};

const HOJE = () => new Date().toISOString().slice(0, 10);

export default function ComprasView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();
	const [editando, setEditando] = useState<EntradaCompra | null>(null);
	const [recebendo, setRecebendo] = useState<Compra | null>(null);
	const hoje = HOJE();

	/** Pendentes primeiro; dentro de cada bloco, a previsão mais próxima. */
	const ordenadas = useMemo(() => {
		return [...dados.compras].sort((a, b) => {
			const pa = ehPendente(a.status) ? 0 : 1;
			const pb = ehPendente(b.status) ? 0 : 1;
			if (pa !== pb) return pa - pb;
			return (a.previsao ?? "9999").localeCompare(b.previsao ?? "9999");
		});
	}, [dados.compras]);

	const pendentes = ordenadas.filter(c => ehPendente(c.status));
	const rolosACaminho = pendentes.reduce((s, c) => s + c.rolos, 0);
	const gramasACaminho = pendentes.reduce((s, c) => s + c.rolos * c.gramas_por_rolo, 0);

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

	return (
		<>
			<Card
				title="A caminho"
				description={
					pendentes.length === 0
						? "Nada comprado esperando chegar."
						: `${rolosACaminho} rolo(s) · ${gramasACaminho.toLocaleString("pt-BR")} g`
				}
				action={
					<Button
						onClick={() =>
							setEditando({
								tipo_id: dados.tipos[0]?.tipo_id ?? "",
								// Cor de outlet não se compra de novo: a sugestão é a
								// primeira cor que se compra.
								tom_id: dados.tons.find(t => t.natureza !== "OUTLET")?.tom_id ?? "",
								marca_id: dados.marcas[0]?.marca_id ?? "",
								rolos: 1,
								gramas_por_rolo: 1000,
								data_compra: HOJE(),
								status: "COMPRADO",
							})
						}
						disabled={dados.marcas.length === 0}
					>
						<Plus /> Nova compra
					</Button>
				}
			>
				{ordenadas.length === 0 ? (
					<EmptyState
						titulo="Nenhuma compra registrada"
						descricao="Registre o que você comprou e ainda não chegou — assim os indicadores já contam com o que vem."
					/>
				) : (
					<ul className="flex flex-col gap-3">
						{ordenadas.map(c => {
							const situacao = situacaoCompra(c.status, c.previsao, hoje);
							return (
								<li
									key={c.compra_id}
									className="rounded-nested border border-hairline bg-canvas p-3"
								>
									<div className="flex flex-wrap items-start justify-between gap-3">
										<div className="flex min-w-0 gap-3">
											<span
												aria-hidden
												className="mt-1 size-8 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
												style={{ background: c.fundo }}
											/>
											<div className="min-w-0">
												<p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-ink">
													{c.rolos}× {c.tipo} {c.tom}
													{c.outlet && c.tom_id !== null && (
														<Badge variant="outline">Outlet, não volta</Badge>
													)}
												</p>
												<p className="mt-0.5 text-sm text-mid-gray">
													{c.marca} · {c.gramas_por_rolo} g cada ·{" "}
													{(c.rolos * c.gramas_por_rolo).toLocaleString("pt-BR")} g no total
												</p>
												<p className="mt-1 text-xs text-mid-gray">
													{c.loja && <>{c.loja} · </>}
													{c.data_compra && <>comprada em {fmtData(c.data_compra)}</>}
													{c.previsao && <> · prevista para {fmtData(c.previsao)}</>}
													{!c.previsao && ehPendente(c.status) && (
														<> · sem previsão de chegada</>
													)}
												</p>
											</div>
										</div>

										<div className="flex shrink-0 flex-wrap items-center gap-2">
											<Badge variant={CORES[situacao]} dot>
												{ROTULO_SITUACAO_COMPRA[situacao]}
											</Badge>

											{ehPendente(c.status) && (
												<>
													<Select
														aria-label={`Status da compra de ${c.tom}`}
														value={c.status}
														disabled={ocupado}
														onChange={e =>
															rodar(
																() => mudarStatusCompra(c.compra_id, e.target.value),
																"Status atualizado",
															)
														}
														options={STATUS_COMPRA.filter(s => s !== "RECEBIDO").map(s => ({
															value: s,
															label: ROTULO_STATUS_COMPRA[s],
														}))}
														className="w-32"
													/>
													<Button
														size="sm"
														disabled={ocupado}
														onClick={() => setRecebendo(c)}
													>
														Chegou
													</Button>
												</>
											)}

											<Button
												variant="ghost"
												size="sm"
												disabled={ocupado}
												onClick={() => {
													if (!confirm("Excluir esta compra?")) return;
													rodar(() => excluirCompra(c.compra_id), "Compra excluída");
												}}
											>
												Excluir
											</Button>
										</div>
									</div>
								</li>
							);
						})}
					</ul>
				)}
			</Card>

			{editando && (
				<ModalCompra
					valor={editando}
					dados={dados}
					ocupado={ocupado}
					aoFechar={() => setEditando(null)}
					aoSalvar={v =>
						rodar(async () => {
							await salvarCompra(v);
							setEditando(null);
						}, "Compra registrada")
					}
				/>
			)}

			{recebendo && (
				<ModalReceber
					compra={recebendo}
					dados={dados}
					ocupado={ocupado}
					aoFechar={() => setRecebendo(null)}
					aoReceber={(quantos, cor) =>
						rodar(async () => {
							await receberCompra(recebendo.compra_id, quantos, cor);
							setRecebendo(null);
						}, `${quantos} rolo(s) entraram no estoque`)
					}
				/>
			)}
		</>
	);
}

function ModalReceber({
	compra,
	dados,
	ocupado,
	aoFechar,
	aoReceber,
}: {
	compra: Compra;
	dados: DadosFilamentos;
	ocupado: boolean;
	aoFechar: () => void;
	aoReceber: (quantos: number, cor?: CorQueChegou) => void;
}) {
	const [quantos, setQuantos] = useState(compra.rolos);
	const diferente = quantos !== compra.rolos;
	// Compra de outlet: a cor só se descobre agora, com o pacote aberto.
	const semCor = compra.tom_id === null;
	const [cor, setCor] = useState<CorQueChegou | null>(null);
	const podeLancar = quantos >= 1 && (!semCor || cor !== null);

	return (
		<Modal
			open
			onClose={aoFechar}
			title="A compra chegou"
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={ocupado}>
						Cancelar
					</Button>
					<Button
						onClick={() => aoReceber(quantos, semCor && cor ? cor : undefined)}
						disabled={ocupado || !podeLancar}
					>
						Lançar no estoque
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<p className="text-sm text-mid-gray">
					{compra.tipo} · {compra.tom} · {compra.marca}, {compra.gramas_por_rolo} g por
					rolo.
				</p>

				{semCor && <CorDoOutlet dados={dados} aoMudar={setCor} />}

				<Input
					label="Quantos rolos chegaram"
					type="number"
					value={quantos}
					onChange={e => setQuantos(Number(e.target.value))}
					autoFocus
				/>

				{/*
				 * Receber mais (ou menos) do que foi registrado acontece — a planilha
				 * já lançou 2 rolos de uma compra de 1. Aceitamos, mas dizendo.
				 */}
				{diferente && (
					<p className="flex items-start gap-2 rounded-nested bg-warning/10 p-3 text-sm text-ink">
						<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
						A compra foi registrada com {compra.rolos} rolo(s) e você está lançando{" "}
						{quantos}. Tudo bem — a compra será corrigida para {quantos}.
					</p>
				)}

				<p className="text-xs text-mid-gray">
					Cada rolo entra com o próprio Nº, na sequência, e com {compra.gramas_por_rolo} g.
					{semCor && " Se vieram cores diferentes, lance aqui os rolos de uma cor e cadastre os outros em Novo rolo."}
				</p>
			</div>
		</Modal>
	);
}

/**
 * Qual cor chegou na compra de outlet.
 *
 * O padrão é **cor nova**: cada outlet é a sobra de uma troca de cor da
 * fábrica, e dois laranjas de outlet raramente são o mesmo laranja. Usar uma
 * que já existe fica como segunda opção, para quando é mesmo igual.
 *
 * O nome vem pronto do grupo ("Laranja outlet", ou "Laranja outlet 2" se o
 * primeiro já existe) até a pessoa mexer nele.
 */
function CorDoOutlet({
	dados,
	aoMudar,
}: {
	dados: DadosFilamentos;
	aoMudar: (cor: CorQueChegou | null) => void;
}) {
	const outlets = dados.tons.filter(t => t.natureza === "OUTLET");
	const [modo, setModo] = useState<"NOVA" | "EXISTENTE">("NOVA");
	const [grupoId, setGrupoId] = useState("");
	const [nome, setNome] = useState("");
	const [nomeMexido, setNomeMexido] = useState(false);
	const [hex, setHex] = useState("");
	const [tomId, setTomId] = useState("");

	const grupo = dados.grupos.find(g => g.grupo_id === grupoId);
	const hexOk = /^#[0-9A-Fa-f]{6}$/.test(hex);

	function avisar(prox: {
		modo?: typeof modo;
		grupoId?: string;
		nome?: string;
		hex?: string;
		tomId?: string;
	}) {
		const m = prox.modo ?? modo;
		if (m === "EXISTENTE") {
			const t = prox.tomId ?? tomId;
			aoMudar(t ? { tom_id: t } : null);
			return;
		}
		const g = prox.grupoId ?? grupoId;
		const n = (prox.nome ?? nome).trim();
		const h = prox.hex ?? hex;
		aoMudar(
			g && n
				? { nova: { grupo_id: g, nome: n, cor_hex: /^#[0-9A-Fa-f]{6}$/.test(h) ? h : null } }
				: null,
		);
	}

	function escolherGrupo(id: string) {
		setGrupoId(id);
		const g = dados.grupos.find(x => x.grupo_id === id);
		const proximoNome =
			!nomeMexido && g
				? nomeLivre(
						`${g.nome} outlet`,
						dados.tons.map(t => t.nome),
					)
				: nome;
		const proximoHex = hex || g?.cor_hex || "";
		setNome(proximoNome);
		setHex(proximoHex);
		avisar({ grupoId: id, nome: proximoNome, hex: proximoHex });
	}

	return (
		<div className="flex flex-col gap-3 rounded-nested border border-hairline p-3">
			<div>
				<p className="text-sm font-medium text-ink">Qual cor chegou?</p>
				<p className="mt-0.5 text-xs text-mid-gray">
					Ela entra como cor de outlet: não volta, fica fora da conta de compra e não
					aparece no site.
				</p>
			</div>

			{outlets.length > 0 && (
				<SegmentedControl
					label="Cor nova ou uma que já tenho"
					value={modo}
					onChange={m => {
						setModo(m);
						avisar({ modo: m });
					}}
					options={[
						{ value: "NOVA", label: "Cor nova" },
						{ value: "EXISTENTE", label: "Igual a uma que tenho" },
					]}
				/>
			)}

			{modo === "EXISTENTE" ? (
				<Combobox
					label="Cor de outlet"
					value={tomId}
					onChange={id => {
						setTomId(id);
						avisar({ tomId: id });
					}}
					options={outlets.map(t => ({
						value: t.tom_id,
						label: t.nome,
						sublabel: dados.grupos.find(g => g.grupo_id === t.grupo_id)?.nome ?? "",
					}))}
					searchPlaceholder="Buscar cor"
				/>
			) : (
				<>
					<Combobox
						label="De que cor é"
						value={grupoId}
						onChange={escolherGrupo}
						options={dados.grupos.map(g => ({ value: g.grupo_id, label: g.nome }))}
						hint="O grupo onde o rolo fica na prateleira: o laranja vai para Laranja."
					/>
					<Input
						label="Nome da cor"
						value={nome}
						onChange={e => {
							setNome(e.target.value);
							setNomeMexido(true);
							avisar({ nome: e.target.value });
						}}
						placeholder={grupo ? `${grupo.nome} outlet` : "Laranja outlet"}
					/>
					<div className="flex items-end gap-3">
						<Input
							label="Cor da amostra"
							value={hex}
							onChange={e => {
								setHex(e.target.value);
								avisar({ hex: e.target.value });
							}}
							placeholder="#F07820"
							className="flex-1"
						/>
						<input
							type="color"
							aria-label="Escolher a cor da amostra"
							value={hexOk ? hex : (grupo?.cor_hex ?? "#9AA0A6")}
							onChange={e => {
								setHex(e.target.value);
								avisar({ hex: e.target.value });
							}}
							className="h-10 w-14 cursor-pointer rounded-control border border-hairline bg-paper p-1"
						/>
					</div>
					<p className="-mt-1 text-xs text-mid-gray">
						Opcional. Ajuste para o tom que chegou de verdade: é a bolinha que aparece no
						rolo.
					</p>
				</>
			)}
		</div>
	);
}
