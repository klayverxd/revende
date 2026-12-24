"use client";

import { useMemo, useState, useTransition } from "react";
import { CircleAlert, Pencil, Star } from "lucide-react";
import {
	Button,
	Card,
	Chip,
	DataTable,
	Input,
	Modal,
	Select,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import type { CategoriaVitrine, ProdutoVitrine, TagVitrine } from "@/lib/queries/vitrine";
import {
	DISPONIBILIDADES,
	ROTULO_DISPONIBILIDADE,
	ROTULO_TIPO_TAG,
	type Disponibilidade,
} from "@/modules/vitrine/estrutura";
import {
	faltasDoProduto,
	pesoDaUrgencia,
	ROTULO_URGENCIA,
	URGENCIAS,
	urgenciaDoProduto,
	type Falta,
	type Urgencia,
} from "@/modules/vitrine/completude";
import {
	FILTRO_VAZIO,
	SEM_CATEGORIA,
	filtrosAtivos,
	passaNoFiltro,
	temPreco,
	type FiltroPreco,
	type FiltroProdutosSite,
} from "@/modules/vitrine/filtro-produtos";
import {
	alternarDestaque,
	alternarVisivel,
	definirCategoria,
	definirDisponibilidade,
	definirPrecoVitrine,
	salvarProdutoVitrine,
	type EntradaProduto,
} from "../actions";
import {
	CelulaCategoria,
	CelulaEntrega,
	CelulaPreco,
	precoDoSite,
} from "./CelulasEditaveis";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * A lista que decide o que o cliente vê.
 *
 * Duas camadas de propósito: o interruptor "no site" fica na linha, porque é
 * a decisão que se toma em série; o resto (categoria, prazo, texto, tags)
 * abre num painel, porque é cadastro e pede atenção.
 */

interface Props {
	produtos: ProdutoVitrine[];
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
}

/**
 * A cor da falta é a da sua gravidade, e as três cores dizem coisas
 * diferentes: vermelho é "não vai ao ar", âmbar é "vai, mas vende menos",
 * cinza é "o site não liga, você liga".
 */
const TOM_FALTA: Record<Falta["gravidade"], string> = {
	IMPEDE: "text-danger-ink",
	PREJUDICA: "text-warning-ink",
	INTERNO: "text-mid-gray",
};

/**
 * Verde fica de fora: pela skill de design, verde e laranja só valem como
 * ponto ou badge, e "pronto para ligar" é boa notícia — não precisa de cor de
 * alerta. Quem destaca esse caso é o cartão verde no topo, que some sozinho
 * quando a fila zera.
 */
const TOM_URGENCIA: Record<Urgencia, "perigo" | "atencao" | "marca"> = {
	NO_AR_QUEBRADO: "perigo",
	QUASE_LA: "marca",
	A_COMPLETAR: "atencao",
	SO_INTERNO: "marca",
	PRONTO: "marca",
};

export default function ProdutosVitrineView({ produtos, categorias, tags }: Props) {
	const { showToast } = useToast();
	const [pendente, iniciar] = useTransition();
	const [filtro, setFiltro] = useState<FiltroProdutosSite>(FILTRO_VAZIO);
	const [urgencia, setUrgencia] = useState<Urgencia | null>(null);
	const [editando, setEditando] = useState<ProdutoVitrine | null>(null);

	const nomeCategoria = useMemo(
		() => new Map(categorias.map(c => [c.categoria_id, c.nome])),
		[categorias],
	);

	/**
	 * A urgência de cada produto, calculada uma vez.
	 *
	 * Fica num Map porque a tela a consulta três vezes por linha (filtro,
	 * ordem e selo) e `urgenciaDoProduto` percorre todas as faltas a cada
	 * chamada.
	 */
	const urgenciaPorId = useMemo(
		() => new Map(produtos.map(p => [p.modelo_id, urgenciaDoProduto(p)] as const)),
		[produtos],
	);

	const contagem = useMemo(() => {
		const c = Object.fromEntries(URGENCIAS.map(u => [u, 0])) as Record<Urgencia, number>;
		for (const u of urgenciaPorId.values()) c[u]++;
		return c;
	}, [urgenciaPorId]);

	const lista = useMemo(
		() =>
			produtos.filter(
				p =>
					passaNoFiltro(p, filtro) &&
					(urgencia === null || urgenciaPorId.get(p.modelo_id) === urgencia),
			),
		[produtos, filtro, urgencia, urgenciaPorId],
	);

	function mudar(parte: Partial<FiltroProdutosSite>) {
		setFiltro(f => ({ ...f, ...parte }));
	}

	/** Só as categorias e tags que têm produto: opção que dá lista vazia é um toque jogado fora. */
	const usadas = useMemo(() => {
		const cat = new Set<string>();
		const tag = new Set<string>();
		let semCategoria = 0;
		for (const p of produtos) {
			if (p.categoria_id) cat.add(p.categoria_id);
			else semCategoria++;
			for (const t of p.tags) tag.add(t);
		}
		return { cat, tag, semCategoria };
	}, [produtos]);

	const destaques = produtos.filter(p => p.destaque).length;
	const destaquesNoTopo = produtos.filter(p => p.destaque && p.vitrine_visivel && p.foto_url).length;

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Deu erro ao salvar"), "error");
			}
		});
	}

	const colunas: ColunaTabela<ProdutoVitrine>[] = [
		{
			id: "site",
			cabecalho: "No site",
			larguraClasse: "w-20",
			ordenarPor: p => (p.vitrine_visivel ? 0 : 1),
			celula: p => (
				<label className="flex cursor-pointer items-center gap-2">
					<input
						type="checkbox"
						className="size-4 accent-primary"
						checked={p.vitrine_visivel}
						disabled={pendente}
						aria-label={`Mostrar ${p.nome} no site`}
						onChange={e =>
							rodar(
								() => alternarVisivel(p.modelo_id, e.target.checked),
								e.target.checked ? `${p.nome} está no site` : `${p.nome} saiu do site`,
							)
						}
					/>
				</label>
			),
		},
		{
			/*
			 * O destaque da página inicial, à vista. Morava só no painel do lápis,
			 * com outro nome, e o usuário não o achou.
			 */
			id: "destaque",
			cabecalho: "Destaque",
			larguraClasse: "w-20",
			ordenarPor: p => (p.destaque ? 0 : 1),
			celula: p => (
				<button
					type="button"
					disabled={pendente}
					aria-pressed={p.destaque}
					aria-label={`Destaque na página inicial: ${p.nome}`}
					title={p.destaque ? "Destaque na página inicial" : "Pôr em destaque na página inicial"}
					onClick={() =>
						rodar(
							() => alternarDestaque(p.modelo_id, !p.destaque),
							p.destaque ? `${p.nome} saiu dos destaques` : `${p.nome} está nos destaques`,
						)
					}
					className="inline-flex size-9 cursor-pointer items-center justify-center rounded-control text-mid-gray transition-colors hover:bg-canvas hover:text-ink disabled:cursor-default disabled:opacity-60 aria-pressed:text-accent"
				>
					<Star className={`size-4 ${p.destaque ? "fill-current" : ""}`} />
				</button>
			),
		},
		{
			id: "nome",
			cabecalho: "Produto",
			ordenarPor: p => p.nome,
			celula: p => {
				// Agora vale também para produto FORA do site: é ele que a carga em
				// lote produz, e saber o que falta é o que decide quando ligá-lo.
				const faltas = faltasDoProduto(p);
				return (
					<div className="min-w-0">
						<p className="truncate font-medium text-ink">{p.nome}</p>
						<p className="mt-0.5 text-xs text-mid-gray sm:hidden">
							{precoDoSite(p)}
							{" · "}
							{ROTULO_DISPONIBILIDADE[p.disponibilidade]}
						</p>
						{faltas.length > 0 && (
							<p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
								<CircleAlert
									className={`size-3.5 shrink-0 ${TOM_FALTA[faltas[0].gravidade]}`}
								/>
								{faltas.map((f, i) => (
									<span key={f.campo} className={TOM_FALTA[f.gravidade]} title={f.porque}>
										{f.rotulo}
										{i < faltas.length - 1 && (
											<span className="text-hairline" aria-hidden="true">
												{" ·"}
											</span>
										)}
									</span>
								))}
							</p>
						)}
					</div>
				);
			},
		},
		{
			/*
			 * A coluna existe para o caso que a lista de faltas NÃO consegue
			 * mostrar: o produto completo e desligado não tem falta nenhuma para
			 * exibir, e mesmo assim é o que mais vale mexer — está a um clique
			 * de aparecer para o cliente.
			 */
			id: "situacao",
			cabecalho: "Situação",
			soDesktop: true,
			ordenarPor: p => pesoDaUrgencia(urgenciaPorId.get(p.modelo_id) ?? "PRONTO"),
			celula: p => {
				const u = urgenciaPorId.get(p.modelo_id) ?? "PRONTO";
				if (u === "PRONTO") return <span className="text-xs text-mid-gray">—</span>;
				return (
					<Chip ativo tom={TOM_URGENCIA[u]} aoClicar={() => setUrgencia(u)}>
						{ROTULO_URGENCIA[u]}
					</Chip>
				);
			},
		},
		{
			id: "categoria",
			cabecalho: "Categoria",
			soDesktop: true,
			ordenarPor: p => nomeCategoria.get(p.categoria_id ?? "") ?? "",
			celula: p => (
				<CelulaCategoria
					produto={p}
					categorias={categorias}
					ocupado={pendente}
					aoMudar={id =>
						rodar(() => definirCategoria(p.modelo_id, id), `${p.nome} atualizado`)
					}
				/>
			),
		},
		{
			id: "entrega",
			cabecalho: "Quando chega",
			soDesktop: true,
			ordenarPor: p => p.disponibilidade,
			celula: p => (
				<CelulaEntrega
					produto={p}
					ocupado={pendente}
					aoMudar={d =>
						rodar(() => definirDisponibilidade(p.modelo_id, d), `${p.nome} atualizado`)
					}
				/>
			),
		},
		{
			id: "preco",
			cabecalho: "Preço / promoção",
			alinhamento: "direita",
			soDesktop: true,
			ordenarPor: p => p.precoPromo ?? p.preco ?? -1,
			celula: p => (
				<CelulaPreco
					produto={p}
					ocupado={pendente}
					aoSalvar={(preco, promo) =>
						rodar(
							() => definirPrecoVitrine(p.modelo_id, preco, promo),
							`Preço de ${p.nome} salvo`,
						)
					}
				/>
			),
		},
		{
			id: "acao",
			cabecalho: "",
			larguraClasse: "w-12",
			celula: p => (
				<Button
					variant="ghost"
					size="sm"
					aria-label={`Abrir ${p.nome}`}
					onClick={() => setEditando(p)}
				>
					<Pencil />
				</Button>
			),
		},
	];

	const noSite = produtos.filter(p => p.vitrine_visivel).length;

	return (
		<>
			{/*
			 * O atalho que paga a tela: produto completo e desligado não tem nada
			 * de errado para chamar atenção, some no meio da lista e fica lá. Só
			 * aparece quando existe, e some sozinho quando a fila zera.
			 */}
			{contagem.QUASE_LA > 0 && urgencia !== "QUASE_LA" && (
				<Card className="mb-4 border-success/40 bg-success/5">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="text-sm text-ink">
							<strong className="font-semibold">
								{contagem.QUASE_LA}{" "}
								{contagem.QUASE_LA === 1 ? "produto está" : "produtos estão"}
							</strong>{" "}
							com tudo o que o site precisa e ainda fora dele.
						</p>
						<Button size="sm" onClick={() => setUrgencia("QUASE_LA")}>
							Ver quais
						</Button>
					</div>
				</Card>
			)}

			{/*
			 * O cartão desce até o fim da página mesmo com uma linha só.
			 *
			 * Sem isso, filtrar era ver a tela inteira pular: a lista cai de
			 * trinta linhas para uma, o cartão encolhe junto e os chips de filtro
			 * sobem meia tela — justamente enquanto a pessoa ainda está lendo
			 * quantos sobraram. No celular fica como está: ali a página é uma
			 * coluna e esticar o cartão só criaria rolagem vazia.
			 */}
			<Card className="flex flex-col sm:min-h-[calc(100dvh-16rem)]">
				<div className="flex flex-col gap-3">
					<div className="flex flex-wrap items-center justify-between gap-3">
						{/* Onde está: três opções, cabem num controle segmentado. */}
						<div className="flex flex-wrap items-center gap-1">
							<Chip ativo={filtro.onde === "todos"} aoClicar={() => mudar({ onde: "todos" })}>
								Todos ({produtos.length})
							</Chip>
							<Chip ativo={filtro.onde === "no-site"} aoClicar={() => mudar({ onde: "no-site" })}>
								No site ({noSite})
							</Chip>
							<Chip ativo={filtro.onde === "fora"} aoClicar={() => mudar({ onde: "fora" })}>
								Fora ({produtos.length - noSite})
							</Chip>
							<Chip
								ativo={filtro.soDestaques}
								aoClicar={() => mudar({ soDestaques: !filtro.soDestaques })}
								className="gap-1"
							>
								<Star className="size-3.5" aria-hidden="true" /> Destaques ({destaques})
							</Chip>
						</div>
						<Input
							value={filtro.busca}
							onChange={e => mudar({ busca: e.target.value })}
							placeholder="Buscar por nome ou código"
							aria-label="Buscar produto por nome ou código"
							className="w-full sm:w-64"
						/>
					</div>

					{/*
					 * Os filtros de cadastro. Select e não chip: nicho e ocasião passam
					 * de dez opções, e uma fileira de chips desse tamanho empurraria a
					 * lista para fora da tela no celular.
					 */}
					<div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
						<Select
							aria-label="Categoria"
							value={filtro.categoria ?? ""}
							onChange={e => mudar({ categoria: e.target.value || null })}
							options={[
								{ value: "", label: "Todas as categorias" },
								...categorias
									.filter(c => usadas.cat.has(c.categoria_id))
									.map(c => ({ value: c.categoria_id, label: c.nome })),
								...(usadas.semCategoria > 0
									? [{ value: SEM_CATEGORIA, label: `Sem categoria (${usadas.semCategoria})` }]
									: []),
							]}
						/>
						<Select
							aria-label="Ocasião ou tema"
							value={filtro.tag ?? ""}
							onChange={e => mudar({ tag: e.target.value || null })}
							options={[
								{ value: "", label: "Todas as ocasiões e temas" },
								...(["OCASIAO", "TEMA"] as const).flatMap(tipo =>
									tags
										.filter(t => t.tipo === tipo && usadas.tag.has(t.tag_id))
										.map(t => ({ value: t.tag_id, label: `${ROTULO_TIPO_TAG[tipo]}: ${t.nome}` })),
								),
							]}
						/>
						<Select
							aria-label="Quando chega"
							value={filtro.entrega ?? ""}
							onChange={e => mudar({ entrega: (e.target.value || null) as Disponibilidade | null })}
							options={[
								{ value: "", label: "Qualquer prazo" },
								...DISPONIBILIDADES.map(d => ({ value: d, label: ROTULO_DISPONIBILIDADE[d] })),
							]}
						/>
						<Select
							aria-label="Preço"
							value={filtro.preco}
							onChange={e => mudar({ preco: e.target.value as FiltroPreco })}
							options={[
								{ value: "todos", label: "Com e sem preço" },
								{ value: "com", label: `Com preço (${produtos.filter(temPreco).length})` },
								{ value: "sem", label: `Sem preço (${produtos.filter(p => !temPreco(p)).length})` },
							]}
						/>
					</div>

					{/*
					 * O que falta: seis estados não cabem num SegmentedControl, que
					 * trunca a 375px ("Produ…"). Chip embrulha e mantém o rótulo.
					 */}
					<div className="flex flex-wrap items-center gap-1">
						<Chip ativo={urgencia === null} aoClicar={() => setUrgencia(null)}>
							O que falta: tudo
						</Chip>
						{URGENCIAS.filter(u => contagem[u] > 0).map(u => (
							<Chip
								key={u}
								tom={TOM_URGENCIA[u]}
								ativo={urgencia === u}
								aoClicar={() => setUrgencia(urgencia === u ? null : u)}
							>
								{ROTULO_URGENCIA[u]} ({contagem[u]})
							</Chip>
						))}
					</div>
				</div>

				<div className="mt-3 flex min-h-9 flex-wrap items-center justify-between gap-2 text-sm text-mid-gray">
					<p aria-live="polite">
						{lista.length === produtos.length
							? `${produtos.length} produtos`
							: `${lista.length} de ${produtos.length} produtos`}
						{filtro.soDestaques &&
							` · ${destaquesNoTopo} no topo da página inicial (até 6, só no site e com foto)`}
					</p>
					{(filtrosAtivos(filtro) > 0 || urgencia !== null || filtro.busca || filtro.onde !== "todos") && (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => {
								setFiltro(FILTRO_VAZIO);
								setUrgencia(null);
							}}
						>
							Limpar filtros
						</Button>
					)}
				</div>

				<div className="mt-2 flex-1">
					<DataTable
						titulo="Produtos no site de vendas"
						colunas={colunas}
						linhas={lista}
						chave={p => p.modelo_id}
						vazio="Nenhum produto com esse filtro."
					/>
				</div>
			</Card>

			{editando && (
				<ModalProduto
					produto={editando}
					categorias={categorias}
					tags={tags}
					pendente={pendente}
					aoFechar={() => setEditando(null)}
					aoSalvar={entrada =>
						rodar(async () => {
							await salvarProdutoVitrine(entrada);
							setEditando(null);
						}, "Produto salvo")
					}
				/>
			)}
		</>
	);
}

function ModalProduto({
	produto,
	categorias,
	tags,
	pendente,
	aoFechar,
	aoSalvar,
}: {
	produto: ProdutoVitrine;
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
	pendente: boolean;
	aoFechar: () => void;
	aoSalvar: (v: EntradaProduto) => void;
}) {
	const [v, setV] = useState<EntradaProduto>({
		modelo_id: produto.modelo_id,
		vitrine_visivel: produto.vitrine_visivel,
		disponibilidade: produto.disponibilidade,
		categoria_id: produto.categoria_id,
		descricao_site: produto.descricao_site ?? "",
		prazo_producao: produto.prazo_producao ?? "",
		medidas: produto.medidas ?? "",
		personalizavel: produto.personalizavel,
		destaque: produto.destaque,
		atacado: produto.atacado,
		tags: produto.tags,
	});

	function alternarTag(id: string) {
		const atuais = v.tags ?? [];
		setV({
			...v,
			tags: atuais.includes(id) ? atuais.filter(t => t !== id) : [...atuais, id],
		});
	}

	const porTipo = (tipo: "OCASIAO" | "TEMA") => tags.filter(t => t.tipo === tipo && t.ativo);

	return (
		<Modal
			open
			onClose={aoFechar}
			title={produto.nome}
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={pendente}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(v)} disabled={pendente}>
						Salvar
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				{produto.preco === null && produto.precoPromo === null && (
					<p className="flex items-start gap-2 rounded-nested bg-warning/10 p-3 text-sm text-ink">
						<CircleAlert className="mt-0.5 size-4 shrink-0 text-warning" />
						Este produto não tem preço de varejo cadastrado. No site ele aparece sem
						preço, e o valor é combinado no WhatsApp. Para mostrar um preço, cadastre em
						Produtos → Preços.
					</p>
				)}

				<label className="flex items-center gap-2 text-sm font-medium text-ink">
					<input
						type="checkbox"
						className="size-4 accent-primary"
						checked={v.vitrine_visivel}
						onChange={e => setV({ ...v, vitrine_visivel: e.target.checked })}
					/>
					Mostrar este produto no site
				</label>

				<div className="grid gap-4 sm:grid-cols-2">
					<Select
						label="Categoria"
						placeholder="Sem categoria"
						value={v.categoria_id ?? ""}
						onChange={e => setV({ ...v, categoria_id: e.target.value || null })}
						options={categorias
							.filter(c => c.ativo)
							.map(c => ({ value: c.categoria_id, label: c.nome }))}
					/>
					<Select
						label="Quando chega"
						hint="É a primeira pergunta de quem compra peça impressa."
						value={v.disponibilidade}
						onChange={e =>
							setV({ ...v, disponibilidade: e.target.value as Disponibilidade })
						}
						options={DISPONIBILIDADES.map(d => ({
							value: d,
							label: ROTULO_DISPONIBILIDADE[d],
						}))}
					/>
					<Input
						label="Prazo de produção"
						hint="Como o cliente lê: “sai hoje”, “2 a 4 dias”."
						value={v.prazo_producao ?? ""}
						onChange={e => setV({ ...v, prazo_producao: e.target.value })}
						placeholder="2 a 4 dias"
					/>
					<Input
						label="Medidas"
						value={v.medidas ?? ""}
						onChange={e => setV({ ...v, medidas: e.target.value })}
						placeholder="6 x 2,5 cm"
					/>
				</div>

				<div>
					<label
						htmlFor="descricao-site"
						className="mb-1 block text-sm font-medium text-ink"
					>
						Descrição para o cliente
					</label>
					<textarea
						id="descricao-site"
						rows={3}
						value={v.descricao_site ?? ""}
						onChange={e => setV({ ...v, descricao_site: e.target.value })}
						placeholder="O nome sai em relevo, numa peça só. Você escolhe a cor da base e a da letra."
						className="w-full rounded-control border border-transparent bg-canvas px-3 py-2 text-base text-ink outline-none transition-[background-color,border-color,box-shadow] duration-150 focus:border-hairline focus:bg-paper focus:ring-[3px] focus:ring-primary-ring sm:text-sm"
					/>
					<p className="mt-1 text-xs text-mid-gray">
						Fala com quem compra. A descrição interna continua onde está.
					</p>
				</div>

				<div className="flex flex-wrap gap-4">
					<label className="flex items-center gap-2 text-sm text-ink">
						<input
							type="checkbox"
							className="size-4 accent-primary"
							checked={v.personalizavel}
							onChange={e => setV({ ...v, personalizavel: e.target.checked })}
						/>
						Personalizável
					</label>
					<label className="flex items-center gap-2 text-sm text-ink">
						<input
							type="checkbox"
							className="size-4 accent-primary"
							checked={v.destaque}
							onChange={e => setV({ ...v, destaque: e.target.checked })}
						/>
						Destaque na página inicial
					</label>
					<label className="flex items-center gap-2 text-sm text-ink">
						<input
							type="checkbox"
							className="size-4 accent-primary"
							checked={v.atacado}
							onChange={e => setV({ ...v, atacado: e.target.checked })}
						/>
						Tem preço de atacado
					</label>
				</div>
				<p className="-mt-2 text-xs text-mid-gray">
					O destaque aparece no topo da página inicial (até 6, só os que têm foto), entre
					os favoritos e na frente da lista do catálogo. Também pode virar a foto do nicho
					em “O que você procura?”, se a categoria não tiver uma escolhida.
				</p>

				{(["OCASIAO", "TEMA"] as const).map(tipo => {
					const doTipo = porTipo(tipo);
					if (doTipo.length === 0) return null;
					return (
						<div key={tipo}>
							<p className="mb-2 text-sm font-medium text-ink">
								{ROTULO_TIPO_TAG[tipo]}
							</p>
							<div className="flex flex-wrap gap-1.5">
								{doTipo.map(t => {
									const marcado = (v.tags ?? []).includes(t.tag_id);
									return (
										<button
											key={t.tag_id}
											type="button"
											aria-pressed={marcado}
											onClick={() => alternarTag(t.tag_id)}
											className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors ${
												marcado
													? "border-primary bg-primary text-white"
													: "border-hairline text-ink hover:bg-canvas"
											}`}
										>
											{t.nome}
										</button>
									);
								})}
							</div>
						</div>
					);
				})}
			</div>
		</Modal>
	);
}
