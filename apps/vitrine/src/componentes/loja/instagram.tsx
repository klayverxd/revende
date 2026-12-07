import Image from "next/image";
import { INSTAGRAM } from "@/dados/instagram";
import { Insta, Seta } from "./arte";
import { Formas } from "./formas";
import { Revelar } from "./movimento";
import { Trilho } from "./trilho";

/**
 * A chamada do Instagram: as peças que acabaram de sair da impressora.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * POR QUE ELA EXISTE, e por que é a chamada MAIOR da página depois do herói.
 *
 * Quase todo mundo chega aqui pelo Instagram, e o site devolve pouquíssimo
 * para lá — um ícone de 20px no rodapé. Isso é desperdício nos dois sentidos:
 * quem veio do perfil não tem motivo para voltar e seguir, e quem chegou por
 * busca nunca vê a única prova de que isto é uma oficina de verdade com peça
 * saindo toda semana.
 *
 * E é prova de um tipo que o catálogo não dá. O catálogo mostra a peça
 * fotografada no melhor ângulo; o Reel mostra a peça na mão de alguém, na
 * mesa, no dia. Para um produto que as pessoas desconfiam que seja frágil ou
 * amador, ver a produção acontecendo vale mais do que qualquer adjetivo que a
 * gente escreva sobre ela.
 *
 * AS CAPAS SÃO NOSSAS. Nada de widget de terceiro — o porquê está em
 * `@/dados/instagram`. Aqui elas são `next/image` com `sizes` honesto, então
 * o celular baixa a versão de celular.
 *
 * O TRILHO É O MESMO do resto do site: setas no desktop, barra no celular,
 * borda desbotando. A alternativa — a esteira que anda sozinha, como na
 * referência — foi recusada: são LINKS, e alvo que se move é alvo que escapa
 * do dedo. A referência tem o mesmo defeito; não é motivo para repeti-lo.
 *
 * SEM FEED CONFIGURADO ela não some: vira a versão curta, com o convite e o
 * botão. Bloco que desaparece sozinho é bloco que ninguém percebe que falta.
 * ────────────────────────────────────────────────────────────────────────────
 */
export function ChamadaInstagram() {
	const { reels, url, perfil } = INSTAGRAM;

	return (
		<Revelar como="section" className="lj-navy lj-secao">
			<Formas arranjo="navy" />
			<div className="lj-pontos absolute inset-0 -z-10" aria-hidden="true" />

			<div className="lj-faixa">
				<div className="sm:flex sm:items-end sm:justify-between sm:gap-8">
					<div>
						<p className="lj-olho">@{perfil}</p>
						<h2 className="lj-h2 mt-2 max-w-[18ch]">
							Veja as peças que acabaram de sair da impressora
						</h2>
						<p className="lj-corpo mt-3 max-w-prose">
							Todo dia sai coisa nova daqui, e quase nada chega ao site no mesmo dia.
							No Instagram a gente mostra na hora — inclusive o que foi feito sob
							medida para alguém.
						</p>
					</div>
					<a
						className="lj-btn lj-btn-claro mt-6 flex-none sm:mt-0"
						href={url}
						target="_blank"
						rel="noopener noreferrer"
					>
						<Insta tamanho={18} />
						Seguir no Instagram
					</a>
				</div>
			</div>

			{reels.length > 0 && (
				<Trilho className="mt-7" rotulo="vídeos">
					{reels.map(r => (
						<a
							key={r.id}
							className="lj-reel"
							href={r.permalink}
							target="_blank"
							rel="noopener noreferrer"
							aria-label={`Ver no Instagram: ${r.legenda}`}
						>
							<Image
								src={r.capa}
								alt=""
								width={270}
								height={480}
								sizes="(max-width: 640px) 45vw, 230px"
							/>
							<span className="lj-reel-selo" aria-hidden="true">
								<Insta tamanho={16} />
							</span>
						</a>
					))}
				</Trilho>
			)}

			{reels.length === 0 && (
				<div className="lj-faixa mt-6">
					<a className="lj-link" href={url} target="_blank" rel="noopener noreferrer">
						Ver o perfil
						<Seta />
					</a>
				</div>
			)}
		</Revelar>
	);
}
