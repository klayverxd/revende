"use client";

import { useMemo, useState, useTransition } from "react";
import { ShoppingCart } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	Chip,
	DataTable,
	Stat,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtData } from "@/lib/format";
import type { DadosFilamentos } from "@/lib/queries/filamentos";
import {
	resumoOutlet,
	resumoPorCor,
	ROTULO_SITUACAO_COR,
	SITUACOES_COR,
	type LinhaDeCor,
	type SituacaoCor,
} from "@/modules/filamento/estoque";
import { salvarCompra, type EntradaCompra } from "../actions";
import ModalCompra from "../ModalCompra";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * O que comprar, por cor.
 *
 * Esta tela existe por um motivo bem concreto: para decidir uma compra era
 * preciso abrir **duas abas** — o estoque, que mostra o que está na
 * prateleira, e as compras, que mostram o que vem a caminho. A decisão é a
 * soma das duas, e soma feita de cabeça entre duas abas é soma errada.
 *
 * Aqui cada linha é uma cor (dentro de um tipo), com a prateleira e o que vem
 * lado a lado, e o botão que fecha o assunto.
 *
 * A pergunta é diferente da do estoque, e por isso a tela é outra: lá se
 * procura **um rolo** para pôr na impressora, e o formato certo é o cartão
 * com as ações do rolo. Aqui se comparam **cores** entre si, e o formato
 * certo é a tabela.
 */

const CORES: Record<SituacaoCor, "danger" | "info" | "success"> = {
	COMPRAR: "danger",
	PEDIDO: "info",
	OK: "success",
};

const HOJE = () => new Date().toISOString().slice(0, 10);

export default function ComprarView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();
	const [filtroTipo, setFiltroTipo] = useState<string | null>(null);
	const [filtroSituacao, setFiltroSituacao] = useState<SituacaoCor | null>(null);
	const [comprando, setComprando] = useState<EntradaCompra | null>(null);

	const todas = useMemo(
		() =>
			resumoPorCor(
				dados.rolos.filter(r => r.status === "ATIVO"),
				dados.compras.map(c => ({
					tipo: c.tipo,
					tipoOrdem: c.tipoOrdem,
					grupo: c.grupo,
					grupoOrdem: c.grupoOrdem,
					fundo: c.fundo,
					status: c.status,
					rolos: c.rolos,
					gramasPorRolo: c.gramas_por_rolo,
					previsao: c.previsao,
					outlet: c.outlet,
				})),
				dados.limites,
			),
		[dados.rolos, dados.compras, dados.limites],
	);

	/** As cores que não voltam: fora da conta acima, e nunca pedem compra. */
	const outlet = useMemo(
		() =>
			resumoOutlet(
				dados.rolos.filter(r => r.status === "ATIVO" && r.outlet),
				dados.compras
					.filter(c => c.outlet)
					.map(c => ({ status: c.status, rolos: c.rolos, gramasPorRolo: c.gramas_por_rolo })),
			),
		[dados.rolos, dados.compras],
	);

	const contagem = useMemo(() => {
		const c: Record<SituacaoCor, number> = { COMPRAR: 0, PEDIDO: 0, OK: 0 };
		for (const l of todas) c[l.situacao] += 1;
		return c;
	}, [todas]);

	const linhas = useMemo(
		() =>
			todas.filter(
				l =>
					(filtroTipo === null || l.tipo === filtroTipo) &&
					(filtroSituacao === null || l.situacao === filtroSituacao),
			),
		[todas, filtroTipo, filtroSituacao],
	);

	/**
	 * Abre a compra já com o tipo certo. O tom fica em branco de propósito: a
	 * linha é um **grupo de cor** ("Vermelho"), e a compra é de um tom
	 * ("Vermelho bordô") — escolher um por você poria a cor errada no carrinho.
	 */
	function comprar(l: LinhaDeCor) {
		const tipo = dados.tipos.find(t => t.nome === l.tipo);
		setComprando({
			tipo_id: tipo?.tipo_id ?? dados.tipos[0]?.tipo_id ?? "",
			tom_id: "",
			marca_id: "",
			rolos: 1,
			gramas_por_rolo: 1000,
			data_compra: HOJE(),
			previsao: null,
			loja: null,
			valor_pago: null,
			status: "COMPRADO",
		} as EntradaCompra);
	}

	function rodar(acao: () => Promise<void>, sucesso: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(sucesso, "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Não foi possível salvar"), "error");
			}
		});
	}

	const colunas: ColunaTabela<LinhaDeCor>[] = [
		{
			id: "cor",
			cabecalho: "Cor",
			ordenarPor: l => `${l.tipo} ${l.grupo}`,
			celula: l => (
				<span className="flex items-center gap-2.5">
					<span
						aria-hidden
						className="size-5 shrink-0 rounded-sm border border-hairline"
						style={{ background: l.fundo }}
					/>
					<span className="min-w-0">
						<span className="block font-medium text-ink">{l.grupo}</span>
						{/*
						 * No celular não cabem seis colunas. Tipo e situação descem
						 * para cá: "Vermelho" sozinho não identifica o filamento, e
						 * a cor do número nunca pode ser o único sinal de que falta.
						 */}
						<span className="flex items-center gap-1.5 text-xs text-mid-gray sm:hidden">
							{l.tipo}
							<Badge variant={CORES[l.situacao]} dot>
								{ROTULO_SITUACAO_COR[l.situacao]}
							</Badge>
						</span>
					</span>
				</span>
			),
		},
		{
			id: "tipo",
			cabecalho: "Tipo",
			soDesktop: true,
			ordenarPor: l => l.tipo,
			celula: l => <span className="text-mid-gray">{l.tipo}</span>,
		},
		{
			id: "situacao",
			cabecalho: "Situação",
			soDesktop: true,
			ordenarPor: l => SITUACOES_COR.indexOf(l.situacao),
			celula: l => (
				<Badge variant={CORES[l.situacao]} dot>
					{ROTULO_SITUACAO_COR[l.situacao]}
				</Badge>
			),
		},
		{
			id: "rolos",
			cabecalho: "Rolos",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: l => l.rolos,
			celula: l => (l.rolos === 0 ? <span className="text-mid-gray">—</span> : l.rolos),
		},
		{
			id: "gramas",
			// A 375px "Na prateleira" quebra em duas linhas e empurra a tabela
			// para fora do cartão. O rótulo curto diz a mesma coisa no celular.
			cabecalho: (
				<>
					<span className="sm:hidden">Tenho</span>
					<span className="hidden sm:inline">Na prateleira</span>
				</>
			),
			alinhamento: "direita",
			ordenarPor: l => l.gramas,
			celula: l => (
				<span className="block whitespace-nowrap">
					<span className={l.situacao === "COMPRAR" ? "font-semibold text-danger" : ""}>
						{l.gramas.toLocaleString("pt-BR")} g
					</span>
					{/*
					 * No celular "A caminho" não cabe como coluna — e é a metade da
					 * conta que obrigava a abrir a outra aba. Então ela desce para
					 * debaixo da prateleira, que é onde a soma acontece na cabeça.
					 */}
					{l.gramasACaminho > 0 && (
						<span className="block whitespace-nowrap text-xs text-accent sm:hidden">
							+{l.gramasACaminho.toLocaleString("pt-BR")} g a caminho
						</span>
					)}
				</span>
			),
		},
		{
			id: "caminho",
			cabecalho: "A caminho",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: l => l.gramasACaminho,
			celula: l =>
				l.gramasACaminho === 0 ? (
					<span className="text-mid-gray">—</span>
				) : (
					<span>
						{l.gramasACaminho.toLocaleString("pt-BR")} g
						<span className="ml-1 text-mid-gray">
							({l.rolosACaminho} {l.rolosACaminho === 1 ? "rolo" : "rolos"})
						</span>
					</span>
				),
		},
		{
			id: "previsao",
			cabecalho: "Chega em",
			soDesktop: true,
			ordenarPor: l => l.previsao,
			celula: l =>
				l.previsao ? (
					fmtData(l.previsao)
				) : (
					<span className="text-mid-gray">{l.gramasACaminho > 0 ? "sem data" : "—"}</span>
				),
		},
		{
			id: "total",
			cabecalho: "Total",
			alinhamento: "direita",
			// Soma das duas colunas anteriores: no celular ela é a primeira a sair.
			soDesktop: true,
			ordenarPor: l => l.total,
			celula: l => (
				<span className="font-semibold text-ink">{l.total.toLocaleString("pt-BR")} g</span>
			),
		},
		{
			id: "acao",
			cabecalho: "",
			larguraClasse: "w-12 sm:w-28",
			celula: l => (
				<Button
					variant="outline"
					size="sm"
					className="min-h-10 sm:min-h-0"
					disabled={ocupado}
					aria-label={`Registrar compra de ${l.tipo} ${l.grupo}`}
					onClick={() => comprar(l)}
				>
					<ShoppingCart aria-hidden />
					<span className="hidden sm:inline">Comprar</span>
				</Button>
			),
		},
	];

	const faltando = contagem.COMPRAR;

	return (
		<>
			<div className="grid gap-4 sm:grid-cols-3">
				<Stat
					rotulo="Precisam de compra"
					valor={String(contagem.COMPRAR)}
					nota={`abaixo de ${dados.limites.compra.toLocaleString("pt-BR")} g na prateleira`}
				/>
				<Stat
					rotulo="Já pedidas"
					valor={String(contagem.PEDIDO)}
					nota="faltam, mas já vêm a caminho"
				/>
				<Stat rotulo="Com estoque" valor={String(contagem.OK)} nota="nada a fazer" />
			</div>

			<Card title="Por cor">
				{/*
				 * Os chips ficam no corpo, não na `action` do Card: a 375px eles
				 * entram embaixo do título e o empurram, e "Por cor" chegava a
				 * quebrar no meio da palavra.
				 */}
				<div className="flex flex-col gap-4">
					<div className="flex flex-wrap items-center gap-1">
						<Chip ativo={filtroSituacao === null} aoClicar={() => setFiltroSituacao(null)}>
							Tudo
						</Chip>
						{SITUACOES_COR.map(s => (
							<Chip
								key={s}
								ativo={filtroSituacao === s}
								aoClicar={() => setFiltroSituacao(filtroSituacao === s ? null : s)}
							>
								{ROTULO_SITUACAO_COR[s]} ({contagem[s]})
							</Chip>
						))}
					</div>

					{dados.tipos.length > 1 && (
						<div className="flex flex-wrap items-center gap-1">
							<Chip ativo={filtroTipo === null} aoClicar={() => setFiltroTipo(null)}>
								Todos os tipos
							</Chip>
							{dados.tipos.map(t => (
								<Chip
									key={t.tipo_id}
									ativo={filtroTipo === t.nome}
									aoClicar={() => setFiltroTipo(filtroTipo === t.nome ? null : t.nome)}
								>
									{t.nome}
								</Chip>
							))}
						</div>
					)}

					<DataTable
						titulo="Filamento por cor, com o que está na prateleira e o que vem a caminho"
						colunas={colunas}
						linhas={linhas}
						chave={l => l.chave}
						vazio={
							todas.length === 0
								? "Nenhum rolo e nenhuma compra ainda. Cadastre os rolos no Estoque."
								: "Nenhuma cor nesse filtro."
						}
						rodape={ls => (
							<>
								<td className="px-3 py-2 text-mid-gray" colSpan={4}>
									{ls.length} {ls.length === 1 ? "cor" : "cores"}
									{faltando > 0 && filtroSituacao === null && (
										<> · {faltando} precisando de compra</>
									)}
								</td>
								<td className="px-3 py-2 text-right font-semibold tabular-nums">
									{ls.reduce((s, l) => s + l.gramas, 0).toLocaleString("pt-BR")} g
								</td>
								<td className="hidden px-3 py-2 text-right font-semibold tabular-nums sm:table-cell">
									{ls.reduce((s, l) => s + l.gramasACaminho, 0).toLocaleString("pt-BR")} g
								</td>
								<td className="hidden px-3 py-2 sm:table-cell" />
								<td className="hidden px-3 py-2 text-right font-semibold tabular-nums sm:table-cell">
									{ls.reduce((s, l) => s + l.total, 0).toLocaleString("pt-BR")} g
								</td>
								<td className="px-3 py-2" />
							</>
						)}
					/>
				</div>
			</Card>

			{dados.temNatureza && (
				<Card
					title="Cores que não voltam"
					description="Outlet é a sobra da troca de cor na fábrica. Não entra na conta acima porque essa cor não se compra de novo: quando acabar, acabou."
					action={
						<Button
							variant="outline"
							disabled={ocupado || dados.marcas.length === 0}
							onClick={() =>
								setComprando({
									tipo_id: dados.tipos[0]?.tipo_id ?? "",
									tom_id: null,
									outlet: true,
									marca_id: "",
									rolos: 1,
									gramas_por_rolo: 1000,
									data_compra: HOJE(),
									previsao: null,
									loja: null,
									valor_pago: null,
									status: "COMPRADO",
								})
							}
						>
							<ShoppingCart aria-hidden /> Comprar outlet
						</Button>
					}
				>
					{outlet.rolos.length === 0 && outlet.rolosACaminho === 0 ? (
						<p className="text-sm text-mid-gray">Nenhum rolo de outlet na prateleira.</p>
					) : (
						<div className="flex flex-col gap-3">
							{outlet.rolos.length > 0 && (
								<ul className="flex flex-col">
									{outlet.rolos.map(r => (
										<li
											key={r.rolo_id}
											className="flex items-center gap-3 border-b border-hairline py-2 last:border-0"
										>
											<span
												aria-hidden
												className="size-6 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
												style={{ background: r.fundo }}
											/>
											<span className="min-w-0 flex-1">
												<span className="block truncate font-medium text-ink">
													<span className="tabular-nums">{r.numero}</span> · {r.tom}
												</span>
												<span className="block truncate text-xs text-mid-gray">
													{r.tipo} · {r.marca}
												</span>
											</span>
											<span className="shrink-0 font-medium text-ink tabular-nums">
												{r.gramas.toLocaleString("pt-BR")} g
											</span>
										</li>
									))}
								</ul>
							)}
							<p className="text-sm text-mid-gray">
								{outlet.rolos.length > 0 && (
									<>
										{outlet.rolos.length} {outlet.rolos.length === 1 ? "rolo" : "rolos"},{" "}
										{outlet.gramas.toLocaleString("pt-BR")} g na prateleira
									</>
								)}
								{outlet.rolos.length > 0 && outlet.rolosACaminho > 0 && " · "}
								{outlet.rolosACaminho > 0 && (
									<>
										{outlet.rolosACaminho} a caminho, a cor se descobre quando chegar
									</>
								)}
							</p>
						</div>
					)}
				</Card>
			)}

			{comprando && (
				<ModalCompra
					valor={comprando}
					dados={dados}
					ocupado={ocupado}
					aoFechar={() => setComprando(null)}
					aoSalvar={v =>
						rodar(async () => {
							await salvarCompra(v);
							setComprando(null);
						}, "Compra registrada")
					}
				/>
			)}
		</>
	);
}
