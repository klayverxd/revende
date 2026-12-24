"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Camera, X } from "lucide-react";
import { Button, Card, useToast } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { removerFotoDaVisita, salvarFotoDaVisita } from "./actions";
import type { FotoDaVisita } from "@/lib/queries/conferencia-relatorio";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Uma ou duas fotos da vitrine, como registro da visita.
 *
 * O vídeo da contagem não é guardado — ele serve para conferir na hora e some
 * depois. Duas fotos bastam para lembrar como a prateleira estava, e são o
 * que se consegue tirar sem atrapalhar o lojista.
 *
 * O arquivo sobe direto do navegador para o Storage, como a foto de produto:
 * não faz sentido passar megabytes pelo servidor só para repassá-los adiante.
 * O bucket é privado — é a vitrine de um parceiro, não material público.
 */

const MAX = 5 * 1024 * 1024;

interface Props {
	readonly conferenciaId: string;
	readonly revendedorId: string;
	readonly fotos: readonly FotoDaVisita[];
}

export default function FotosDaVisita({ conferenciaId, revendedorId, fotos }: Props) {
	const { showToast } = useToast();
	const inputRef = useRef<HTMLInputElement>(null);
	const [enviando, setEnviando] = useState(false);

	const ocupadas = new Set(fotos.map((_, i) => i + 1));
	const proximaOrdem = ocupadas.has(1) ? (ocupadas.has(2) ? null : 2) : 1;

	async function enviar(file: File) {
		if (!file.type.startsWith("image/")) {
			showToast("Escolha uma imagem", "error");
			return;
		}
		if (file.size > MAX) {
			showToast("A imagem deve ter no máximo 5 MB", "error");
			return;
		}
		if (proximaOrdem === null) {
			showToast("Duas fotos já é o bastante para o registro", "error");
			return;
		}

		setEnviando(true);
		try {
			const supabase = createClient();
			const ext = file.name.split(".").pop() ?? "jpg";
			// O caminho começa pela conferência: a action recusa qualquer outro.
			const caminho = `${conferenciaId}/vitrine-${proximaOrdem}.${ext}`;

			const { error } = await supabase.storage
				.from("consignado")
				.upload(caminho, file, { upsert: true, contentType: file.type });
			if (error) throw new Error(error.message);

			await salvarFotoDaVisita({
				conferenciaId,
				revendedorId,
				caminho,
				ordem: proximaOrdem,
			});
			showToast("Foto guardada", "success");
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Não foi possível enviar a foto"),
				"error",
			);
		} finally {
			setEnviando(false);
			if (inputRef.current) inputRef.current.value = "";
		}
	}

	async function remover(fotoId: string) {
		try {
			await removerFotoDaVisita(fotoId, revendedorId);
			showToast("Foto removida", "success");
		} catch (err) {
			showToast(mensagemDeErro(err, "Não foi possível remover"), "error");
		}
	}

	return (
		<Card
			title="Registro da visita"
			description="Uma ou duas fotos da vitrine. O vídeo da contagem não é guardado."
			className="print:hidden"
		>
			{fotos.length > 0 && (
				<ul className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
					{fotos.map(f => (
						<li key={f.fotoId} className="relative">
							{f.url ? (
								<Image
									src={f.url}
									alt={f.descricao ?? "Foto da vitrine"}
									width={600}
									height={450}
									unoptimized
									className="w-full rounded-nested object-cover"
								/>
							) : (
								<p className="rounded-nested bg-canvas px-4 py-6 text-center text-sm text-ink/75">
									Não foi possível carregar esta foto.
								</p>
							)}
							<button
								type="button"
								onClick={() => remover(f.fotoId)}
								aria-label="Remover foto"
								className="absolute top-2 right-2 grid size-9 cursor-pointer place-items-center rounded-control bg-paper/90 text-ink shadow-card transition-colors hover:bg-paper"
							>
								<X className="size-4" aria-hidden />
							</button>
						</li>
					))}
				</ul>
			)}

			<input
				ref={inputRef}
				type="file"
				accept="image/*"
				capture="environment"
				className="hidden"
				onChange={e => {
					const file = e.target.files?.[0];
					if (file) enviar(file);
				}}
			/>

			<Button
				variant="outline"
				loading={enviando}
				disabled={proximaOrdem === null}
				onClick={() => inputRef.current?.click()}
			>
				<Camera aria-hidden />
				{proximaOrdem === null ? "Duas fotos já bastam" : "Adicionar foto da vitrine"}
			</Button>
		</Card>
	);
}
