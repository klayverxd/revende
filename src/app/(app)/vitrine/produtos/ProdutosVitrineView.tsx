"use client";

import { useMemo, useState, useTransition } from "react";
import { CircleAlert, Pencil } from "lucide-react";
import {
	Button,
	Card,
	DataTable,
	Input,
	Modal,
	SegmentedControl,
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

/**
 * A lista que decide o que o cliente vê.
 *
 * Duas camadas de propósito: o interruptor "no site" fica na linha, porque é
 * a decisão que se toma em série; o resto (categoria, prazo, texto, tags)
 * abre num painel, porque é cadastro e pede atenção.
 */

type Visao = "todos" | "no-site" | "fora" | "pendentes";

interface Props {
	produtos: ProdutoVitrine[];
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
}

/** O que falta para o produto aparecer bem no site. Vazio = pronto. */
function pendenciasDe(p: ProdutoVitrine): string[] {
	const faltas: string[] = [];
	if (p.preco === null && p.precoPromo === null)
		faltas.push("sem preço — não aparece no site");
	if (!p.categoria_id) faltas.push("sem categoria");
	if (!p.descricao_site) faltas.push("sem descrição");
	if (!p.prazo_producao) faltas.push("sem prazo");
	return faltas;
}

export default function ProdutosVitrineView({ produtos, categorias, tags }: Props) {
	const { showToast } = useToast();
	const [pendente, iniciar] = useTransition();
	const [visao, setVisao] = useState<Visao>("todos");
	const [busca, setBusca] = useState("");
	const [editando, setEditando] = useState<ProdutoVitrine | null>(null);

	const nomeCategoria = useMemo(
		() => new Map(categorias.map(c => [c.categoria_id, c.nome])),
		[categorias],
	);

	const lista = useMemo(() => {
		const termo = busca.trim().toLowerCase();
		return produtos.filter(p => {
			if (termo && !p.nome.toLowerCase().includes(termo)) return false;
			if (visao === "no-site") return p.vitrine_visivel;
			if (visao === "fora") return !p.vitrine_visivel;
			if (visao === "pendentes") return p.vitrine_visivel && pendenciasDe(p).length > 0;
			return true;
		});
	}, [produtos, visao, busca]);

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(e instanceof Error ? e.message : "Deu erro ao salvar", "error");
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
			id: "nome",
			cabecalho: "Produto",
			ordenarPor: p => p.nome,
			celula: p => {
				const faltas = p.vitrine_visivel ? pendenciasDe(p) : [];
				return (
					<div className="min-w-0">
						<p className="truncate font-medium text-ink">{p.nome}</p>
						<p className="mt-0.5 text-xs text-mid-gray sm:hidden">
							{precoDoSite(p)}
							{" · "}
							{ROTULO_DISPONIBILIDADE[p.disponibilidade]}
						</p>
						{faltas.length > 0 && (
							<p className="mt-0.5 flex items-center gap-1 text-xs text-warning">
								<CircleAlert className="size-3.5 shrink-0" />
								{faltas.join(" · ")}
							</p>
						)}
					</div>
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
	const comPendencia = produtos.filter(
		p => p.vitrine_visivel && pendenciasDe(p).length > 0,
	).length;

	return (
		<>
			<Card>
				<div className="flex flex-wrap items-center justify-between gap-3">
					<SegmentedControl
						label="O que mostrar"
						value={visao}
						onChange={setVisao}
						options={[
							{ value: "todos", label: `Todos (${produtos.length})` },
							{ value: "no-site", label: `No site (${noSite})` },
							{ value: "fora", label: `Fora (${produtos.length - noSite})` },
							{ value: "pendentes", label: `A completar (${comPendencia})` },
						]}
					/>
					<Input
						value={busca}
						onChange={e => setBusca(e.target.value)}
						placeholder="Buscar produto"
						aria-label="Buscar produto"
						className="w-full sm:w-64"
					/>
				</div>

				<div className="mt-4">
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
						Este produto não tem preço de varejo cadastrado. Enquanto não tiver, ele não
						aparece no site mesmo marcado — cadastre em Produtos → Preços.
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
						Fala com quem compra, não com a oficina. A descrição interna continua onde
						está.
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
						Favorito da oficina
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
