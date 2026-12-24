"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Database, FileText, ImagePlus, Star, Upload, X } from "lucide-react";
import {
	Button,
	Card,
	EmptyState,
	VisualizadorImagem,
	useToast,
} from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { definirCapa, removerAnexo, salvarAnexo } from "../anexoActions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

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

/** O que o bucket aceita. Vale para o seletor, para o Ctrl+V e para o arrastar. */
const aceito = (tipo: string) =>
  tipo.startsWith("image/") || tipo === "application/pdf";

/**
 * A extensão do arquivo — e por que não basta `nome.split(".").pop()`.
 *
 * Um print colado com Ctrl+V chega como `image.png` no Chrome e **sem nome
 * nenhum** em outros navegadores. Sem nome, o `split` devolvia a string
 * inteira (vazia) e o caminho no Storage terminava em ponto, que é um arquivo
 * que depois ninguém consegue abrir.
 */
function extensaoDe(arquivo: File): string {
  const doNome = arquivo.name.includes(".")
    ? arquivo.name.split(".").pop()?.toLowerCase()
    : "";
  if (doNome) return doNome;
  const doTipo = arquivo.type.split("/")[1]?.split("+")[0];
  return doTipo || "bin";
}

/** Nome visível de um arquivo que veio sem nome (print colado). */
function nomeDe(arquivo: File): string {
  if (arquivo.name) return arquivo.name;
  const agora = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");
  return `colado-${dois(agora.getHours())}${dois(agora.getMinutes())}${dois(
    agora.getSeconds()
  )}.${extensaoDe(arquivo)}`;
}

/**
 * Os arquivos de um `paste` ou de um `drop`.
 *
 * `items` é o caminho do Ctrl+V (o print não é um arquivo do disco); `files`
 * é o caminho do arrastar e do "copiar" no Explorer. Os dois existem, e qual
 * vem preenchido depende do navegador e da origem — então olha os dois.
 */
function arquivosDe(dados: DataTransfer | null): File[] {
  if (!dados) return [];
  const achados: File[] = [];

  for (const item of Array.from(dados.items ?? [])) {
    if (item.kind !== "file") continue;
    const arquivo = item.getAsFile();
    if (arquivo && aceito(arquivo.type)) achados.push(arquivo);
  }
  if (achados.length > 0) return achados;

  return Array.from(dados.files ?? []).filter(f => aceito(f.type));
}

/** O cursor está num campo de texto? Lá o Ctrl+V de TEXTO é dele. */
function editandoTexto(): boolean {
  const alvo = document.activeElement as HTMLElement | null;
  if (!alvo) return false;
  return (
    alvo.tagName === "INPUT" ||
    alvo.tagName === "TEXTAREA" ||
    alvo.isContentEditable
  );
}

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
	/** Qual imagem está aberta em tamanho grande. `null` = nenhuma. */
	const [vendo, setVendo] = useState<number | null>(null);

	async function enviar(entrada: FileList | readonly File[], rotulo = "Anexo") {
		const arquivos = Array.from(entrada);
		if (arquivos.length === 0) return;

		setEnviando(true);
		try {
			const supabase = createClient();
			for (const file of arquivos) {
				const nome = nomeDe(file);
				if (file.size > MAX) {
					showToast(`${nome} passa de 10 MB`, "error");
					continue;
				}
				// O caminho começa pelo pedido: a action recusa qualquer outro.
				const caminho = `${pedidoId}/${globalThis.crypto.randomUUID()}.${extensaoDe(file)}`;

				const { error } = await supabase.storage
					.from(BUCKET)
					.upload(caminho, file, { contentType: file.type });
				if (error) throw new Error(error.message);

				await salvarAnexo({
					pedidoId,
					caminho,
					nome,
					tipo: file.type || undefined,
					tamanhoBytes: file.size,
				});
			}
			showToast(
				arquivos.length === 1 ? `${rotulo} enviado` : `${rotulo}s enviados`,
				"success"
			);
		} catch (err) {
			showToast(
				mensagemDeErro(err, "Não foi possível enviar"),
				"error",
			);
		} finally {
			setEnviando(false);
			if (inputRef.current) inputRef.current.value = "";
		}
	}

	/**
	 * Ctrl+V em qualquer lugar do card anexa a imagem.
	 *
	 * O print do WhatsApp é o anexo mais comum, e salvá-lo em disco só para
	 * depois escolher no seletor são quatro passos para um gesto que o sistema
	 * operacional já resolveu. O ouvinte fica na janela porque o card inteiro é
	 * a área de colar — não só este painel, que costuma estar fora da tela
	 * quando a pessoa está lendo a descrição.
	 *
	 * **Só intercepta quando há imagem.** Colar texto continua sendo colar
	 * texto; e se o cursor está num campo e o clipboard traz texto junto (o
	 * caso de copiar de um editor), o campo tem prioridade — ali a pessoa está
	 * escrevendo, não anexando.
	 */
	const enviarRef = useRef(enviar);
	useEffect(() => {
		enviarRef.current = enviar;
	});

	useEffect(() => {
		if (pendente) return;

		function aoColar(evento: ClipboardEvent) {
			const dados = evento.clipboardData;
			const arquivos = arquivosDe(dados);
			if (arquivos.length === 0) return;
			if (editandoTexto() && dados?.getData("text/plain")) return;

			evento.preventDefault();
			void enviarRef.current(arquivos, "Imagem colada");
		}

		window.addEventListener("paste", aoColar);
		return () => window.removeEventListener("paste", aoColar);
	}, [pendente]);

	/**
	 * Arrastar e soltar. O estado vazio prometia isso desde que nasceu e nunca
	 * tinha sido ligado — a promessa veio antes da implementação.
	 */
	const [arrastando, setArrastando] = useState(false);

	function temArquivo(evento: React.DragEvent) {
		return Array.from(evento.dataTransfer.types).includes("Files");
	}

	async function acao(fn: () => Promise<unknown>, ok: string) {
		try {
			await fn();
			showToast(ok, "success");
		} catch (err) {
			showToast(mensagemDeErro(err, "Não foi possível"), "error");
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

	/**
	 * As imagens, na ordem da grade — é por esta lista que as setas do
	 * visualizador andam. PDF fica de fora: ele abre direto noutra aba, porque
	 * mostrar a primeira página dentro de um modal não é ver o arquivo.
	 */
	const galeria = anexos.flatMap(a =>
		a.url && a.tipo?.startsWith("image/")
			? [{ id: a.anexoId, url: a.url, nome: a.nome }]
			: [],
	);
	const ondeNaGaleria = new Map(galeria.map((img, i) => [img.id, i]));

	return (
		<div
			className="relative"
			onDragOver={e => {
				if (!temArquivo(e)) return;
				e.preventDefault();
				setArrastando(true);
			}}
			onDragLeave={e => {
				// Só larga o destaque ao sair do painel inteiro: `dragleave` dispara
				// ao cruzar cada filho, e sem isto a moldura piscava.
				if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
				setArrastando(false);
			}}
			onDrop={e => {
				if (!temArquivo(e)) return;
				e.preventDefault();
				setArrastando(false);
				void enviar(arquivosDe(e.dataTransfer));
			}}
		>
		{arrastando && (
			<div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-card border-2 border-dashed border-accent bg-canvas/90">
				<span className="flex items-center gap-2 text-sm font-medium text-accent">
					<Upload aria-hidden className="size-4" />
					Solte para anexar
				</span>
			</div>
		)}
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
					descricao="Cole com Ctrl+V, arraste para cá ou toque em Anexar."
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
					{anexos.map(a => {
						const naGaleria = ondeNaGaleria.get(a.anexoId);
						return (
							<li
								key={a.anexoId}
								className="group relative overflow-hidden rounded-nested border border-hairline bg-canvas"
							>
								{a.url && naGaleria !== undefined ? (
									<button
										type="button"
										onClick={() => setVendo(naGaleria)}
										title="Ver em tamanho grande"
										aria-label={`Ver ${a.nome} em tamanho grande`}
										className="block w-full cursor-zoom-in outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
									>
										<Image
											src={a.url}
											alt={a.nome}
											width={400}
											height={300}
											unoptimized
											className="aspect-[4/3] w-full object-cover transition-transform duration-200 motion-safe:group-hover:scale-[1.03]"
										/>
									</button>
								) : a.url ? (
									<a
										href={a.url}
										target="_blank"
										rel="noreferrer"
										className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-2 text-center outline-none transition-colors hover:bg-surface-alt focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
									>
										<FileText className="size-6 text-mid-gray" aria-hidden />
										<span className="line-clamp-2 text-xs text-ink/75">{a.nome}</span>
										<span className="text-[0.625rem] font-medium text-accent">Abrir</span>
									</a>
								) : (
									<span className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-1 px-2 text-center">
										<FileText className="size-6 text-mid-gray" aria-hidden />
										<span className="line-clamp-2 text-xs text-ink/75">{a.nome}</span>
									</span>
								)}

								{a.ehCapa && (
									<span className="pointer-events-none absolute top-2 left-2 z-10 rounded-control bg-primary px-1.5 py-0.5 text-[0.625rem] font-semibold text-white">
										capa
									</span>
								)}

								<span className="absolute top-2 right-2 z-10 flex gap-1">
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
						);
					})}
				</ul>
			)}
		</Card>

			<VisualizadorImagem
				imagens={galeria}
				indice={vendo}
				onFechar={() => setVendo(null)}
				onIr={setVendo}
			/>
		</div>
	);
}
