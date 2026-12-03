"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";

/**
 * A imagem grande, por cima de tudo — o visualizador de anexos e fotos.
 *
 * A miniatura do anexo é 4:3 e corta a foto no meio; e a referência que o
 * cliente mandou é justamente o que precisa ser OLHADO antes de imprimir.
 * Até aqui, ver a imagem inteira exigia abrir a URL assinada noutra aba, o
 * que tira a pessoa do card e devolve uma página só com a foto, sem nome,
 * sem a de antes nem a de depois.
 *
 * **É a única peça do sistema que não troca de cor com o tema**, e é de
 * propósito: o assunto é a foto, e um véu claro por trás dela brilha mais que
 * ela. Por isso o fundo é preto nos dois temas e os controles são brancos
 * fixos — `--color-ink` no tema escuro é quase branco e sumiria aqui.
 * Registrado em `docs/design-decisoes.md`.
 */

export interface ImagemVisualizavel {
	readonly id: string;
	/** Assinada no servidor; os buckets são privados. */
	readonly url: string;
	readonly nome: string;
}

interface Props {
	readonly imagens: readonly ImagemVisualizavel[];
	/** Qual está aberta. `null` fecha o visualizador. */
	readonly indice: number | null;
	readonly onFechar: () => void;
	readonly onIr: (indice: number) => void;
}

/** Controles sobre o preto: brancos fixos, fora do sistema de temas. */
const CONTROLE =
	"pointer-events-auto grid cursor-pointer place-items-center rounded-control bg-white/10 text-white outline-none transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export default function VisualizadorImagem({
	imagens,
	indice,
	onFechar,
	onIr,
}: Readonly<Props>) {
	const painelRef = useRef<HTMLDivElement>(null);
	const aberto = indice !== null;

	/**
	 * Tudo o que o atalho de teclado precisa saber fica numa ref, para o efeito
	 * depender só de `aberto`. É a mesma razão do `Modal`: `onFechar` costuma
	 * ser uma arrow function escrita no JSX, nova a cada render — um efeito
	 * que dependesse dela re-rodaria sempre e roubaria o foco de volta.
	 */
	const atalhos = useRef({ imagens, indice, onFechar, onIr });
	atalhos.current = { imagens, indice, onFechar, onIr };

	useEffect(() => {
		if (!aberto) return;

		const anterior = document.activeElement as HTMLElement | null;

		const aoTeclar = (e: KeyboardEvent) => {
			const { imagens: lista, indice: i, onFechar: fechar, onIr: ir } = atalhos.current;
			if (e.key === "Escape") {
				fechar();
				return;
			}
			if (i === null || lista.length < 2) return;
			if (e.key === "ArrowRight") {
				e.preventDefault();
				ir((i + 1) % lista.length);
			} else if (e.key === "ArrowLeft") {
				e.preventDefault();
				ir((i - 1 + lista.length) % lista.length);
			}
		};

		document.addEventListener("keydown", aoTeclar);
		document.body.style.overflow = "hidden";
		painelRef.current?.focus();

		return () => {
			document.removeEventListener("keydown", aoTeclar);
			document.body.style.overflow = "";
			// Devolve o foco à miniatura que abriu — sem isto ele volta para o
			// começo da página, e quem usa teclado perde o lugar na grade.
			anterior?.focus?.();
		};
	}, [aberto]);

	if (indice === null) return null;
	const atual = imagens[indice];
	if (!atual) return null;

	const varias = imagens.length > 1;
	const irPara = (passo: number) =>
		onIr((indice + passo + imagens.length) % imagens.length);

	return (
		<div className="fixed inset-0 z-50">
			{/* Clicar no vazio fecha. É um botão, e não um div com onClick, para
			    continuar acessível — o mesmo arranjo do `Modal`. */}
			<button
				type="button"
				aria-label="Fechar"
				tabIndex={-1}
				onClick={onFechar}
				className="absolute inset-0 cursor-default bg-black/90"
			/>

			{/* O painel cobre a tela inteira, então ele deixa o clique passar;
			    só os controles e a foto recebem toque. */}
			<div
				ref={painelRef}
				role="dialog"
				aria-modal="true"
				aria-label={`Visualizando ${atual.nome}`}
				tabIndex={-1}
				className="pointer-events-none relative z-10 flex h-full w-full flex-col outline-none"
			>
				<div className="pointer-events-auto flex items-center justify-between gap-3 px-3 py-3 sm:px-4">
					<p className="min-w-0 truncate text-sm text-white/90">
						{atual.nome}
						{varias && (
							<span className="text-white/60">
								{" · "}
								{indice + 1} de {imagens.length}
							</span>
						)}
					</p>
					<div className="flex shrink-0 items-center gap-1">
						<a
							href={atual.url}
							target="_blank"
							rel="noreferrer"
							title="Abrir em outra aba"
							aria-label="Abrir em outra aba"
							className={`${CONTROLE} size-11`}
						>
							<ExternalLink className="size-4" aria-hidden />
						</a>
						<button
							type="button"
							onClick={onFechar}
							aria-label="Fechar"
							className={`${CONTROLE} size-11`}
						>
							<X className="size-5" aria-hidden />
						</button>
					</div>
				</div>

				<div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-4 sm:px-16">
					<Image
						key={atual.id}
						src={atual.url}
						alt={atual.nome}
						width={1600}
						height={1200}
						unoptimized
						className="pointer-events-auto h-auto max-h-full w-auto max-w-full rounded-nested object-contain motion-safe:animate-[zoomIn_0.15s_ease-out]"
					/>

					{varias && (
						<>
							<button
								type="button"
								onClick={() => irPara(-1)}
								aria-label="Imagem anterior"
								className={`${CONTROLE} absolute top-1/2 left-2 size-11 -translate-y-1/2`}
							>
								<ChevronLeft className="size-5" aria-hidden />
							</button>
							<button
								type="button"
								onClick={() => irPara(1)}
								aria-label="Próxima imagem"
								className={`${CONTROLE} absolute top-1/2 right-2 size-11 -translate-y-1/2`}
							>
								<ChevronRight className="size-5" aria-hidden />
							</button>
						</>
					)}
				</div>
			</div>
		</div>
	);
}
