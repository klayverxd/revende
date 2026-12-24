"use client";

import { useOptimistic, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Modal, VisualizadorImagem, useToast } from "@/components/ui";
import {
	BUCKET_FOTOS,
	FOTOS_POR_PRODUTO,
	caminhoNovo,
	mover,
	paraCapa,
	quantasCabem,
} from "@/modules/produto/fotos";
import { adicionarFotos, ordenarFotos, removerFoto } from "../fotos-actions";
import { reduzirFoto } from "./reduzir-foto";
import { mensagemDeErro } from "@/lib/mensagem-erro";

export interface FotoDoProduto {
	readonly foto_id: string;
	readonly url: string;
}

type Mudanca = { tipo: "ordem"; ids: string[] } | { tipo: "remover"; id: string };

function aplicar(atual: readonly FotoDoProduto[], m: Mudanca): FotoDoProduto[] {
	if (m.tipo === "remover") return atual.filter(f => f.foto_id !== m.id);
	const porId = new Map(atual.map(f => [f.foto_id, f]));
	return m.ids.flatMap(id => porId.get(id) ?? []);
}

/** Botão de ícone embaixo da miniatura. */
function Acao({
	rotulo,
	onClick,
	disabled,
	perigo,
	children,
}: Readonly<{
	rotulo: string;
	onClick: () => void;
	disabled?: boolean;
	perigo?: boolean;
	children: React.ReactNode;
}>) {
	return (
		<button
			type="button"
			aria-label={rotulo}
			title={rotulo}
			disabled={disabled}
			onClick={onClick}
			className={`grid size-8 cursor-pointer place-items-center rounded-sm text-mid-gray transition-colors hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent ${
				perigo ? "hover:text-danger-ink" : "hover:text-ink"
			}`}
		>
			{children}
		</button>
	);
}

/**
 * A galeria do produto: até 8 fotos, a primeira é a capa.
 *
 * Mexer é direto na miniatura — andar para os lados, virar capa, remover —
 * sem formulário nem botão de salvar: cada toque grava, e a tela já mostra
 * o resultado antes de o servidor responder (`useOptimistic`).
 *
 * A foto sobe do navegador direto para o bucket, já reduzida; o servidor só
 * registra o endereço. Ver `@/modules/produto/fotos`.
 */
export default function FotosProduto({
	modeloId,
	fotos,
}: Readonly<{ modeloId: string; fotos: readonly FotoDoProduto[] }>) {
	const router = useRouter();
	const { showToast } = useToast();
	const entrada = useRef<HTMLInputElement>(null);
	const [lista, mudar] = useOptimistic(fotos as FotoDoProduto[], aplicar);
	const [, iniciar] = useTransition();
	const [enviando, setEnviando] = useState(0);
	const [removendo, setRemovendo] = useState<FotoDoProduto | null>(null);
	const [aberta, setAberta] = useState<number | null>(null);

	const ids = lista.map(f => f.foto_id);
	const cheia = lista.length >= FOTOS_POR_PRODUTO;

	function reordenar(nova: string[]) {
		iniciar(async () => {
			mudar({ tipo: "ordem", ids: nova });
			try {
				await ordenarFotos({ modeloId, ids: nova });
				router.refresh();
			} catch (e) {
				showToast(mensagemDeErro(e, "Não foi possível mudar a ordem"), "error");
			}
		});
	}

	function confirmarRemocao() {
		const foto = removendo;
		if (!foto) return;
		setRemovendo(null);
		iniciar(async () => {
			mudar({ tipo: "remover", id: foto.foto_id });
			try {
				await removerFoto({ fotoId: foto.foto_id });
				router.refresh();
				showToast("Foto removida", "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Não foi possível remover a foto"), "error");
			}
		});
	}

	async function enviar(arquivos: File[]) {
		const imagens = arquivos.filter(a => a.type.startsWith("image/"));
		if (imagens.length < arquivos.length) {
			showToast("Só imagens entram na galeria. Os outros arquivos ficaram de fora.", "error");
		}
		const cabem = quantasCabem(lista.length, imagens.length);
		if (imagens.length > 0 && cabem === 0) {
			showToast(`Este produto já tem ${FOTOS_POR_PRODUTO} fotos. Remova uma para pôr outra.`, "error");
			return;
		}
		if (cabem < imagens.length) {
			showToast(`Cabem só mais ${cabem}. As primeiras ${cabem} vão subir.`, "info");
		}
		const escolhidas = imagens.slice(0, cabem);
		if (escolhidas.length === 0) return;

		const supabase = createClient();
		const enviadas: { url: string; caminho: string }[] = [];
		const erros: string[] = [];
		setEnviando(escolhidas.length);

		for (const arquivo of escolhidas) {
			try {
				const foto = await reduzirFoto(arquivo);
				const caminho = caminhoNovo(modeloId, crypto.randomUUID(), foto.type);
				const { error } = await supabase.storage
					.from(BUCKET_FOTOS)
					.upload(caminho, foto, { contentType: foto.type, cacheControl: "31536000" });
				if (error) throw new Error(error.message);
				enviadas.push({ caminho, url: supabase.storage.from(BUCKET_FOTOS).getPublicUrl(caminho).data.publicUrl });
			} catch (e) {
				erros.push(e instanceof Error ? e.message : arquivo.name);
			} finally {
				setEnviando(n => n - 1);
			}
		}

		if (enviadas.length > 0) {
			try {
				await adicionarFotos({ modeloId, urls: enviadas.map(f => f.url) });
				router.refresh();
				showToast(enviadas.length === 1 ? "Foto salva" : `${enviadas.length} fotos salvas`, "success");
			} catch (e) {
				// O registro falhou: o arquivo que subiu não serve para nada.
				await supabase.storage.from(BUCKET_FOTOS).remove(enviadas.map(f => f.caminho));
				erros.push(mensagemDeErro(e, "Não foi possível salvar as fotos"));
			}
		}
		if (erros.length > 0) showToast(erros[0]!, "error");
	}

	return (
		<section className="flex flex-col gap-3" aria-label="Fotos do produto">
			<div className="flex items-baseline justify-between gap-3">
				<h3 className="text-sm font-medium text-ink">Fotos</h3>
				<span className="text-xs text-mid-gray tabular-nums">
					{lista.length} de {FOTOS_POR_PRODUTO}
				</span>
			</div>

			<ul className="flex flex-wrap gap-3">
				{lista.map((foto, i) => (
					<li key={foto.foto_id} className="flex w-28 flex-col gap-1">
						<button
							type="button"
							onClick={() => setAberta(i)}
							aria-label={`Ver a foto ${i + 1} em tamanho grande`}
							className="relative size-28 cursor-zoom-in overflow-hidden rounded-nested border border-hairline bg-canvas focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						>
							<Image src={foto.url} alt="" fill sizes="112px" className="object-cover" />
							{i === 0 && (
								<span className="absolute top-1.5 left-1.5 rounded-sm bg-paper/90 px-1.5 py-0.5 text-xs font-medium text-ink">
									Capa
								</span>
							)}
						</button>
						<div className="flex justify-between">
							<Acao rotulo="Mover para a esquerda" disabled={i === 0} onClick={() => reordenar(mover(ids, foto.foto_id, -1))}>
								<ChevronLeft aria-hidden className="size-4" />
							</Acao>
							<Acao rotulo={i === 0 ? "Esta é a capa" : "Usar como capa"} disabled={i === 0} onClick={() => reordenar(paraCapa(ids, foto.foto_id))}>
								<Star aria-hidden className={`size-4 ${i === 0 ? "fill-current" : ""}`} />
							</Acao>
							<Acao
								rotulo="Mover para a direita"
								disabled={i === lista.length - 1}
								onClick={() => reordenar(mover(ids, foto.foto_id, 1))}
							>
								<ChevronRight aria-hidden className="size-4" />
							</Acao>
							<Acao rotulo="Remover a foto" perigo onClick={() => setRemovendo(foto)}>
								<Trash2 aria-hidden className="size-4" />
							</Acao>
						</div>
					</li>
				))}

				{Array.from({ length: enviando }, (_, i) => (
					<li key={`enviando-${i}`} className="w-28">
						<div className="grid size-28 place-items-center rounded-nested border border-hairline bg-canvas text-xs text-mid-gray motion-safe:animate-pulse">
							Enviando…
						</div>
					</li>
				))}

				{!cheia && enviando === 0 && (
					<li className="w-28">
						<button
							type="button"
							onClick={() => entrada.current?.click()}
							onDragOver={e => e.preventDefault()}
							onDrop={e => {
								e.preventDefault();
								void enviar(Array.from(e.dataTransfer.files));
							}}
							className="flex size-28 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-nested border-2 border-dashed border-hairline bg-canvas px-2 text-center text-xs text-mid-gray transition-colors hover:border-primary hover:text-accent focus-visible:outline-2 focus-visible:outline-primary"
						>
							<ImagePlus aria-hidden className="size-5" />
							{lista.length === 0 ? "Adicionar fotos" : "Adicionar mais"}
						</button>
					</li>
				)}
			</ul>

			<input
				ref={entrada}
				type="file"
				accept="image/jpeg,image/png,image/webp"
				multiple
				className="hidden"
				onChange={e => {
					const arquivos = Array.from(e.target.files ?? []);
					e.target.value = "";
					void enviar(arquivos);
				}}
			/>

			<p className="text-xs text-mid-gray">
				A primeira é a capa: é ela que aparece no cartão do site e na esteira. Pode escolher várias de uma
				vez; cada uma é reduzida antes de subir.
			</p>

			<Modal
				open={removendo !== null}
				onClose={() => setRemovendo(null)}
				title="Remover esta foto?"
				footer={
					<>
						<Button variant="outline" onClick={() => setRemovendo(null)}>
							Cancelar
						</Button>
						<Button variant="danger" onClick={confirmarRemocao}>
							Remover foto
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink/80">
					Ela sai do produto e do site.
					{removendo && lista[0]?.foto_id === removendo.foto_id && lista.length > 1
						? " Como é a capa, a próxima foto passa a ser a capa."
						: ""}
				</p>
			</Modal>

			<VisualizadorImagem
				imagens={lista.map((f, i) => ({ id: f.foto_id, url: f.url, nome: `Foto ${i + 1}` }))}
				indice={aberta}
				onFechar={() => setAberta(null)}
				onIr={setAberta}
			/>
		</section>
	);
}
