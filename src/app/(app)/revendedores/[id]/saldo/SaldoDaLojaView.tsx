"use client";

import { useState } from "react";
import Link from "next/link";
import {
	ArrowDownLeft,
	ArrowUpRight,
	CalendarClock,
	ClipboardCheck,
	PackagePlus,
	TriangleAlert,
} from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	EmptyState,
	Stat,
	type ColunaTabela,
} from "@/components/ui";
import { buttonClasses } from "@/components/ui/button-classes";
import { fmtBRL, fmtData, fmtQtd } from "@/lib/format";
import {
	avisoDeComissaoFixa,
	ROTULO_MOVIMENTO,
	ROTULO_VISITA,
	type SituacaoVisita,
	type TipoMovimento,
} from "@/modules/consignado";
import ModalMovimento, { type ProdutoParaMover } from "./ModalMovimento";
import type { LinhaDeSaldo, LinhaDoTempo } from "@/lib/queries/consignado";

/**
 * A página da loja.
 *
 * As cinco ações são **independentes e diretas**: nenhuma exige outra antes.
 * No modelo por envio, devolver uma peça obrigava a abrir o envio de onde ela
 * tinha vindo — e quando ela vinha de dois envios, não havia resposta.
 */

interface Props {
	readonly revendedorId: string;
	readonly nomeLoja: string;
	readonly saldos: readonly LinhaDeSaldo[];
	readonly parado: { aCusto: number; aVenda: number; pecas: number };
	readonly linhaDoTempo: readonly LinhaDoTempo[];
	readonly ultimaConferencia: { conferenciaId: string; data: string } | null;
	readonly proximaVisita: string | null;
	readonly situacaoVisita: SituacaoVisita;
	readonly saldoEmAberto: number;
	readonly temConferenciaInicial: boolean;
	readonly comissaoFixa: number;
	readonly produtosEmCasa: readonly ProdutoParaMover[];
	readonly hoje: string;
}

const CORES_SITUACAO: Record<SituacaoVisita, "success" | "warning" | "neutral"> = {
	EM_DIA: "success",
	HOJE: "warning",
	ATRASADA: "warning",
	SEM_AGENDA: "neutral",
};

export default function SaldoDaLojaView({
	revendedorId,
	nomeLoja,
	saldos,
	parado,
	linhaDoTempo,
	ultimaConferencia,
	proximaVisita,
	situacaoVisita,
	saldoEmAberto,
	temConferenciaInicial,
	comissaoFixa,
	produtosEmCasa,
	hoje,
}: Props) {
	const [modal, setModal] = useState<TipoMovimento | null>(null);

	/** O que está NA LOJA — é o universo de uma retirada ou de uma perda. */
	const produtosNaLoja: ProdutoParaMover[] = saldos.map(s => ({
		modeloId: s.modeloId,
		nome: s.nome,
		codigo: s.codigo,
		disponivel: s.saldo,
	}));

	const colunas: ColunaTabela<LinhaDeSaldo>[] = [
		{
			id: "produto",
			cabecalho: "Produto",
			ordenarPor: l => l.nome,
			celula: l => (
				<span className="flex flex-col">
					<span className="font-medium text-ink">{l.nome}</span>
					{l.codigo && <span className="text-xs text-mid-gray">{l.codigo}</span>}
				</span>
			),
		},
		{
			id: "saldo",
			cabecalho: "Na loja",
			alinhamento: "direita",
			ordenarPor: l => l.saldo,
			celula: l => (
				<span className={l.saldo < 0 ? "font-semibold text-warning" : "font-medium text-ink"}>
					{fmtQtd(l.saldo)}
				</span>
			),
		},
		{
			id: "preco",
			cabecalho: "Preço",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: l => l.preco ?? -1,
			celula: l =>
				l.preco === null ? (
					<span className="text-warning">sem preço</span>
				) : (
					fmtBRL(l.preco)
				),
		},
		{
			id: "total",
			cabecalho: "Parado aqui",
			alinhamento: "direita",
			ordenarPor: l => (l.preco ?? 0) * l.saldo,
			celula: l => fmtBRL((l.preco ?? 0) * Math.max(0, l.saldo)),
		},
	];

	const semPreco = saldos.filter(s => s.preco === null);

	/**
	 * Comissão percentual acompanha o desconto; a fixa não. Vender aqui mais
	 * barato que no catálogo, com comissão fixa, tira o desconto inteiro da
	 * sua parte — e é o jeito mais discreto de vender no prejuízo.
	 */
	const emPromocao = saldos.filter(
		s => s.preco !== null && s.precoGeral !== null && s.preco < s.precoGeral,
	);
	const avisoPromocao =
		emPromocao.length > 0
			? avisoDeComissaoFixa(emPromocao[0].precoGeral!, emPromocao[0].preco!, {
					modeloAcerto: "COMISSAO",
					comissaoFixa,
					comissaoPct: 0,
				})
			: null;

	return (
		<div className="flex flex-col gap-5">
			{/* ── O que importa saber antes de sair de casa ──────────────── */}
			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				<Stat rotulo="Peças na loja" valor={fmtQtd(parado.pecas)} tamanho="destaque" />
				<Stat
					rotulo="Valor parado"
					valor={fmtBRL(parado.aVenda)}
					nota={`${fmtBRL(parado.aCusto)} de custo`}
					tamanho="destaque"
				/>
				<Stat
					rotulo="Saldo em aberto"
					valor={fmtBRL(saldoEmAberto)}
					nota={saldoEmAberto > 0 ? "acertos pendentes" : "nada pendente"}
					tamanho="destaque"
				/>
				<Stat
					rotulo="Próxima visita"
					valor={proximaVisita ? fmtData(proximaVisita) : "—"}
					nota={
						<Badge variant={CORES_SITUACAO[situacaoVisita]}>
							{ROTULO_VISITA[situacaoVisita]}
						</Badge>
					}
					tamanho="destaque"
				/>
			</div>

			{!temConferenciaInicial && saldos.length > 0 && (
				<p className="flex items-start gap-2 rounded-nested bg-canvas px-4 py-3 text-sm text-ink">
					<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
					<span>
						Esta loja ainda não tem <strong className="font-medium">conferência inicial</strong>.
						Ela é o marco zero do saldo — sem ela, o primeiro acerto não tem com o que
						comparar.{" "}
						<Link
							href={`/revendedores/${revendedorId}/conferir?tipo=INICIAL`}
							className="font-medium text-accent underline underline-offset-2"
						>
							Fazer agora
						</Link>
						.
					</span>
				</p>
			)}

			{/* ── As cinco ações, todas independentes ─────────────────────── */}
			<div className="flex flex-wrap gap-2">
				<Link
					href={`/revendedores/${revendedorId}/conferir`}
					className={buttonClasses()}
				>
					<ClipboardCheck aria-hidden />
					Conferir
				</Link>
				<Button variant="outline" onClick={() => setModal("ENVIO")}>
					<PackagePlus aria-hidden />
					Enviar
				</Button>
				<Button variant="outline" onClick={() => setModal("REPOSICAO")}>
					<ArrowUpRight aria-hidden />
					Repor
				</Button>
				<Button variant="outline" onClick={() => setModal("RETIRADA")}>
					<ArrowDownLeft aria-hidden />
					Devolver ao estoque
				</Button>
				<Button variant="ghost" onClick={() => setModal("PERDA")}>
					<TriangleAlert aria-hidden />
					Registrar perda
				</Button>
			</div>

			{/* ── O que está na prateleira ─────────────────────────────────── */}
			<Card
				title="Na prateleira"
				description={
					ultimaConferencia ? (
						<>
							Última conferência em{" "}
							<Link
								href={`/revendedores/${revendedorId}/conferencias/${ultimaConferencia.conferenciaId}`}
								className="font-medium text-accent underline underline-offset-2"
							>
								{fmtData(ultimaConferencia.data)}
							</Link>
							.
						</>
					) : (
						"Nenhuma conferência ainda."
					)
				}
			>
				{saldos.length === 0 ? (
					<EmptyState
						titulo="Nada nesta loja"
						descricao={`${nomeLoja} ainda não recebeu produtos, ou já devolveu tudo.`}
						acao={
							<Button onClick={() => setModal("ENVIO")}>
								<PackagePlus aria-hidden />
								Enviar produtos
							</Button>
						}
					/>
				) : (
					<>
						<DataTable
							titulo={`Produtos na ${nomeLoja}`}
							colunas={colunas}
							linhas={saldos}
							chave={l => l.modeloId}
							rodape={linhas => (
								<>
									<td className="py-2.5 pr-2 pl-4 text-left font-medium text-ink sm:pl-5">
										Total
									</td>
									<td className="px-2 py-2.5 text-right font-semibold text-ink tabular-nums">
										{fmtQtd(linhas.reduce((s, l) => s + l.saldo, 0))}
									</td>
									<td className="hidden px-2 py-2.5 sm:table-cell" />
									<td className="py-2.5 pr-4 pl-2 text-right font-semibold text-ink tabular-nums sm:pr-5">
										{fmtBRL(parado.aVenda)}
									</td>
								</>
							)}
						/>
						{avisoPromocao && (
							<p className="mt-3 flex items-start gap-2 text-sm text-ink">
								<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
								<span>
									{emPromocao.length === 1
										? `${emPromocao[0].nome} está`
										: `${emPromocao.length} produtos estão`}{" "}
									mais barato aqui do que no catálogo. {avisoPromocao}
								</span>
							</p>
						)}

						{semPreco.length > 0 && (
							<p className="mt-3 text-sm text-ink/75">
								{semPreco.length === 1
									? "Um produto está sem preço vigente"
									: `${semPreco.length} produtos estão sem preço vigente`}{" "}
								e entrariam no acerto valendo zero. Defina em{" "}
								<Link
									href={`/revendedores/${revendedorId}/precos`}
									className="font-medium text-accent underline underline-offset-2"
								>
									Preços
								</Link>
								.
							</p>
						)}
					</>
				)}
			</Card>

			{/* ── Tudo o que já aconteceu aqui ─────────────────────────────── */}
			<Card
				title="Linha do tempo"
				description="Cada movimento desta loja, do mais recente ao mais antigo."
			>
				{linhaDoTempo.length === 0 ? (
					<EmptyState
						titulo="Sem movimentações"
						descricao="Envios, reposições, devoluções, vendas e perdas aparecem aqui."
						icone={<CalendarClock aria-hidden />}
					/>
				) : (
					<ol className="flex flex-col">
						{linhaDoTempo.map(m => (
							<li
								key={m.movimentoId}
								className="flex items-baseline justify-between gap-3 border-b border-hairline py-2.5 text-sm last:border-0"
							>
								<span className="flex min-w-0 flex-col">
									<span className="flex flex-wrap items-baseline gap-x-2">
										<span className="font-medium text-ink">
											{ROTULO_MOVIMENTO[m.tipo]}
										</span>
										<span className="truncate text-ink/75">{m.modeloNome}</span>
									</span>
									{m.motivo && (
										<span className="text-xs text-mid-gray">{m.motivo}</span>
									)}
								</span>
								<span className="flex shrink-0 items-baseline gap-3 tabular-nums">
									{m.conferenciaId && m.tipo === "VENDA" && (
										<Link
											href={`/revendedores/${revendedorId}/conferencias/${m.conferenciaId}`}
											className="text-xs text-accent underline underline-offset-2"
										>
											ver acerto
										</Link>
									)}
									<span
										className={
											m.delta > 0 ? "font-medium text-ink" : "font-medium text-mid-gray"
										}
									>
										{m.delta > 0 ? "+" : ""}
										{fmtQtd(m.delta)}
									</span>
									<span className="text-xs text-mid-gray">{fmtData(m.data)}</span>
								</span>
							</li>
						))}
					</ol>
				)}
			</Card>

			{modal && (
				<ModalMovimento
					open
					onClose={() => setModal(null)}
					revendedorId={revendedorId}
					tipo={modal}
					produtos={
						modal === "ENVIO" || modal === "REPOSICAO" ? produtosEmCasa : produtosNaLoja
					}
					hoje={hoje}
				/>
			)}
		</div>
	);
}
