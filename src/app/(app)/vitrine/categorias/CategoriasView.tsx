"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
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
import type { CategoriaVitrine, TagVitrine } from "@/lib/queries/vitrine";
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
	excluirCategoria,
	excluirTag,
	reordenarCategoria,
	salvarCategoria,
	salvarTag,
	type EntradaCategoria,
	type EntradaTag,
} from "../actions";

/**
 * Categorias e tags, nas duas listas que o cliente enxerga como "menu" e
 * "filtro". A ordem das categorias é a ordem dos atalhos na home, então ela
 * se mexe aqui — e não alfabeticamente.
 */

interface Props {
	categorias: CategoriaVitrine[];
	tags: TagVitrine[];
}

export default function CategoriasView({ categorias, tags }: Props) {
	const { showToast } = useToast();
	const [pendente, iniciar] = useTransition();
	const [editCat, setEditCat] = useState<EntradaCategoria | null>(null);
	const [editTag, setEditTag] = useState<EntradaTag | null>(null);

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
