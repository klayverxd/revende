"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, Check, ImageIcon, Pencil, Plus, Trash2 } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	EmptyState,
	Input,
	Modal,
	Select,
	useToast,
} from "@/components/ui";
import type { CapasDosNichos, CategoriaVitrine, TagVitrine } from "@/lib/queries/vitrine";
import { capaAutomatica, capaNoSite, type CandidataCapa } from "@/modules/vitrine/capa-do-nicho";
import {
	ordemAoMover,
	paraSlug,
	precisaRenumerar,
	renumerar,
	ROTULO_TIPO_TAG,
	TIPOS_TAG,
	type TipoTag,
} from "@/modules/vitrine/estrutura";
import {
	definirCapaDoNicho,
	excluirCategoria,
	excluirTag,
	reordenarCategoria,
	salvarCategoria,
	salvarTag,
	type EntradaCategoria,
	type EntradaTag,
} from "../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Categorias e tags, nas duas listas que o cliente enxerga como "menu" e
 * "filtro". A ordem das categorias é a ordem dos atalhos na home, então ela
 * se mexe aqui — e não alfabeticamente.
 */

interface Props {
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
	capas: CapasDosNichos;
}

export default function CategoriasView({ categorias, tags, capas }: Props) {
	const { showToast } = useToast();
	const [pendente, iniciar] = useTransition();
	const [editCat, setEditCat] = useState<EntradaCategoria | null>(null);
	const [editTag, setEditTag] = useState<EntradaTag | null>(null);
	const [escolhendoFoto, setEscolhendoFoto] = useState<CategoriaVitrine | null>(null);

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

	function mover(indice: number, direcao: -1 | 1) {
		const destino = indice + direcao;
		if (destino < 0 || destino >= categorias.length) return;

		// Lista empatada (tudo com a mesma `ordem`) não se move pelo ponto
		// médio: renumera antes, senão o botão não faz nada e parece quebrado.
		if (precisaRenumerar(categorias)) {
			const novas = renumerar(categorias);
			rodar(async () => {
				for (let i = 0; i < categorias.length; i++) {
					await reordenarCategoria(categorias[i].categoria_id, novas[i]);
				}
				const relida = categorias.map((c, i) => ({ ...c, ordem: novas[i] }));
				const ordem = ordemAoMover(relida, indice, destino);
				if (ordem !== null) {
					await reordenarCategoria(categorias[indice].categoria_id, ordem);
				}
			}, "Ordem atualizada");
			return;
		}

		const ordem = ordemAoMover(categorias, indice, destino);
		if (ordem === null) return;
		rodar(
			() => reordenarCategoria(categorias[indice].categoria_id, ordem),
			"Ordem atualizada",
		);
	}

	return (
		<div className="grid gap-6 lg:grid-cols-2">
			<Card
				title="Categorias"
				description="Uma por produto. Na ordem em que aparecem nos atalhos da home."
				action={
					<Button
						variant="outline"
						onClick={() => setEditCat({ nome: "", resumo: "", ativo: true })}
					>
						<Plus /> Nova
					</Button>
				}
			>
				{categorias.length === 0 ? (
					<EmptyState
						titulo="Nenhuma categoria"
						descricao="Sem categoria, o cliente só acha produto pela busca."
					/>
				) : (
					<ul className="flex flex-col">
						{categorias.map((c, i) => (
							<li
								key={c.categoria_id}
								className="flex items-center gap-2 border-b border-hairline py-2 last:border-0"
							>
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-2">
										<span className="font-medium text-ink">{c.nome}</span>
										{!c.ativo && <Badge variant="outline">Desligada</Badge>}
										<span className="text-xs text-mid-gray">
											{c.produtos} no site · /{c.slug}
										</span>
									</div>
									{c.resumo && (
										<p className="truncate text-sm text-mid-gray">{c.resumo}</p>
									)}
									{capas.disponivel && (
										<FotoDoNicho
											categoria={c}
											escolhidaId={capas.escolhida[c.categoria_id] ?? null}
											candidatas={capas.candidatas[c.categoria_id] ?? []}
											pendente={pendente}
											aoEscolher={() => setEscolhendoFoto(c)}
										/>
									)}
								</div>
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
									disabled={i === categorias.length - 1 || pendente}
									onClick={() => mover(i, 1)}
								>
									<ArrowDown />
								</Button>
								<Button
									variant="ghost"
									size="sm"
									aria-label={`Editar ${c.nome}`}
									disabled={pendente}
									onClick={() =>
										setEditCat({
											categoria_id: c.categoria_id,
											nome: c.nome,
											resumo: c.resumo ?? "",
											ativo: c.ativo,
										})
									}
								>
									<Pencil />
								</Button>
								<Button
									variant="ghost"
									size="sm"
									aria-label={`Excluir ${c.nome}`}
									disabled={pendente}
									onClick={() => {
										const aviso =
											c.produtos > 0
												? `“${c.nome}” tem ${c.produtos} produto(s) no site. Eles ficam sem categoria. Excluir mesmo?`
												: `Excluir “${c.nome}”?`;
										if (!confirm(aviso)) return;
										rodar(() => excluirCategoria(c.categoria_id), "Categoria excluída");
									}}
								>
									<Trash2 />
								</Button>
							</li>
						))}
					</ul>
				)}
			</Card>

			<Card
				title="Tags"
				description="Várias por produto. Viram os filtros de ocasião e de tema."
				action={
					<Button
						variant="outline"
						onClick={() => setEditTag({ nome: "", tipo: "OCASIAO", ativo: true })}
					>
						<Plus /> Nova
					</Button>
				}
			>
				{tags.length === 0 ? (
					<EmptyState titulo="Nenhuma tag" descricao="Natal, Batizado, Geek, Times…" />
				) : (
					TIPOS_TAG.map(tipo => {
						const doTipo = tags.filter(t => t.tipo === tipo);
						if (doTipo.length === 0) return null;
						return (
							<section key={tipo} className="mb-4 last:mb-0">
								<h3 className="mb-2 text-sm font-medium text-mid-gray">
									{ROTULO_TIPO_TAG[tipo]}
								</h3>
								<ul className="flex flex-wrap gap-1.5">
									{doTipo.map(t => (
										<li key={t.tag_id}>
											<span
												className={`inline-flex items-center gap-1 rounded-full border py-1 pr-1 pl-3 text-sm ${
													t.ativo
														? "border-hairline text-ink"
														: "border-hairline text-mid-gray line-through"
												}`}
											>
												{t.nome}
												<span className="text-xs text-mid-gray">{t.produtos}</span>
												<button
													type="button"
													aria-label={`Editar ${t.nome}`}
													disabled={pendente}
													onClick={() =>
														setEditTag({
															tag_id: t.tag_id,
															nome: t.nome,
															tipo: t.tipo,
															ativo: t.ativo,
														})
													}
													className="ml-1 inline-grid size-6 cursor-pointer place-items-center rounded-full text-mid-gray hover:bg-canvas hover:text-ink"
												>
													<Pencil className="size-3.5" />
												</button>
												<button
													type="button"
													aria-label={`Excluir ${t.nome}`}
													disabled={pendente}
													onClick={() => {
														const aviso =
															t.produtos > 0
																? `“${t.nome}” está em ${t.produtos} produto(s). Excluir mesmo?`
																: `Excluir “${t.nome}”?`;
														if (!confirm(aviso)) return;
														rodar(() => excluirTag(t.tag_id), "Tag excluída");
													}}
													className="inline-grid size-6 cursor-pointer place-items-center rounded-full text-mid-gray hover:bg-canvas hover:text-danger"
												>
													<Trash2 className="size-3.5" />
												</button>
											</span>
										</li>
									))}
								</ul>
							</section>
						);
					})
				)}
			</Card>

			{escolhendoFoto && (
				<EscolherFotoDoNicho
					categoria={escolhendoFoto}
					escolhidaId={capas.escolhida[escolhendoFoto.categoria_id] ?? null}
					candidatas={capas.candidatas[escolhendoFoto.categoria_id] ?? []}
					pendente={pendente}
					aoFechar={() => setEscolhendoFoto(null)}
					aoEscolher={modeloId =>
						rodar(async () => {
							await definirCapaDoNicho(escolhendoFoto.categoria_id, modeloId);
							setEscolhendoFoto(null);
						}, modeloId ? "Foto do nicho escolhida" : "A foto voltou ao automático")
					}
				/>
			)}

			{editCat && (
				<Modal
					open
					onClose={() => setEditCat(null)}
					title={editCat.categoria_id ? "Editar categoria" : "Nova categoria"}
					footer={
						<>
							<Button variant="outline" onClick={() => setEditCat(null)} disabled={pendente}>
								Cancelar
							</Button>
							<Button
								disabled={pendente || !editCat.nome.trim()}
								onClick={() =>
									rodar(async () => {
										await salvarCategoria(editCat);
										setEditCat(null);
									}, "Categoria salva")
								}
							>
								Salvar
							</Button>
						</>
					}
				>
					<div className="flex flex-col gap-4">
						<Input
							label="Nome"
							required
							value={editCat.nome}
							onChange={e => setEditCat({ ...editCat, nome: e.target.value })}
							placeholder="Chaveiros"
							hint={
								editCat.nome.trim()
									? `Endereço no site: /produtos?categoria=${paraSlug(editCat.nome) || "…"}`
									: undefined
							}
						/>
						<Input
							label="Resumo"
							hint="Uma frase que aparece no atalho da home."
							value={editCat.resumo ?? ""}
							onChange={e => setEditCat({ ...editCat, resumo: e.target.value })}
							placeholder="Nome, time, bichinho — o presente que cabe no bolso."
						/>
						<label className="flex items-center gap-2 text-sm text-ink">
							<input
								type="checkbox"
								className="size-4 accent-primary"
								checked={editCat.ativo ?? true}
								onChange={e => setEditCat({ ...editCat, ativo: e.target.checked })}
							/>
							Aparece no site
						</label>
					</div>
				</Modal>
			)}

			{editTag && (
				<Modal
					open
					onClose={() => setEditTag(null)}
					title={editTag.tag_id ? "Editar tag" : "Nova tag"}
					footer={
						<>
							<Button variant="outline" onClick={() => setEditTag(null)} disabled={pendente}>
								Cancelar
							</Button>
							<Button
								disabled={pendente || !editTag.nome.trim()}
								onClick={() =>
									rodar(async () => {
										await salvarTag(editTag);
										setEditTag(null);
									}, "Tag salva")
								}
							>
								Salvar
							</Button>
						</>
					}
				>
					<div className="flex flex-col gap-4">
						<Input
							label="Nome"
							required
							value={editTag.nome}
							onChange={e => setEditTag({ ...editTag, nome: e.target.value })}
							placeholder="Dia dos Professores"
						/>
						<Select
							label="Tipo"
							hint="Ocasião é a data ou o evento. Tema é o assunto da peça."
							value={editTag.tipo}
							onChange={e => setEditTag({ ...editTag, tipo: e.target.value as TipoTag })}
							options={TIPOS_TAG.map(t => ({ value: t, label: ROTULO_TIPO_TAG[t] }))}
						/>
						<label className="flex items-center gap-2 text-sm text-ink">
							<input
								type="checkbox"
								className="size-4 accent-primary"
								checked={editTag.ativo ?? true}
								onChange={e => setEditTag({ ...editTag, ativo: e.target.checked })}
							/>
							Aparece como filtro no site
						</label>
					</div>
				</Modal>
			)}
		</div>
	);
}

/**
 * A foto que o site mostra para o nicho em "O que você procura?", na linha
 * da categoria. Diz QUAL peça é — "automática" sozinho não ajuda a decidir.
 */
function FotoDoNicho({
	categoria,
	escolhidaId,
	candidatas,
	pendente,
	aoEscolher,
}: {
	categoria: CategoriaVitrine;
	escolhidaId: string | null;
	candidatas: CandidataCapa[];
	pendente: boolean;
	aoEscolher: () => void;
}) {
	const { peca, escolhida, escolhaPerdida } = capaNoSite(escolhidaId, candidatas);

	if (!peca) {
		return (
			<p className="mt-1 text-xs text-mid-gray">
				Sem foto no site: nenhum produto desta categoria está ligado e com foto.
			</p>
		);
	}

	return (
		<div className="mt-1.5 flex items-center gap-2">
			<span className="relative size-8 shrink-0 overflow-hidden rounded-sm bg-canvas">
				<Image src={peca.foto_url} alt="" fill sizes="32px" className="object-cover" />
			</span>
			<p className="min-w-0 flex-1 text-xs text-mid-gray">
				<span className="block truncate text-ink">{peca.nome}</span>
				{escolhaPerdida
					? "A escolhida saiu do site; voltou ao automático"
					: escolhida
						? "Foto escolhida"
						: "Foto automática"}
			</p>
			<Button
				variant="outline"
				size="sm"
				disabled={pendente}
				onClick={aoEscolher}
				aria-label={`Escolher a foto de ${categoria.nome} no site`}
			>
				<ImageIcon /> Escolher foto
			</Button>
		</div>
	);
}

/**
 * Escolher a foto do nicho VENDO as fotos: o nome do produto não diz se a
 * foto dele lê como o nicho — foi o caso do letreiro "Deus é fiel", que
 * deixava Festa e lembrancinhas com cara de Religioso.
 */
function EscolherFotoDoNicho({
	categoria,
	escolhidaId,
	candidatas,
	pendente,
	aoFechar,
	aoEscolher,
}: {
	categoria: CategoriaVitrine;
	escolhidaId: string | null;
	candidatas: CandidataCapa[];
	pendente: boolean;
	aoFechar: () => void;
	aoEscolher: (modeloId: string | null) => void;
}) {
	const { peca, escolhida } = capaNoSite(escolhidaId, candidatas);
	const automatica = capaAutomatica(candidatas);

	return (
		<Modal
			open
			onClose={aoFechar}
			title={`Foto de ${categoria.nome} no site`}
			footer={
				<Button variant="outline" onClick={aoFechar} disabled={pendente}>
					Fechar
				</Button>
			}
		>
			<p className="mb-3 text-sm text-mid-gray">
				É a foto do atalho em “O que você procura?”, na página inicial. Só aparecem os
				produtos desta categoria que estão no site e têm foto.
			</p>

			{candidatas.length === 0 ? (
				<p className="text-sm text-ink">
					Nenhum produto desta categoria está no site com foto. Ligue um em Produtos no site
					e volte aqui.
				</p>
			) : (
				<>
					<button
						type="button"
						disabled={pendente}
						aria-pressed={!escolhida}
						onClick={() => aoEscolher(null)}
						className="mb-3 flex w-full cursor-pointer items-center gap-3 rounded-nested border border-hairline p-2 text-left transition-colors hover:bg-canvas aria-pressed:border-primary aria-pressed:bg-primary-soft disabled:cursor-default"
					>
						<span className="min-w-0 flex-1 text-sm">
							<span className="block font-medium text-ink">Automática</span>
							<span className="block truncate text-xs text-mid-gray">
								Hoje seria: {automatica?.nome}. Muda sozinha quando o catálogo muda.
							</span>
						</span>
						{!escolhida && <Check className="size-4 shrink-0 text-accent" />}
					</button>

					<ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
						{candidatas.map(c => {
							const marcada = escolhida && peca?.modelo_id === c.modelo_id;
							return (
								<li key={c.modelo_id}>
									<button
										type="button"
										disabled={pendente}
										aria-pressed={marcada}
										onClick={() => aoEscolher(c.modelo_id)}
										className="group flex w-full cursor-pointer flex-col gap-1 rounded-nested p-1 text-left transition-colors hover:bg-canvas aria-pressed:bg-primary-soft disabled:cursor-default"
									>
										<span className="relative aspect-square w-full overflow-hidden rounded-sm bg-canvas ring-primary group-aria-pressed:ring-2">
											<Image src={c.foto_url} alt="" fill sizes="120px" className="object-cover" />
										</span>
										<span className="line-clamp-2 text-xs text-ink">{c.nome}</span>
									</button>
								</li>
							);
						})}
					</ul>
				</>
			)}
		</Modal>
	);
}
