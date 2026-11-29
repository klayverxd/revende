"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Database, FileText, ImagePlus, Star, X } from "lucide-react";
import { Button, Card, EmptyState, useToast } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { definirCapa, removerAnexo, salvarAnexo } from "../anexoActions";

/**
 * As referências do card: a foto que o cliente mandou dizendo "quero assim".
 *
 * É o que faltava para o card substituir o Trello de verdade. Sem isso a
 * referência ficava na conversa do WhatsApp, e quem ia imprimir tinha de
 * voltar lá para achar — às vezes semanas depois, numa conversa que já tinha
 * rolado.
 *
 * O arquivo sobe direto do navegador para o Storage, como a foto de produto.
 * O bucket é privado: são fotos de clientes e de peças que nem foram lançadas.
 */

const MAX = 10 * 1024 * 1024;
const BUCKET = "pedido-anexos";

export interface AnexoDoCard {
	readonly anexoId: string;
	readonly nome: string;
	readonly tipo: string | null;
	readonly ehCapa: boolean;
	/** Assinada no servidor; o bucket é privado e não tem URL permanente. */
	readonly url: string | null;
}

interface Props {
	readonly pedidoId: string;
	readonly anexos: readonly AnexoDoCard[];
	/** Mensagem do banco quando as colunas da `032` ainda não existem. */
	readonly pendente?: string | null;
}

export default function Anexos({ pedidoId, anexos, pendente }: Props) {
	const { showToast } = useToast();
	const inputRef = useRef<HTMLInputElement>(null);
	const [enviando, setEnviando] = useState(false);

	async function enviar(arquivos: FileList) {
		setEnviando(true);
		try {
			const supabase = createClient();
			for (const file of arquivos) {
				if (file.size > MAX) {
					showToast(`${file.name} passa de 10 MB`, "error");
					continue;
				}
				const ext = file.name.split(".").pop() ?? "jpg";
				// O caminho começa pelo pedido: a action recusa qualquer outro.
				const caminho = `${pedidoId}/${globalThis.crypto.randomUUID()}.${ext}`;

				const { error } = await supabase.storage
					.from(BUCKET)
					.upload(caminho, file, { contentType: file.type });
				if (error) throw new Error(error.message);

				await salvarAnexo({
					pedidoId,
					caminho,
					nome: file.name,
					tipo: file.type || undefined,
					tamanhoBytes: file.size,
				});
			}
			showToast(arquivos.length === 1 ? "Anexo enviado" : "Anexos enviados", "success");
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Não foi possível enviar",
				"error",
			);
		} finally {
			setEnviando(false);
			if (inputRef.current) inputRef.current.value = "";
		}
	}

	async function acao(fn: () => Promise<unknown>, ok: string) {
		try {
			await fn();
			showToast(ok, "success");
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Não foi possível", "error");
		}
	}

	/**
	 * Falta a `032`: o card continua inteiro e só este painel explica o que
	 * fazer. Não é o `MigrationPendente` de página cheia — aqui ele seria um
	 * cartão dentro de outro, e o resto do card funciona.
	 */
	if (pendente) {
		return (
			<Card title="Anexos" description="Falta uma migration para guardar imagens no card.">
				<div className="flex gap-3 rounded-nested border border-hairline bg-canvas p-4">
					<Database aria-hidden className="mt-0.5 size-5 shrink-0 text-accent" />
					<div className="flex flex-col gap-1.5 text-sm text-ink/80">
						<p>
							Aplique{" "}
							<code className="rounded-sm bg-paper px-1.5 py-0.5 text-xs">
								supabase/migrations/032_pedido_anexos.sql
							</code>{" "}
							no SQL Editor do Supabase e recarregue. Ela cria o lugar onde as
							imagens ficam guardadas.
						</p>
						<p className="text-xs text-mid-gray">{pendente}</p>
					</div>
				</div>
			</Card>
		);
	}

	return (
		<Card
			title="Anexos"
			description="A referência que o cliente mandou, o print do pedido, o arquivo que chegou."
			action={
				<Button
					variant="outline"
					size="sm"
					loading={enviando}
					onClick={() => inputRef.current?.click()}
				>
					<ImagePlus aria-hidden />
					Anexar
				</Button>
			}
		>
			<input
				ref={inputRef}
				type="file"
				multiple
				accept="image/*,application/pdf"
				className="hidden"
				onChange={e => {
					if (e.target.files?.length) enviar(e.target.files);
				}}
			/>

			{anexos.length === 0 ? (
				<EmptyState
					titulo="Nenhum anexo"
					descricao="Arraste a foto de referência para cá, ou toque em Anexar."
					icone={<ImagePlus aria-hidden />}
					acao={
						<Button size="sm" onClick={() => inputRef.current?.click()}>
							<ImagePlus aria-hidden />
							Anexar imagem
						</Button>
					}
				/>
			) : (
				<ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
					{anexos.map(a => (
						<li
							key={a.anexoId}
							className="group relative overflow-hidden rounded-nested border border-hairline bg-canvas"
						>
							{a.url && a.tipo?.startsWith("image/") ? (
								<Image
									src={a.url}
									alt={a.nome}
									width={400}
									height={300}
									unoptimized
									className="aspect-[4/3] w-full object-cover"
								/>
							) : (
								<span className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-2 text-center">
									<FileText className="size-6 text-mid-gray" aria-hidden />
									<span className="line-clamp-2 text-xs text-ink/75">{a.nome}</span>
								</span>
							)}

							{a.ehCapa && (
								<span className="absolute top-2 left-2 rounded-control bg-primary px-1.5 py-0.5 text-[0.625rem] font-semibold text-white">
									capa
								</span>
							)}

							<span className="absolute top-2 right-2 flex gap-1">
								{a.tipo?.startsWith("image/") && !a.ehCapa && (
									<button
										type="button"
										aria-label={`Usar ${a.nome} como capa`}
										title="Usar como capa"
										onClick={() => acao(() => definirCapa(a.anexoId, pedidoId), "Capa trocada")}
										className="grid size-7 cursor-pointer place-items-center rounded-control bg-paper/90 text-ink shadow-card transition-colors hover:bg-paper"
									>
										<Star className="size-3.5" aria-hidden />
									</button>
								)}
								<button
									type="button"
									aria-label={`Remover ${a.nome}`}
									onClick={() => acao(() => removerAnexo(a.anexoId, pedidoId), "Anexo removido")}
									className="grid size-7 cursor-pointer place-items-center rounded-control bg-paper/90 text-ink shadow-card transition-colors hover:bg-paper"
								>
									<X className="size-3.5" aria-hidden />
								</button>
							</span>
						</li>
					))}
				</ul>
			)}
		</Card>
	);
}
