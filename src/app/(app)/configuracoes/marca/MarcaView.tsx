"use client";

import { useRef, useState, useTransition } from "react";
import { Trash2, Upload } from "lucide-react";
import {
	FORMATOS_LOGO,
	LOGO_DESCRICAO,
	type FormatoLogo,
} from "@imprimimos/tokens";
import { Button, Card, Input, useToast } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { LogoDaMarca, TextosDaMarca } from "@/lib/queries/marca";
import { removerLogo, salvarLogo, salvarTextosMarca } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * As artes e os textos da marca, num lugar só — e é esse o ponto: o sistema e
 * a Vitrine leem daqui, em vez de cada um carregar a sua cópia.
 *
 * O arquivo sobe direto do navegador para o Storage. Passá-lo pelo servidor
 * significaria mandar o PNG inteiro numa Server Action, que tem limite de
 * tamanho e serializa a imagem em base64 no caminho.
 */

const BUCKET = "marca";
const MAX = 2 * 1024 * 1024;
const ACEITOS = ["image/png", "image/jpeg", "image/webp", "image/svg+xml", "image/x-icon"];

/** Fundo da prévia: a logo escura tem de ser vista no escuro, e vice-versa. */
const FUNDO: Record<FormatoLogo, string> = {
	HORIZONTAL_CLARA: "bg-white",
	HORIZONTAL_ESCURA: "bg-[#1b2541]",
	QUADRADA: "bg-canvas",
	SIMBOLO: "bg-canvas",
	FAVICON: "bg-canvas",
};

export default function MarcaView({
	logos,
	textos,
}: {
	readonly logos: Record<string, LogoDaMarca>;
	readonly textos: TextosDaMarca;
}) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();
	const [t, setT] = useState(textos);

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Deu erro"), "error");
			}
		});
	}

	const alterado =
		t.nome !== textos.nome || t.nome_curto !== textos.nome_curto || t.lema !== textos.lema;

	return (
		<div className="flex flex-col gap-6">
			<Card
				title="Nome e lema"
				description="Aparecem no site, no login e no rodapé dos documentos."
			>
				<div className="grid gap-4 sm:grid-cols-3">
					<Input
						label="Nome completo"
						value={t.nome}
						onChange={e => setT({ ...t, nome: e.target.value })}
						hint="Documentos e site."
					/>
					<Input
						label="Nome curto"
						value={t.nome_curto}
						onChange={e => setT({ ...t, nome_curto: e.target.value })}
						hint="Barra lateral e app no celular."
					/>
					<Input
						label="Lema"
						value={t.lema}
						onChange={e => setT({ ...t, lema: e.target.value })}
						hint="Uma frase curta."
					/>
				</div>
				<div className="mt-4 flex gap-2">
					<Button
						disabled={ocupado || !alterado || !t.nome.trim() || !t.lema.trim()}
						onClick={() => rodar(() => salvarTextosMarca(t), "Textos salvos")}
					>
						Salvar
					</Button>
					{alterado && (
						<Button variant="ghost" disabled={ocupado} onClick={() => setT(textos)}>
							Desfazer
						</Button>
					)}
				</div>
			</Card>

			<Card
				title="Logos"
				description="Cinco formatos, porque são cinco usos — não são tamanhos da mesma arte. PNG com fundo transparente, WebP ou SVG, até 2 MB."
			>
				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{FORMATOS_LOGO.map(formato => (
						<CaixaDeLogo
							key={formato}
							formato={formato}
							atual={logos[formato] ?? null}
							ocupado={ocupado}
							fundo={FUNDO[formato]}
							aoSalvar={entrada => rodar(() => salvarLogo(entrada), "Logo salva")}
							aoRemover={() => rodar(() => removerLogo(formato), "Logo removida")}
							aoFalhar={msg => showToast(msg, "error")}
						/>
					))}
				</div>

				<p className="mt-5 text-xs text-mid-gray">
					A <strong className="font-medium text-ink">horizontal para fundo escuro</strong>{" "}
					não é um detalhe: o sistema abre no tema escuro, e uma logo preta sobre a barra
					lateral azul-marinho simplesmente some. Se a sua logo já é clara, suba o mesmo
					arquivo nos dois.
				</p>
			</Card>
		</div>
	);
}

function CaixaDeLogo({
	formato,
	atual,
	ocupado,
	fundo,
	aoSalvar,
	aoRemover,
	aoFalhar,
}: {
	readonly formato: FormatoLogo;
	readonly atual: LogoDaMarca | null;
	readonly ocupado: boolean;
	readonly fundo: string;
	readonly aoSalvar: (e: {
		formato: FormatoLogo;
		url: string;
		caminho: string;
		descricao?: string;
		largura?: number | null;
		altura?: number | null;
	}) => void;
	readonly aoRemover: () => void;
	readonly aoFalhar: (msg: string) => void;
}) {
	const entrada = useRef<HTMLInputElement>(null);
	const [enviando, setEnviando] = useState(false);
	const info = LOGO_DESCRICAO[formato];

	async function enviar(arquivo: File) {
		if (!ACEITOS.includes(arquivo.type)) {
			aoFalhar("Use PNG, WebP, SVG, JPEG ou ICO.");
			return;
		}
		if (arquivo.size > MAX) {
			aoFalhar("A imagem precisa ter no máximo 2 MB.");
			return;
		}

		setEnviando(true);
		try {
			const supabase = createClient();
			const ext = arquivo.name.split(".").pop()?.toLowerCase() ?? "png";
			// Nome fixo por formato: subir de novo substitui, e o bucket não
			// vira um depósito de versões antigas que ninguém sabe qual é a boa.
			const caminho = `${formato.toLowerCase()}.${ext}`;

			const { error } = await supabase.storage
				.from(BUCKET)
				.upload(caminho, arquivo, { upsert: true, contentType: arquivo.type });
			if (error) throw new Error(error.message);

			const { data } = supabase.storage.from(BUCKET).getPublicUrl(caminho);
			const medidas = await medir(arquivo);

			aoSalvar({
				formato,
				url: data.publicUrl,
				caminho,
				largura: medidas?.largura ?? null,
				altura: medidas?.altura ?? null,
			});
		} catch (e) {
			aoFalhar(mensagemDeErro(e, "Não consegui enviar a imagem."));
		} finally {
			setEnviando(false);
			if (entrada.current) entrada.current.value = "";
		}
	}

	return (
		<div className="flex flex-col rounded-nested border border-hairline p-3">
			<p className="text-sm font-medium text-ink">{info.nome}</p>
			<p className="mt-0.5 text-xs text-mid-gray">{info.onde}</p>

			<div
				className={`mt-3 flex h-24 items-center justify-center overflow-hidden rounded-nested ${fundo}`}
			>
				{atual ? (
					// Sem `next/image`: o domínio do Storage mudaria de projeto para
					// projeto e teria de entrar na configuração do Next. São logos
					// de poucos KB, já no tamanho certo.
					// eslint-disable-next-line @next/next/no-img-element
					<img
						src={atual.url}
						alt={atual.descricao ?? info.nome}
						className="max-h-20 max-w-full object-contain"
					/>
				) : (
					<span className="text-xs text-mid-gray">sem arte</span>
				)}
			</div>

			{atual?.largura && atual.altura && (
				<p className="mt-2 text-center text-[11px] text-mid-gray tabular-nums">
					{atual.largura} × {atual.altura}
				</p>
			)}

			<div className="mt-3 flex gap-2">
				<input
					ref={entrada}
					type="file"
					accept={ACEITOS.join(",")}
					className="hidden"
					onChange={e => {
						const f = e.target.files?.[0];
						if (f) void enviar(f);
					}}
				/>
				<Button
					variant="outline"
					size="sm"
					className="flex-1"
					disabled={ocupado || enviando}
					onClick={() => entrada.current?.click()}
				>
					<Upload />
					{enviando ? "Enviando…" : atual ? "Trocar" : "Enviar"}
				</Button>
				{atual && (
					<Button
						variant="ghost"
						size="sm"
						aria-label={`Remover ${info.nome}`}
						disabled={ocupado || enviando}
						onClick={() => {
							if (!confirm(`Remover a logo “${info.nome}”?`)) return;
							aoRemover();
						}}
					>
						<Trash2 />
					</Button>
				)}
			</div>
		</div>
	);
}

/** Mede a imagem no navegador, só para a tela mostrar as dimensões. */
function medir(arquivo: File): Promise<{ largura: number; altura: number } | null> {
	if (arquivo.type === "image/svg+xml") return Promise.resolve(null);
	return new Promise(resolve => {
		const url = URL.createObjectURL(arquivo);
		const img = new window.Image();
		img.onload = () => {
			resolve({ largura: img.naturalWidth, altura: img.naturalHeight });
			URL.revokeObjectURL(url);
		};
		img.onerror = () => {
			resolve(null);
			URL.revokeObjectURL(url);
		};
		img.src = url;
	});
}
