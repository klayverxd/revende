import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { fmtBRL, fmtData, fmtDataHora, fmtQtd } from "@/lib/format";
import { validarToken } from "@/lib/tokens";
import {
	ROTULO_MOVIMENTO,
	saldoPorModelo,
	type Movimento,
	type TipoMovimento,
} from "@/modules/consignado";

/**
 * Superfície de papel sem padding próprio: as listas desta tela desenham o
 * próprio espaçamento por linha, e o `Card` do sistema traz padding fixo.
 */
const PAPEL = "overflow-hidden rounded-card border border-hairline bg-paper shadow-card";

/**
 * Fora do índice, dito aqui também.
 *
 * O layout raiz já marca o sistema inteiro como `noindex`, e o `next.config`
 * repete em cabeçalho. Esta página ganha a sua própria declaração porque é a
 * única do sistema que responde SEM SESSÃO carregando dado financeiro de uma
 * loja: o endereço é a credencial. Basta o link do lojista cair num grupo
 * público, num encurtador ou numa extensão que reporta a URL visitada para
 * um robô chegar aqui.
 *
 * `nocache` pede que o buscador não guarde uma cópia — num extrato, a cópia
 * em cache sobrevive à revogação do token.
 */
export const metadata: Metadata = {
	robots: { index: false, follow: false, nocache: true },
};

interface Props {
	readonly params: Promise<{ token: string }>;
}

/**
 * Extrato público do revendedor, endereçado por token.
 *
 * Esta página roda para visitante anônimo, então usa o client de service
 * role — que ignora o RLS. Por isso o endereçamento é por `extrato_token` e
 * não por `revendedor_id`: a versão anterior aceitava o UUID da linha na
 * URL, o que deixava qualquer pessoa ler o extrato de qualquer revendedor de
 * qualquer workspace.
 *
 * Regras que sustentam a segurança daqui:
 *  - o token é validado como UUID ANTES de tocar o banco;
 *  - a busca é por token + extrato_ativo, nunca por id vindo da URL;
 *  - falha sempre em notFound(), nunca em redirect — um redirect para /login
 *    já contaria como confirmação de que o token existe;
 *  - todas as consultas seguintes usam o revendedor_id RESOLVIDO do token.
 */
export default async function RevendedorExtrato({ params }: Props) {
	const { token } = await params;
	const tokenValido = validarToken(token);
	if (!tokenValido) notFound();

	const supabase = createAdminClient();

	const { data: revendedor } = await supabase
		.from("revendedor")
		.select("revendedor_id, nome, modelo_acerto")
		.eq("extrato_token", tokenValido)
		.eq("extrato_ativo", true)
		.is("deleted_at", null)
		.maybeSingle();

	if (!revendedor) notFound();

	const revendedor_id = revendedor.revendedor_id as string;

	/**
	 * O saldo pelo LIVRO — o modelo novo, centrado na loja.
	 *
	 * Fica isolado num try: enquanto a migration 029 não roda, a tabela não
	 * existe, e o extrato que o lojista já usa não pode quebrar por causa de
	 * uma seção nova. Sem livro, a seção simplesmente não aparece.
	 *
	 * O escopo continua estrito: só movimentos DESTA loja, resolvida do token.
	 */
	let saldoDoLivro: { nome: string; codigo: string | null; saldo: number; preco: number | null }[] =
		[];
	let historicoDoLivro: {
		chave: string;
		data: string;
		tipo: TipoMovimento;
		delta: number;
		nome: string;
	}[] = [];
	let temLivro = false;
	try {
		const { data: movs, error: erroMovs } = await supabase
			.from("loja_movimento")
			.select(
				"movimento_id, modelo_id, tipo, delta, data, preco_unitario, modelo:modelo_id(nome, codigo)",
			)
			.eq("revendedor_id", revendedor_id)
			.is("deleted_at", null);

		if (!erroMovs && movs) {
			const nomes = new Map<string, { nome: string; codigo: string | null }>();
			const precos = new Map<string, number>();
			const lista: Movimento[] = [];
			for (const m of movs) {
				const modeloId = m.modelo_id as string;
				const bruto = m.modelo as unknown;
				const modelo = (Array.isArray(bruto) ? bruto[0] : bruto) as
					| { nome: string; codigo: string | null }
					| null;
				if (modelo) nomes.set(modeloId, modelo);
				if (m.preco_unitario != null) precos.set(modeloId, Number(m.preco_unitario));
				lista.push({
					modeloId,
					tipo: m.tipo as TipoMovimento,
					delta: Number(m.delta ?? 0),
					data: m.data as string,
				});
			}
			temLivro = lista.length > 0;
			saldoDoLivro = [...saldoPorModelo(lista)]
				.map(([modeloId, saldo]) => ({
					nome: nomes.get(modeloId)?.nome ?? "Produto",
					codigo: nomes.get(modeloId)?.codigo ?? null,
					saldo,
					preco: precos.get(modeloId) ?? null,
				}))
				.filter(l => l.saldo > 0)
				.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

			/**
			 * O histórico que o lojista vê: as 15 últimas linhas do livro.
			 *
			 * Substitui a lista de envios, que depois da conversão da migration
			 * 030 só sabia contar o passado — e, pior, mostrava "aguardando
			 * conferência" para envios já conferidos pelo modelo novo.
			 */
			historicoDoLivro = movs
				.map(m => ({
					chave: m.movimento_id as string,
					data: m.data as string,
					tipo: m.tipo as TipoMovimento,
					delta: Number(m.delta ?? 0),
					nome: nomes.get(m.modelo_id as string)?.nome ?? "Produto",
				}))
				.sort((a, b) => b.data.localeCompare(a.data))
				.slice(0, 15);
		}
	} catch {
		// Sem a 029 não há livro, e o extrato antigo basta.
	}

	// Step 1: envios e acertos em paralelo (ambos com deleted_at IS NULL)
	const [{ data: enviosBaseRaw }, { data: acertosRaw }] = await Promise.all([
		supabase
			.from("envio")
			.select("envio_id, data_envio, status")
			.eq("revendedor_id", revendedor_id)
			.is("deleted_at", null)
			.order("data_envio", { ascending: false }),
		supabase
			.from("acerto")
			.select(
				"acerto_id, envio_id, status, modelo_acerto, valor_a_receber, valor_liquido, comissao_calculada, valor_repassado, data_recebimento, created_at"
			)
			.eq("revendedor_id", revendedor_id)
			.is("deleted_at", null)
			.order("created_at", { ascending: false }),
	]);

	// Step 2: itens separados para aplicar deleted_at IS NULL corretamente
	const envioIds = (enviosBaseRaw ?? []).map(e => e.envio_id as string);
	const { data: itensRaw } = envioIds.length > 0
		? await supabase
			.from("envio_item")
			.select(
				"envio_item_id, envio_id, modelo_id, qtd_enviada, qtd_vendida, qtd_devolvida, valor_total_venda, valor_a_receber, modelo:modelo_id(nome, codigo)"
			)
			.in("envio_id", envioIds)
			.is("deleted_at", null)
		: { data: [] as unknown[] };

	type EnvioItem = {
		modelo_id: string;
		qtd_enviada: number;
		qtd_vendida: number | null;
		qtd_devolvida: number | null;
		valor_total_venda: number | null;
		valor_a_receber: number | null;
		modelo: { nome: string; codigo: string | null } | null;
	};

	type Envio = {
		envio_id: string;
		data_envio: string;
		status: string;
		itens: EnvioItem[];
	};

	// Monta itens por envio_id
	const itensByEnvio = new Map<string, EnvioItem[]>();
	for (const i of (itensRaw ?? []) as unknown as (EnvioItem & { envio_id: string })[]) {
		if (!itensByEnvio.has(i.envio_id)) itensByEnvio.set(i.envio_id, []);
		itensByEnvio.get(i.envio_id)!.push(i);
	}

	const envios: Envio[] = (enviosBaseRaw ?? []).map(e => ({
		envio_id: e.envio_id as string,
		data_envio: e.data_envio as string,
		status: e.status as string,
		itens: itensByEnvio.get(e.envio_id as string) ?? [],
	}));

	const acertos = (acertosRaw ?? []) as Array<{
		acerto_id: string;
		envio_id: string | null;
		status: string;
		modelo_acerto: string;
		valor_a_receber: number | null;
		valor_liquido: number | null;
		comissao_calculada: number | null;
		valor_repassado: number | null;
		data_recebimento: string | null;
		created_at: string;
	}>;

	const acertoByEnvio = new Map(acertos.map(a => [a.envio_id, a]));

	// ── Consignação atual (ABERTO ou CONFERIDO com itens restantes) ─────────
	const comRestante = envios.filter(e => ["ABERTO", "CONFERIDO"].includes(e.status));

	const produtosMap = new Map<string, { nome: string; codigo: string | null; emMaos: number }>();
	for (const envio of comRestante) {
		for (const item of envio.itens) {
			const key = item.modelo_id;
			const existing = produtosMap.get(key) ?? {
				nome: item.modelo?.nome ?? "Produto",
				codigo: item.modelo?.codigo ?? null,
				emMaos: 0,
			};
			existing.emMaos += (item.qtd_enviada ?? 0) - (item.qtd_vendida ?? 0) - (item.qtd_devolvida ?? 0);
			produtosMap.set(key, existing);
		}
	}
	const produtos = [...produtosMap.values()]
		.filter(p => p.emMaos > 0)
		.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
	const totalUnidades = produtos.reduce((acc, p) => acc + p.emMaos, 0);

	// ── Acertos pendentes ────────────────────────────────────────────────────
	const acertosPendentes = acertos.filter(a => a.status === "PENDENTE");
	const totalPendente = acertosPendentes.reduce((s, a) => {
		const val = a.modelo_acerto === "COMISSAO" ? (a.valor_liquido ?? 0) : (a.valor_a_receber ?? 0);
		return s + val;
	}, 0);

	// ── Histórico completo de envios ─────────────────────────────────────────
	const historicoEnvios = envios.slice(0, 15);

	const agora = fmtDataHora(new Date().toISOString());

	return (
		<div className="min-h-screen bg-canvas">
			{/* Cabeçalho */}
			<header className="bg-primary px-4 pt-6 pb-5">
				<div className="mx-auto max-w-lg">
					<p className="text-xs font-semibold tracking-widest text-white/75 uppercase">
						Imprimimos 3D
					</p>
					<h1 className="mt-1 text-xl leading-tight font-semibold text-white">
						{revendedor.nome as string}
					</h1>
					<p className="mt-0.5 text-sm text-white/80">Extrato do revendedor</p>
				</div>
			</header>

			<div className="mx-auto flex max-w-lg flex-col gap-6 px-4 py-5">
				<p className="-mb-3 text-xs text-ink/60">Consultado em {agora}</p>

				{temLivro && (
					<section className="flex flex-col gap-3">
						<h2 className="text-sm font-semibold tracking-wide text-ink/70 uppercase">
							Na sua loja agora
						</h2>
						{saldoDoLivro.length === 0 ? (
							<div className={`${PAPEL} p-6 text-center`}>
								<p className="text-sm text-mid-gray">Nenhuma peça no momento.</p>
							</div>
						) : (
							<ul className={`${PAPEL} divide-y divide-hairline`}>
								{saldoDoLivro.map(l => (
									<li
										key={l.nome + (l.codigo ?? "")}
										className="flex items-baseline justify-between gap-3 px-4 py-3"
									>
										<span className="min-w-0">
											<span className="block truncate text-sm font-medium text-ink">
												{l.nome}
											</span>
											{l.codigo && (
												<span className="block text-xs text-mid-gray">{l.codigo}</span>
											)}
										</span>
										<span className="shrink-0 text-right tabular-nums">
											<span className="block text-sm font-semibold text-ink">
												{fmtQtd(l.saldo)}
											</span>
											{l.preco !== null && (
												<span className="block text-xs text-mid-gray">
													{fmtBRL(l.preco)} cada
												</span>
											)}
										</span>
									</li>
								))}
							</ul>
						)}
					</section>
				)}

				{/*
				  * "Produtos em mãos" é a versão por envio, e só aparece quando
				  * não há livro: com os dois na tela o lojista via dois números
				  * diferentes para a mesma prateleira, e o de baixo estava
				  * parado desde a conversão da migration 030.
				  */}
				{!temLivro && (
				<section className="flex flex-col gap-3">
					<h2 className="text-sm font-semibold tracking-wide text-ink/70 uppercase">
						Produtos em mãos
					</h2>

					{produtos.length === 0 ? (
						<div className={`${PAPEL} p-6 text-center`}>
							<p className="text-sm text-mid-gray">
								Nenhum produto em consignação no momento.
							</p>
						</div>
					) : (
						<>
							<div className="grid grid-cols-2 gap-3">
								<div className={`${PAPEL} px-4 py-3 text-center`}>
									<p className="text-3xl font-semibold text-ink tabular-nums">
										{fmtQtd(produtos.length)}
									</p>
									<p className="mt-0.5 text-xs text-mid-gray">
										produto{produtos.length !== 1 ? "s" : ""}
									</p>
								</div>
								<div className={`${PAPEL} px-4 py-3 text-center`}>
									<p className="text-3xl font-semibold text-ink tabular-nums">
										{fmtQtd(totalUnidades)}
									</p>
									<p className="mt-0.5 text-xs text-mid-gray">
										unidade{totalUnidades !== 1 ? "s" : ""} em mãos
									</p>
								</div>
							</div>

							<ul className={`${PAPEL} divide-y divide-hairline`}>
								{produtos.map(p => (
									<li
										key={p.nome + p.codigo}
										className="flex items-center justify-between gap-3 px-4 py-3.5"
									>
										<div className="min-w-0">
											<p className="truncate text-sm font-semibold text-ink uppercase">
												{p.nome}
											</p>
											{p.codigo && (
												<p className="font-mono text-xs text-mid-gray">{p.codigo}</p>
											)}
										</div>
										<div className="shrink-0 text-right">
											<p className="text-2xl leading-none font-semibold text-ink tabular-nums">
												{fmtQtd(p.emMaos)}
											</p>
											<p className="mt-1 text-xs text-mid-gray">em mãos</p>
										</div>
									</li>
								))}
							</ul>
						</>
					)}
				</section>
				)}

				{/* ── Acertos pendentes ── */}
				<section className="flex flex-col gap-3">
					<h2 className="text-sm font-semibold tracking-wide text-ink/70 uppercase">
						Valores a repassar
					</h2>

					{acertosPendentes.length === 0 ? (
						<div className={`${PAPEL} p-6 text-center`}>
							<p className="flex items-center justify-center gap-2 text-sm font-medium text-ink">
								<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-success" />
								Tudo em dia! Nenhum valor pendente.
							</p>
						</div>
					) : (
						<>
							<div className={`${PAPEL} flex items-center justify-between gap-3 px-4 py-3`}>
								<p className="flex items-center gap-2 text-sm font-medium text-ink">
									<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
									Total pendente
								</p>
								<p className="text-xl font-semibold text-ink tabular-nums">
									{fmtBRL(totalPendente)}
								</p>
							</div>

							<ul className={`${PAPEL} divide-y divide-hairline`}>
								{acertosPendentes.map(a => {
									const valor = a.modelo_acerto === "COMISSAO" ? a.valor_liquido : a.valor_a_receber;
									const envio = envios.find(e => e.envio_id === a.envio_id);
									return (
										<li
											key={a.acerto_id}
											className="flex items-center justify-between gap-3 px-4 py-3"
										>
											<div className="min-w-0">
												<p className="text-sm text-ink">
													Envio de {envio ? fmtData(envio.data_envio) : fmtData(a.created_at)}
												</p>
												<p className="text-xs text-mid-gray">
													{a.modelo_acerto === "COMISSAO" ? "Comissão" : "Valor mínimo"}
												</p>
											</div>
											<p className="shrink-0 text-base font-semibold text-ink tabular-nums">
												{fmtBRL(valor)}
											</p>
										</li>
									);
								})}
							</ul>
						</>
					)}
				</section>

				{temLivro && historicoDoLivro.length > 0 && (
					<section className="flex flex-col gap-3">
						<h2 className="text-sm font-semibold tracking-wide text-ink/70 uppercase">
							Histórico recente
						</h2>
						<ul className={`${PAPEL} divide-y divide-hairline`}>
							{historicoDoLivro.map(m => (
								<li
									key={m.chave}
									className="flex items-center justify-between gap-3 px-4 py-3"
								>
									<div className="min-w-0">
										<p className="truncate text-sm font-medium text-ink">
											{ROTULO_MOVIMENTO[m.tipo]} · {m.nome}
										</p>
										<p className="text-xs text-mid-gray">{fmtData(m.data)}</p>
									</div>
									<span className="shrink-0 text-sm font-semibold text-ink tabular-nums">
										{m.delta > 0 ? `+${m.delta}` : m.delta}
									</span>
								</li>
							))}
						</ul>
					</section>
				)}

				{/* ── Histórico de envios (sem livro) ── */}
				{!temLivro && historicoEnvios.length > 0 && (
					<section className="flex flex-col gap-3">
						<h2 className="text-sm font-semibold tracking-wide text-ink/70 uppercase">
							Histórico recente
						</h2>

						<ul className={`${PAPEL} divide-y divide-hairline`}>
							{historicoEnvios.map((envio: Envio) => {
								const totalEnviado = envio.itens.reduce((s: number, it: EnvioItem) => s + (it.qtd_enviada ?? 0), 0);
								const totalVendido = envio.itens.reduce((s: number, it: EnvioItem) => s + (it.qtd_vendida ?? 0), 0);
								const totalRestante = totalEnviado - totalVendido - envio.itens.reduce((s: number, it: EnvioItem) => s + (it.qtd_devolvida ?? 0), 0);
								const isAberto = envio.status === "ABERTO";
								const acerto = acertoByEnvio.get(envio.envio_id);
								const isComissao = acerto?.modelo_acerto === "COMISSAO";
								const totalVendas = envio.itens.reduce((s: number, it: EnvioItem) => s + (it.valor_total_venda ?? 0), 0);
								const comissao = acerto?.comissao_calculada ?? 0;
								const liquido = acerto?.valor_liquido ?? null;
								const valorMinimo = acerto?.valor_a_receber ?? null;

								const statusLabels: Record<string, string> = { ENCERRADO: "Encerrado", CONFERIDO: "Conferido", ABERTO: "Em aberto" };
								const statusLabel = statusLabels[envio.status] ?? "Em aberto";

								return (
									<li key={envio.envio_id} className="flex flex-col gap-2 px-4 py-3">
										<div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
											<p className="text-sm font-medium text-ink">{fmtData(envio.data_envio)}</p>
											<p className="flex items-center gap-1.5 text-xs text-mid-gray">
												{isAberto && (
													<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
												)}
												{isAberto
													? `${totalEnviado} enviados · aguardando conferência`
													: `${totalVendido}/${totalEnviado} vendidos · ${statusLabel}`}
											</p>
										</div>

										{/* Itens enviados (abertos) ou vendidos (conferidos) */}
										<div className="flex flex-wrap gap-1">
											{isAberto
												? envio.itens
													.filter((it: EnvioItem) => (it.qtd_enviada ?? 0) > 0)
													.map((it: EnvioItem) => (
														<Badge key={it.modelo_id} variant="outline">
															{it.modelo?.nome ?? "Produto"} × {it.qtd_enviada}
															{totalRestante > 0 && (
																<span className="text-mid-gray">
																	(restam {it.qtd_enviada - (it.qtd_vendida ?? 0) - (it.qtd_devolvida ?? 0)})
																</span>
															)}
														</Badge>
													))
												: envio.itens
													.filter((it: EnvioItem) => (it.qtd_vendida ?? 0) > 0)
													.map((it: EnvioItem) => (
														<Badge key={it.modelo_id} variant="info">
															{it.modelo?.nome ?? "Produto"} × {it.qtd_vendida}
														</Badge>
													))
											}
										</div>

										{/* Composição financeira (apenas conferidos/encerrados) */}
										{!isAberto && (isComissao ? (
											<dl className="flex flex-col gap-0.5 text-xs tabular-nums">
												<div className="flex justify-between gap-2">
													<dt className="text-mid-gray">Total de vendas</dt>
													<dd className="font-medium text-ink">{fmtBRL(totalVendas || null)}</dd>
												</div>
												<div className="flex justify-between gap-2">
													<dt className="text-mid-gray">Comissão</dt>
													<dd className="text-ink">− {fmtBRL(comissao || null)}</dd>
												</div>
												<div className="mt-0.5 flex justify-between gap-2 border-t border-hairline pt-1 text-sm font-semibold text-ink">
													<dt>Valor a repassar</dt>
													<dd>{fmtBRL(liquido)}</dd>
												</div>
											</dl>
										) : (
											<dl className="flex justify-between gap-2 text-sm font-semibold text-ink tabular-nums">
												<dt>Valor a repassar</dt>
												<dd>{fmtBRL(valorMinimo)}</dd>
											</dl>
										))}
									</li>
								);
							})}
						</ul>
					</section>
				)}

				<p className="pb-4 text-center text-xs leading-relaxed text-ink/60">
					Este extrato é atualizado em tempo real.
					<br />
					Entre em contato caso tenha dúvidas.
				</p>
			</div>
		</div>
	);
}
