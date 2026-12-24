"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, TriangleAlert, WifiOff } from "lucide-react";
import { Button, Card, Input, SegmentedControl, Stat, useToast } from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { fmtBRL, fmtQtd, parseNum } from "@/lib/format";
import {
	conferirContagem,
	conferirSaldoInicial,
	MENSAGEM_PROBLEMA,
	type LinhaContagem,
} from "@/modules/consignado";
import { fecharConferencia } from "../saldo/actions";
import type { LinhaParaContar } from "@/lib/queries/consignado";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Contar a prateleira.
 *
 * Hoje a contagem leva três passos: vídeo na loja, contagem em casa num bloco
 * de notas para validar, e só depois o sistema. Esta tela existe para cortar
 * o bloco de notas: conta-se direto aqui, com o saldo esperado já preenchido,
 * corrigindo só o que mudou.
 *
 * Sem foto de produto, de propósito: a lista precisa caber na tela de um
 * celular segurado com uma mão só, e a miniatura empurraria metade dos
 * produtos para baixo da dobra.
 *
 * Os vendidos aparecem enquanto se digita, pelo MESMO módulo que o servidor
 * usa para fechar — a tela nunca mostra um número que o servidor recusaria.
 *
 * A contagem é guardada no navegador a cada tecla. Perder o sinal no porão de
 * uma loja não pode apagar meia hora de trabalho; o fechamento continua sendo
 * um ato do usuário, quando a conexão volta. Nada é reenviado sozinho: uma
 * conferência repetida lançaria venda em duplicidade e cobraria o parceiro
 * duas vezes.
 */

interface Props {
	readonly revendedorId: string;
	readonly nomeLoja: string;
	readonly linhas: readonly LinhaParaContar[];
	readonly data: string;
	readonly tipoInicial: "INICIAL" | "PRESENCIAL" | "REMOTA";
	readonly ehPrimeira: boolean;
	/** Os clientes pagam a você? Só então a comparação com Pix faz sentido. */
	readonly recebeDoCliente: boolean;
}

interface EstadoLinha {
	contada: string;
	perda: string;
	motivo: string;
}

/** Uma gaveta por loja e por data: duas visitas não se sobrescrevem. */
function chaveLocal(revendedorId: string, data: string) {
	return `contagem:${revendedorId}:${data}`;
}

function lerSalvo(chave: string): Record<string, EstadoLinha> | null {
	try {
		const bruto = localStorage.getItem(chave);
		return bruto ? (JSON.parse(bruto) as Record<string, EstadoLinha>) : null;
	} catch {
		return null;
	}
}

const TIPOS = [
	{ value: "PRESENCIAL" as const, label: "Na loja" },
	{ value: "REMOTA" as const, label: "O lojista informou" },
];

export default function TelaDeContagem({
	revendedorId,
	nomeLoja,
	linhas,
	data: dataInicial,
	tipoInicial,
	ehPrimeira,
	recebeDoCliente,
}: Props) {
	const { showToast } = useToast();
	const router = useRouter();

	const [estado, setEstado] = useState<Record<string, EstadoLinha>>(() =>
		Object.fromEntries(
			linhas.map(l => [
				l.modeloId,
				// Começa no saldo esperado: corrige-se só o que mudou.
				{ contada: String(l.saldoEsperado), perda: "0", motivo: "" },
			]),
		),
	);
	const [data, setData] = useState(dataInicial);
	const [tipo, setTipo] = useState<"INICIAL" | "PRESENCIAL" | "REMOTA">(tipoInicial);
	const [observacao, setObservacao] = useState("");
	const [pixRecebido, setPixRecebido] = useState("");
	const [salvando, setSalvando] = useState(false);
	const [mostrarPerda, setMostrarPerda] = useState(false);
	const [offline, setOffline] = useState(false);
	const [restaurada, setRestaurada] = useState(false);

	const chave = chaveLocal(revendedorId, data);

	/**
	 * Restaura a contagem desta loja nesta data, se houver.
	 *
	 * Roda depois da hidratação, e não no `useState` inicial, porque o
	 * servidor não tem `localStorage`: ler lá causaria divergência de
	 * hidratação e o React descartaria a árvore inteira.
	 */
	useEffect(() => {
		const salvo = lerSalvo(chave);
		if (salvo && Object.keys(salvo).length > 0) {
			setEstado(prev => ({ ...prev, ...salvo }));
			setRestaurada(true);
		}
	}, [chave]);

	useEffect(() => {
		try {
			localStorage.setItem(chave, JSON.stringify(estado));
		} catch {
			// Armazenamento cheio ou bloqueado: a contagem só não sobrevive
			// a um recarregamento. Não é motivo para interromper a visita.
		}
	}, [chave, estado]);

	useEffect(() => {
		const atualizar = () => setOffline(!navigator.onLine);
		atualizar();
		globalThis.addEventListener("online", atualizar);
		globalThis.addEventListener("offline", atualizar);
		return () => {
			globalThis.removeEventListener("online", atualizar);
			globalThis.removeEventListener("offline", atualizar);
		};
	}, []);

	const contagem: LinhaContagem[] = useMemo(
		() =>
			linhas.map(l => ({
				modeloId: l.modeloId,
				saldoEsperado: l.saldoEsperado,
				qtdContada: Number(estado[l.modeloId]?.contada ?? 0) || 0,
				qtdPerda: Number(estado[l.modeloId]?.perda ?? 0) || 0,
				motivoPerda: estado[l.modeloId]?.motivo ?? "",
				precoUnitario: l.preco,
			})),
		[linhas, estado],
	);

	const resultado = useMemo(() => conferirContagem(contagem), [contagem]);
	const inicial = useMemo(() => conferirSaldoInicial(contagem), [contagem]);
	/**
	 * A INICIAL nao descobre venda: ela declara o que ja estava la. Usar a
	 * regra normal daria `vendidos = 0 - contado` e travaria tudo.
	 */
	const podeFechar = ehPrimeira ? inicial.podeFechar : resultado.podeFechar;
	const porModelo = useMemo(
		() => new Map(resultado.linhas.map(l => [l.modeloId, l])),
		[resultado],
	);

	function ajustar(modeloId: string, campo: "contada" | "perda", passo: number) {
		setEstado(prev => {
			const atual = prev[modeloId] ?? { contada: "0", perda: "0", motivo: "" };
			const valor = Math.max(0, (Number(atual[campo]) || 0) + passo);
			return { ...prev, [modeloId]: { ...atual, [campo]: String(valor) } };
		});
	}

	function definir(modeloId: string, campo: keyof EstadoLinha, valor: string) {
		setEstado(prev => ({
			...prev,
			[modeloId]: { ...(prev[modeloId] ?? { contada: "0", perda: "0", motivo: "" }), [campo]: valor },
		}));
	}

	async function fechar() {
		if (!podeFechar) {
			showToast(
				ehPrimeira
					? "Informe a quantidade de ao menos um produto"
					: "Revise as linhas marcadas antes de fechar",
				"error",
			);
			return;
		}
		setSalvando(true);
		try {
			const r = await fecharConferencia({
				revendedorId,
				data,
				tipo: ehPrimeira ? "INICIAL" : tipo,
				observacao: observacao.trim() || undefined,
				pixRecebido:
					recebeDoCliente && pixRecebido.trim() ? Math.max(0, parseNum(pixRecebido)) : null,
				linhas: contagem.map(l => ({
					modeloId: l.modeloId,
					qtdContada: l.qtdContada,
					qtdPerda: l.qtdPerda,
					motivoPerda: l.motivoPerda?.trim() || undefined,
				})),
			});
			showToast(
				ehPrimeira
					? `Saldo de partida de ${nomeLoja} registrado.`
					: r.vocePaga
						? `Conferência fechada. Você deve ${fmtBRL(r.valorDoAcerto)} a ${nomeLoja}.`
						: `Conferência fechada. ${nomeLoja} deve ${fmtBRL(r.valorDoAcerto)} a você.`,
				"success",
			);
			try {
				localStorage.removeItem(chave);
			} catch {
				/* a gaveta expira sozinha na próxima visita */
			}
			router.push(`/revendedores/${revendedorId}/saldo`);
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Não foi possível fechar a conferência"),
				"error",
			);
		} finally {
			setSalvando(false);
		}
	}

	if (linhas.length === 0) {
		return (
			<Card title="Nada para contar">
				<p className="text-sm text-ink/75">
					{ehPrimeira
						? "Não há produtos no catálogo ainda. Cadastre os produtos antes de declarar o saldo desta loja."
						: "Não há produtos nesta loja na data escolhida. Registre um envio antes de conferir."}
				</p>
			</Card>
		);
	}

	return (
		<div className="flex flex-col gap-5">
			{offline && (
				<p className="flex items-start gap-2 rounded-nested bg-canvas px-4 py-3 text-sm text-ink">
					<WifiOff className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
					<span>
						Sem conexão. Pode continuar contando — tudo fica guardado neste aparelho.
						O fechamento espera o sinal voltar.
					</span>
				</p>
			)}

			{restaurada && (
				<p className="rounded-nested bg-canvas px-4 py-3 text-sm text-ink">
					Recuperamos a contagem que você tinha começado nesta loja.
				</p>
			)}

			<Card>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Input
						label="Data da visita"
						type="date"
						hint="O saldo esperado é o do livro nesta data."
						value={data}
						onChange={e => setData(e.target.value)}
					/>
					{!ehPrimeira && (
						<div className="sm:col-span-2">
							<span className={`${LABEL} mb-1.5 block`}>Como foi a contagem</span>
							<SegmentedControl
								label="Como foi a contagem"
								value={tipo === "INICIAL" ? "PRESENCIAL" : tipo}
								onChange={v => setTipo(v)}
								options={TIPOS}
							/>
						</div>
					)}
				</div>

				{ehPrimeira && (
					<p className="mt-4 rounded-nested bg-canvas px-4 py-3 text-sm text-ink">
						Esta é a <strong className="font-medium">conferência inicial</strong> de{" "}
						{nomeLoja}: ela declara o que já está na prateleira e não gera venda nem
						acerto. A lista traz o catálogo inteiro — preencha só o que estiver lá.
					</p>
				)}
			</Card>

			{/* ── A contagem ───────────────────────────────────────────────── */}
			<Card
				title="Contagem"
				description={
					ehPrimeira
						? "Conte o que está na prateleira hoje. O que não estiver, deixe em zero."
						: "Já vem com o saldo esperado. Corrija só o que mudou."
				}
				action={
					ehPrimeira ? undefined : (
						<Button variant="ghost" size="sm" onClick={() => setMostrarPerda(v => !v)}>
							{mostrarPerda ? "Esconder perdas" : "Registrar perda"}
						</Button>
					)
				}
			>
				<ul className="flex flex-col gap-1">
					{linhas.map(l => {
						const conferida = porModelo.get(l.modeloId);
						const temProblema = conferida?.problema != null;
						const est = estado[l.modeloId] ?? { contada: "0", perda: "0", motivo: "" };

						return (
							<li
								key={l.modeloId}
								className={`rounded-nested border px-3 py-3 ${
									temProblema && !ehPrimeira
										? "border-warning/60 bg-canvas"
										: "border-transparent"
								}`}
							>
								<div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
									<div className="min-w-0 flex-1">
										<p className="font-medium text-ink">{l.nome}</p>
										<p className="text-xs text-mid-gray">
											{l.codigo ? `${l.codigo} · ` : ""}
											esperado {fmtQtd(l.saldoEsperado)}
											{l.preco !== null ? ` · ${fmtBRL(l.preco)}` : " · sem preço"}
										</p>
									</div>

									{/* Alvos grandes: isto é usado de pé, com uma mão. */}
									<div className="flex items-center gap-2">
										<BotaoPasso
											rotulo={`Menos um de ${l.nome}`}
											onClick={() => ajustar(l.modeloId, "contada", -1)}
										>
											<Minus className="size-5" aria-hidden />
										</BotaoPasso>
										<input
											aria-label={`Contagem de ${l.nome}`}
											type="number"
											inputMode="numeric"
											value={est.contada}
											onChange={e => definir(l.modeloId, "contada", e.target.value)}
											className="h-12 w-20 rounded-control border border-hairline bg-paper text-center text-lg font-semibold text-ink tabular-nums outline-none focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
										/>
										<BotaoPasso
											rotulo={`Mais um de ${l.nome}`}
											onClick={() => ajustar(l.modeloId, "contada", 1)}
										>
											<Plus className="size-5" aria-hidden />
										</BotaoPasso>
									</div>

									{!ehPrimeira && (
										<p className="w-28 shrink-0 text-right text-sm tabular-nums">
											<span className="block text-xs text-mid-gray">vendidas</span>
											<span
												className={
													conferida && conferida.qtdVendida < 0
														? "font-semibold text-warning"
														: "font-semibold text-ink"
												}
											>
												{fmtQtd(conferida?.qtdVendida ?? 0)}
											</span>
										</p>
									)}
								</div>

								{mostrarPerda && !ehPrimeira && (
									<div className="mt-3 grid grid-cols-[6rem_minmax(0,1fr)] gap-2 border-t border-hairline pt-3">
										<Input
											aria-label={`Perdas de ${l.nome}`}
											type="number"
											suffix="perda"
											value={est.perda}
											onChange={e => definir(l.modeloId, "perda", e.target.value)}
										/>
										<Input
											aria-label={`Motivo da perda de ${l.nome}`}
											placeholder="Motivo (quebrou, sumiu…)"
											value={est.motivo}
											onChange={e => definir(l.modeloId, "motivo", e.target.value)}
										/>
									</div>
								)}

								{temProblema && !ehPrimeira && (
									<p className="mt-2 flex items-start gap-2 text-sm text-ink">
										<TriangleAlert
											className="mt-0.5 size-4 shrink-0 text-warning"
											aria-hidden
										/>
										{MENSAGEM_PROBLEMA[conferida!.problema!]}
									</p>
								)}
							</li>
						);
					})}
				</ul>
			</Card>

			{/* ── O que a conferência fecha ────────────────────────────────── */}
			<Card title={ehPrimeira ? "Saldo de partida" : "Resultado"}>
				{ehPrimeira ? (
					<div className="grid grid-cols-2 gap-3">
						<Stat rotulo="Peças na loja" valor={fmtQtd(inicial.totalContado)} tamanho="destaque" />
						<Stat
							rotulo="Valor na prateleira"
							valor={fmtBRL(inicial.valorNaPrateleira)}
							tamanho="destaque"
						/>
					</div>
				) : (
					<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
						<Stat rotulo="Contadas" valor={fmtQtd(resultado.totalContado)} />
						<Stat rotulo="Vendidas" valor={fmtQtd(resultado.totalVendido)} tamanho="destaque" />
						<Stat rotulo="Perdas" valor={fmtQtd(resultado.totalPerda)} />
						<Stat rotulo="Valor vendido" valor={fmtBRL(resultado.valorBruto)} tamanho="destaque" />
					</div>
				)}

				<div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
					<Input
						label="Observação da visita"
						value={observacao}
						onChange={e => setObservacao(e.target.value)}
					/>
					{recebeDoCliente && !ehPrimeira && (
						<Input
							label="Pix recebidos desta loja no período"
							type="number"
							step="0.01"
							suffix="R$"
							hint="Opcional. O relatório compara com o que foi vendido."
							value={pixRecebido}
							onChange={e => setPixRecebido(e.target.value)}
						/>
					)}
				</div>

				{recebeDoCliente && !ehPrimeira && pixRecebido.trim() && resultado.valorBruto > 0 && (
					<p className="mt-2 text-sm text-ink/75">
						{Math.abs(resultado.valorBruto - parseNum(pixRecebido)) < 0.01 ? (
							"Bateu com o que foi vendido."
						) : (
							<>
								Diferença de{" "}
								<strong className="font-medium text-ink">
									{fmtBRL(Math.abs(resultado.valorBruto - parseNum(pixRecebido)))}
								</strong>{" "}
								{resultado.valorBruto > parseNum(pixRecebido)
									? "— vendeu mais do que entrou em Pix. Pode ter venda paga em dinheiro na loja."
									: "— entrou mais Pix do que a conferência explica."}
							</>
						)}
					</p>
				)}

				{resultado.problemas.length > 0 && !ehPrimeira && (
					<p className="mt-4 flex items-start gap-2 text-sm text-ink">
						<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
						<span>
							{resultado.problemas.length === 1
								? "Uma linha precisa de revisão"
								: `${resultado.problemas.length} linhas precisam de revisão`}{" "}
							antes de fechar. Contagem maior do que o esperado quase sempre quer dizer
							que faltou lançar um envio.
						</span>
					</p>
				)}

				<Button
					className="mt-4 w-full sm:w-auto"
					loading={salvando}
					disabled={!podeFechar || offline}
					onClick={fechar}
				>
					<Check aria-hidden />
					{offline
						? "Fechar quando o sinal voltar"
						: ehPrimeira
							? "Registrar o saldo de partida"
							: "Fechar conferência e gerar o acerto"}
				</Button>
			</Card>
		</div>
	);
}

function BotaoPasso({
	rotulo,
	onClick,
	children,
}: {
	rotulo: string;
	onClick: () => void;
	children: React.ReactNode;
}) {
	return (
		<button
			type="button"
			aria-label={rotulo}
			onClick={onClick}
			className="grid size-12 cursor-pointer place-items-center rounded-control border border-hairline text-ink transition-colors duration-150 outline-none hover:bg-canvas focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
		>
			{children}
		</button>
	);
}
