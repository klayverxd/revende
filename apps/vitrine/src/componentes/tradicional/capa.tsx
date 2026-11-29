"use client";

import type { TemaId } from "@/dados/catalogo";
import { MotivoTema, ReguaCamadas } from "./arte";
import { useAoEntrar } from "./ao-entrar";

/**
 * Capa divisória de seção.
 *
 * É um quadro: fundo da época, moldura dupla fina, tudo centrado. O conteúdo
 * "imprime" de baixo para cima uma única vez, quando a capa entra na tela —
 * a mesma animação da peça saindo da máquina, aplicada ao texto.
 *
 * Tudo o que a época muda está em três tokens (`--tema-capa`,
 * `--tema-capa-tinta`, `--tema-destaque`) e no motivo. A forma da capa, a
 * tipografia e o botão são os mesmos em dezembro e em outubro.
 */
export function CapaSecao({
	tema,
	sobrancelha,
	titulo,
	subtitulo,
	chamada,
	href = "#grade",
}: {
	tema: TemaId;
	sobrancelha: string;
	titulo: string;
	subtitulo: string;
	chamada: string;
	href?: string;
}) {
	const entrada = useAoEntrar<HTMLDivElement>();

	return (
		<div ref={entrada.ref} data-tema={tema} className="t-capa camadas">
			<div className={entrada.visivel ? "imprimindo" : undefined}>
				<span style={{ color: "var(--tema-destaque)" }} className="inline-flex">
					<MotivoTema tema={tema} tamanho={30} />
				</span>

				<p className="t-sobrancelha mt-1.5">{sobrancelha}</p>

				<h2 className="mt-1.5">{titulo}</h2>

				<p className="mx-auto mt-2 max-w-[44ch] text-[17px]" style={{ color: "inherit" }}>
					{subtitulo}
				</p>

				<div className="mx-auto mt-4 max-w-[320px]">
					<ReguaCamadas motivo={<MotivoTema tema={tema} tamanho={14} />} />
				</div>

				<a href={href} className="t-botao t-botao--principal mt-4 w-full max-w-[280px]">
					{chamada}
				</a>
			</div>
		</div>
	);
}
