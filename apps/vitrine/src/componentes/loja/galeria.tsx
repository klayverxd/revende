"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { Produto } from "@/dados/loja";
import { Peca } from "./arte";

type Midia = { tipo: "foto" | "video"; src: string };

/** Fotos primeiro, na ordem do cadastro; o vídeo, se houver, por último. */
function midiasDe(produto: Produto): Midia[] {
	const fotos: Midia[] = (produto.fotos ?? []).map(src => ({ tipo: "foto", src }));
	return produto.video ? [...fotos, { tipo: "video", src: produto.video }] : fotos;
}

/**
 * A galeria da ficha: a peça grande e, quando há mais de uma mídia, as
 * miniaturas embaixo.
 *
 * O VÍDEO TOCA SOZINHO, MUDO E EM LAÇO, como no Instagram, de onde vem quase
 * todo mundo — e por isso mesmo precisa de um botão de pausa à vista:
 * movimento que dura mais de cinco segundos sem como parar é o que a WCAG
 * (2.2.2) proíbe, e é o que incomoda quem lê a descrição ao lado. Os
 * controles nativos resolveriam, mas desenham uma barra cinza por cima da
 * peça; um botão redondo só diz o necessário.
 *
 * O vídeo só existe na página quando está escolhido. Montado escondido, ele
 * baixaria megabytes para quem nunca toca na miniatura.
 *
 * O selo de desconto vem de fora (`selo`) porque mora dentro da moldura, e a
 * moldura agora é daqui.
 */
export function GaleriaProduto({
	produto,
	selo,
}: {
	produto: Produto;
	selo?: React.ReactNode;
}) {
	const midias = midiasDe(produto);
	const [atual, setAtual] = useState(0);
	const [pausado, setPausado] = useState(false);
	const video = useRef<HTMLVideoElement>(null);
	const midia = midias[atual];

	function alternarVideo() {
		const v = video.current;
		if (!v) return;
		if (v.paused) {
			void v.play();
			setPausado(false);
		} else {
			v.pause();
			setPausado(true);
		}
	}

	return (
		<div>
			<div className="lj-moldura">
				{selo}
				<div className="lj-palco camadas" data-midia={midia?.tipo ?? "desenho"}>
					{!midia && <Peca forma={produto.forma} titulo={produto.nome} />}

					{midia?.tipo === "foto" && (
						<Image
							key={midia.src}
							src={midia.src}
							alt={produto.nome}
							fill
							priority={atual === 0}
							sizes="(max-width: 1024px) 100vw, 600px"
							className="lj-foto lj-foto-troca"
						/>
					)}

					{midia?.tipo === "video" && (
						<>
							<video
								key={midia.src}
								ref={video}
								className="lj-foto lj-foto-troca"
								src={midia.src}
								autoPlay
								muted
								loop
								playsInline
								aria-label={`Vídeo: ${produto.nome}`}
							/>
							<button
								type="button"
								className="lj-pausa"
								onClick={alternarVideo}
								aria-label={pausado ? "Continuar o vídeo" : "Pausar o vídeo"}
							>
								<IconePausa pausado={pausado} />
							</button>
						</>
					)}
				</div>
			</div>

			{midias.length > 1 && (
				<div className="lj-miniaturas" role="group" aria-label="Fotos do produto">
					{midias.map((m, i) => (
						<button
							key={m.src}
							type="button"
							className="lj-miniatura"
							aria-pressed={i === atual}
							aria-label={m.tipo === "video" ? "Ver o vídeo" : `Ver a foto ${i + 1}`}
							onClick={() => {
								setAtual(i);
								setPausado(false);
							}}
						>
							{m.tipo === "foto" ? (
								<Image src={m.src} alt="" fill sizes="64px" className="lj-foto" />
							) : (
								<span className="lj-miniatura-video" aria-hidden="true">
									<IconePausa pausado />
								</span>
							)}
						</button>
					))}
				</div>
			)}
		</div>
	);
}

/** Pausa (duas barras) ou play (triângulo) — o desenho diz o que o toque faz. */
export function IconePausa({ pausado }: { pausado: boolean }) {
	return (
		<svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" focusable="false">
			{pausado ? (
				<path d="M8 5.5v13l11-6.5z" fill="currentColor" />
			) : (
				<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" />
			)}
		</svg>
	);
}
