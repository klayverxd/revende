"use client";

import { useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	Combobox,
	EmptyState,
	Input,
	Modal,
	Select,
	useToast,
} from "@/components/ui";
import type {
	CategoriaVitrine,
	ProdutoVitrine,
	SecaoVitrine,
	TagVitrine,
} from "@/lib/queries/vitrine";
import {
	DISPONIBILIDADES,
	ordemAoMover,
	precisaRenumerar,
	renumerar,
	ROTULO_DISPONIBILIDADE,
	ROTULO_TEMA,
	TEMAS_SAZONAIS,
	type Disponibilidade,
	type TemaSazonal,
} from "@/modules/vitrine/estrutura";
import {
	definirProdutosSecao,
	excluirSecao,
	reordenarSecao,
	salvarSecao,
	type EntradaSecao,
} from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * As seções da home.
 *
 * Uma seção é uma capa (título, subtítulo, chamada, tema) mais uma
 * lista de produtos escolhidos à mão. A chamada abre o catálogo já filtrado,
 * e o filtro mora na própria seção: capa e filtro são a mesma ideia dita
 * duas vezes, e separá-los garante que um dia a capa "Natal" leve para uma
 * lista sem Natal nenhum.
 */

interface Props {
	secoes: SecaoVitrine[];
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
	/** Só os produtos que já estão no site: não dá para pôr numa seção o que ninguém vê. */
	produtos: ProdutoVitrine[];
}

const VAZIA: EntradaSecao = {
	titulo: "",
	subtitulo: "",
	chamada: "Ver a coleção",
	tema: "neutro",
	ativo: true,
	filtro_categoria_id: null,
	filtro_tag_id: null,
	filtro_disponibilidade: null,
	filtro_personalizavel: false,
};

export default function SecoesView({ secoes, categorias, tags, produtos }: Props) {
	const { showToast } = useToast();
	const [pendente, iniciar] = useTransition();

	const [editando, setEditando] = useState<EntradaSecao | null>(null);
	const [escolhendo, setEscolhendo] = useState<SecaoVitrine | null>(null);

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

	/**
	 * Mover uma seção grava só a linha que mudou — o ponto médio entre os
	 * vizinhos. A exceção é a lista empatada (tudo com `ordem` igual, vinda do
	 * DEFAULT): ali o ponto médio devolve o mesmo número e nada se move, então
	 * renumera-se antes.
	 */
	function mover(indice: number, direcao: -1 | 1) {
		const destino = indice + direcao;
		if (destino < 0 || destino >= secoes.length) return;

		if (precisaRenumerar(secoes)) {
			const novas = renumerar(secoes);
			rodar(async () => {
				for (let i = 0; i < secoes.length; i++) {
					await reordenarSecao(secoes[i].secao_id, novas[i]);
				}
				const relida = secoes.map((s, i) => ({ ...s, ordem: novas[i] }));
				const ordem = ordemAoMover(relida, indice, destino);
				if (ordem !== null) await reordenarSecao(secoes[indice].secao_id, ordem);
			}, "Ordem atualizada");
			return;
		}

		const ordem = ordemAoMover(secoes, indice, destino);
		if (ordem === null) return;
		rodar(() => reordenarSecao(secoes[indice].secao_id, ordem), "Ordem atualizada");
	}

	return (
		<>
			<Card
				title="Seções da home"
				description="Na ordem em que aparecem no site, de cima para baixo."
				action={
					<Button variant="outline" onClick={() => setEditando({ ...VAZIA })}>
						<Plus /> Nova seção
					</Button>
				}
			>
				{secoes.length === 0 ? (
					<EmptyState
						titulo="A home ainda não tem seções"
						descricao="Uma seção é uma capa com um punhado de produtos: “Natal na mesa”, “Pronto para levar”, “Com o seu nome”."
						acao={
							<Button onClick={() => setEditando({ ...VAZIA })}>
								<Plus /> Criar a primeira
							</Button>
						}
					/>
				) : (
					<ul className="flex flex-col gap-3">
						{secoes.map((s, i) => (
							<li
								key={s.secao_id}
								className="rounded-nested border border-hairline bg-canvas p-3 sm:p-4"
							>
								<div className="flex flex-wrap items-start justify-between gap-3">
									<div className="min-w-0">
										<div className="flex flex-wrap items-center gap-2">
											<h3 className="font-medium text-ink">{s.titulo}</h3>
											<Badge variant={s.tema === "neutro" ? "outline" : "info"}>
												{ROTULO_TEMA[s.tema]}
											</Badge>
											{!s.ativo && <Badge variant="outline">Escondida</Badge>}
										</div>
										{s.subtitulo && (
											<p className="mt-1 text-sm text-mid-gray">{s.subtitulo}</p>
										)}
										<p className="mt-2 text-xs text-mid-gray">
											{s.itens.length === 0
												? "Sem produtos — a seção não aparece no site."
												: `${s.itens.length} ${s.itens.length === 1 ? "produto" : "produtos"}: ${s.itens
														.slice(0, 3)
														.map(i => i.nome)
														.join(", ")}${s.itens.length > 3 ? "…" : ""}`}
										</p>
									</div>

									<div className="flex shrink-0 items-center gap-1">
										<Button
											variant="ghost"
											size="sm"
											aria-label="Subir"
											disabled={i === 0 || pendente}
											onClick={() => mover(i, -1)}
										>
											<ArrowUp />
										</Button>
										<Button
											variant="ghost"
											size="sm"
											aria-label="Descer"
											disabled={i === secoes.length - 1 || pendente}
											onClick={() => mover(i, 1)}
										>
											<ArrowDown />
										</Button>
										<Button
											variant="ghost"
											size="sm"
											aria-label={s.ativo ? "Esconder do site" : "Mostrar no site"}
											disabled={pendente}
											onClick={() =>
												rodar(
													() =>
														salvarSecao({
															secao_id: s.secao_id,
															titulo: s.titulo,
															subtitulo: s.subtitulo ?? "",
															chamada: s.chamada,
															tema: s.tema,
															ativo: !s.ativo,
															filtro_categoria_id: s.filtro_categoria_id,
															filtro_tag_id: s.filtro_tag_id,
															filtro_disponibilidade: s.filtro_disponibilidade,
															filtro_personalizavel: s.filtro_personalizavel,
														}),
													s.ativo ? "Seção escondida" : "Seção no ar",
												)
											}
										>
											{s.ativo ? <Eye /> : <EyeOff />}
										</Button>
										<Button
											variant="outline"
											size="sm"
											onClick={() => setEscolhendo(s)}
											disabled={pendente}
										>
											Produtos
										</Button>
										<Button
											variant="ghost"
											size="sm"
											aria-label="Editar"
											disabled={pendente}
											onClick={() =>
												setEditando({
													secao_id: s.secao_id,
													titulo: s.titulo,
													subtitulo: s.subtitulo ?? "",
													chamada: s.chamada,
													tema: s.tema,
													ativo: s.ativo,
													filtro_categoria_id: s.filtro_categoria_id,
													filtro_tag_id: s.filtro_tag_id,
													filtro_disponibilidade: s.filtro_disponibilidade,
													filtro_personalizavel: s.filtro_personalizavel,
												})
											}
										>
											<Pencil />
										</Button>
										<Button
											variant="ghost"
											size="sm"
											aria-label="Excluir"
											disabled={pendente}
											onClick={() => {
												if (!confirm(`Excluir a seção “${s.titulo}”?`)) return;
												rodar(() => excluirSecao(s.secao_id), "Seção excluída");
											}}
										>
											<Trash2 />
										</Button>
									</div>
								</div>
							</li>
						))}
					</ul>
				)}
			</Card>

			{editando && (
				<ModalSecao
					valor={editando}
					categorias={categorias}
					tags={tags}
					pendente={pendente}
					aoFechar={() => setEditando(null)}
					aoSalvar={entrada =>
						rodar(async () => {
							await salvarSecao(entrada);
							setEditando(null);
						}, "Seção salva")
					}
				/>
			)}

			{escolhendo && (
				<ModalProdutos
					secao={escolhendo}
					produtos={produtos}
					pendente={pendente}
					aoFechar={() => setEscolhendo(null)}
					aoSalvar={ids =>
						rodar(async () => {
							await definirProdutosSecao(escolhendo.secao_id, ids);
							setEscolhendo(null);
						}, "Produtos da seção salvos")
					}
				/>
			)}
		</>
	);
}

/* ---------------------------------------------------------------- modal --- */

function ModalSecao({
	valor,
	categorias,
	tags,
	pendente,
	aoFechar,
	aoSalvar,
}: {
	valor: EntradaSecao;
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
	pendente: boolean;
	aoFechar: () => void;
	aoSalvar: (v: EntradaSecao) => void;
}) {
	const [v, setV] = useState<EntradaSecao>(valor);

	return (
		<Modal
			open
			onClose={aoFechar}
			title={v.secao_id ? "Editar seção" : "Nova seção"}
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={pendente}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(v)} disabled={pendente || !v.titulo.trim()}>
						Salvar
					</Button>
				</>
			}
		>
			<div className="flex flex-col gap-4">
				<Input
					label="Título da capa"
					required
					value={v.titulo}
					onChange={e => setV({ ...v, titulo: e.target.value })}
					placeholder="Natal na mesa e na árvore"
				/>
				<Input
					label="Subtítulo"
					hint="Uma frase. É o que convence a tocar."
					value={v.subtitulo ?? ""}
					onChange={e => setV({ ...v, subtitulo: e.target.value })}
					placeholder="Presépio, enfeites e a árvore com o nome de cada um."
				/>
				<div className="grid gap-4 sm:grid-cols-2">
					<Input
						label="Texto da chamada"
						value={v.chamada}
						onChange={e => setV({ ...v, chamada: e.target.value })}
						placeholder="Ver tudo de Natal"
					/>
					<Select
						label="Tema da seção"
						hint="A cor e o desenho da capa. O resto do site não muda."
						value={v.tema}
						onChange={e => setV({ ...v, tema: e.target.value as TemaSazonal })}
						options={TEMAS_SAZONAIS.map(t => ({ value: t, label: ROTULO_TEMA[t] }))}
					/>
				</div>

				<fieldset className="rounded-nested border border-hairline p-3">
					<legend className="px-1 text-sm font-medium text-ink">
						O que a chamada abre
					</legend>
					<p className="mb-3 text-xs text-mid-gray">
						O botão da capa leva ao catálogo já filtrado. Deixe tudo em branco para
						levar a todos os produtos.
					</p>
					<div className="grid gap-3 sm:grid-cols-2">
						<Combobox
							label="Categoria"
							placeholder="Qualquer uma"
							value={v.filtro_categoria_id ?? ""}
							onChange={x => setV({ ...v, filtro_categoria_id: x || null })}
							options={[
								{ value: "", label: "Qualquer uma" },
								...categorias.map(c => ({ value: c.categoria_id, label: c.nome })),
							]}
						/>
						<Combobox
							label="Ocasião ou tema"
							placeholder="Qualquer um"
							value={v.filtro_tag_id ?? ""}
							onChange={x => setV({ ...v, filtro_tag_id: x || null })}
							options={[
								{ value: "", label: "Qualquer um" },
								...tags.map(t => ({
									value: t.tag_id,
									label: t.nome,
									sublabel: t.tipo === "OCASIAO" ? "Ocasião" : "Tema",
								})),
							]}
						/>
						<Select
							label="Quando chega"
							placeholder="Qualquer prazo"
							value={v.filtro_disponibilidade ?? ""}
							onChange={e =>
								setV({
									...v,
									filtro_disponibilidade: (e.target.value || null) as Disponibilidade | null,
								})
							}
							options={DISPONIBILIDADES.map(d => ({
								value: d,
								label: ROTULO_DISPONIBILIDADE[d],
							}))}
						/>
						<label className="flex items-center gap-2 self-end pb-2 text-sm text-ink">
							<input
								type="checkbox"
								className="size-4 accent-primary"
								checked={Boolean(v.filtro_personalizavel)}
								onChange={e => setV({ ...v, filtro_personalizavel: e.target.checked })}
							/>
							Só personalizáveis
						</label>
					</div>
				</fieldset>
			</div>
		</Modal>
	);
}

function ModalProdutos({
	secao,
	produtos,
	pendente,
	aoFechar,
	aoSalvar,
}: {
	secao: SecaoVitrine;
	produtos: ProdutoVitrine[];
	pendente: boolean;
	aoFechar: () => void;
	aoSalvar: (ids: string[]) => void;
}) {
	// A ordem escolhida importa: é a ordem do carrossel na home.
	const [escolhidos, setEscolhidos] = useState<string[]>(
		secao.itens.map(i => i.modelo_id),
	);
	const [busca, setBusca] = useState("");

	const porId = useMemo(
		() => new Map(produtos.map(p => [p.modelo_id, p])),
		[produtos],
	);

	const disponiveis = produtos.filter(
		p =>
			!escolhidos.includes(p.modelo_id) &&
			p.nome.toLowerCase().includes(busca.trim().toLowerCase()),
	);

	function trocar(indice: number, direcao: -1 | 1) {
		const destino = indice + direcao;
		if (destino < 0 || destino >= escolhidos.length) return;
		const copia = [...escolhidos];
		[copia[indice], copia[destino]] = [copia[destino], copia[indice]];
		setEscolhidos(copia);
	}

	return (
		<Modal
			open
			onClose={aoFechar}
			title={`Produtos de “${secao.titulo}”`}
			footer={
				<>
					<Button variant="outline" onClick={aoFechar} disabled={pendente}>
						Cancelar
					</Button>
					<Button onClick={() => aoSalvar(escolhidos)} disabled={pendente}>
						Salvar {escolhidos.length > 0 && `(${escolhidos.length})`}
					</Button>
				</>
			}
		>
			<div className="grid gap-5 sm:grid-cols-2">
				<div>
					<p className="mb-2 text-sm font-medium text-ink">Na seção, nesta ordem</p>
					{escolhidos.length === 0 ? (
						<p className="text-sm text-mid-gray">
							Nenhum ainda. Escolha ao lado — a seção só aparece no site com pelo menos
							um produto.
						</p>
					) : (
						<ul className="flex flex-col gap-1.5">
							{escolhidos.map((id, i) => (
								<li
									key={id}
									className="flex items-center gap-2 rounded-nested border border-hairline bg-canvas px-2 py-1.5"
								>
									<span className="min-w-0 flex-1 truncate text-sm text-ink">
										{porId.get(id)?.nome ?? "Produto removido"}
									</span>
									<Button
										variant="ghost"
										size="sm"
										aria-label="Subir"
										disabled={i === 0}
										onClick={() => trocar(i, -1)}
									>
										<ArrowUp />
									</Button>
									<Button
										variant="ghost"
										size="sm"
										aria-label="Descer"
										disabled={i === escolhidos.length - 1}
										onClick={() => trocar(i, 1)}
									>
										<ArrowDown />
									</Button>
									<Button
										variant="ghost"
										size="sm"
										aria-label="Tirar da seção"
										onClick={() => setEscolhidos(escolhidos.filter(x => x !== id))}
									>
										<Trash2 />
									</Button>
								</li>
							))}
						</ul>
					)}
				</div>

				<div>
					<p className="mb-2 text-sm font-medium text-ink">Produtos que estão no site</p>
					<Input
						value={busca}
						onChange={e => setBusca(e.target.value)}
						placeholder="Buscar"
						aria-label="Buscar produto"
						className="mb-2"
					/>
					{produtos.length === 0 ? (
						<p className="text-sm text-mid-gray">
							Nenhum produto está marcado para aparecer no site ainda. Marque em
							“Produtos no site”.
						</p>
					) : (
						<ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
							{disponiveis.map(p => (
								<li key={p.modelo_id}>
									<button
										type="button"
										onClick={() => setEscolhidos([...escolhidos, p.modelo_id])}
										className="flex w-full cursor-pointer items-center gap-2 rounded-nested border border-hairline px-2 py-1.5 text-left text-sm text-ink transition-colors hover:bg-canvas"
									>
										<Plus className="size-4 shrink-0 text-mid-gray" />
										<span className="min-w-0 flex-1 truncate">{p.nome}</span>
									</button>
								</li>
							))}
							{disponiveis.length === 0 && (
								<li className="text-sm text-mid-gray">Nada com esse nome.</li>
							)}
						</ul>
					)}
				</div>
			</div>
		</Modal>
	);
}
