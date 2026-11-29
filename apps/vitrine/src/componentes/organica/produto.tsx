"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, Bico, nomeCor } from "./arte";

/**
 * Trecho da página de produto.
 *
 * O seletor de cor não é enfeite: a amostra redonda é um carretel de filamento
 * e a peça desenhada ao lado troca de cor junto, com transição. É a promessa
 * mais concreta da oficina — "sai na cor que você escolher".
 */
export function TrechoProduto({
	produto,
	cor,
	aoTrocarCor,
	aoAdicionar,
}: {
	produto: Produto;
	cor: string;
	aoTrocarCor: (c: string) => void;
	aoAdicionar: (p: Produto, cor: string) => void;
}) {
	const [comprimindo, setComprimindo] = useState(false);
	const relogio = useRef<number | null>(null);

	useEffect(() => {
		return () => {
			if (relogio.current !== null) window.clearTimeout(relogio.current);
		};
	}, []);

	function adicionar() {
		setComprimindo(true);
		if (relogio.current !== null) window.clearTimeout(relogio.current);
		relogio.current = window.setTimeout(() => setComprimindo(false), 200);
		aoAdicionar(produto, cor);
	}

	return (
		<div className="o-bloco overflow-hidden p-4 sm:p-6">
			<div className="grid gap-5 sm:grid-cols-2 sm:items-center sm:gap-8">
				<div className="relative">
					<div
						className="o-moldura camadas"
						style={{ backgroundColor: "var(--o-creme)" }}
					>
						{/* a troca de cor é só uma mudança de fill: nada recarrega */}
						<div key={cor} className="o-entra h-full w-full">
							<ArteProduto id={produto.id} cor={cor} />
						</div>
					</div>
					<span className="o-pilula absolute bottom-2 left-2 text-[14px]">
						<span className="o-destaque">
							<Bico tamanho={18} />
						</span>
						na cor {nomeCor(cor).toLowerCase()}
					</span>
				</div>

				<div>
					<p className="o-suave text-[15px] font-semibold uppercase tracking-[0.12em]">
						{produto.categoria}
					</p>
					<h3 className="mt-1 text-[clamp(1.5rem,6vw,2rem)]">{produto.nome}</h3>
					<p className="mt-2 text-[17px]">{produto.descricao}</p>

					<div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
						<span className="o-preco o-preco--grande">{preco(produto.preco)}</span>
						<span className="o-suave text-[15px]">
							ou 3x de {preco(produto.preco / 3)} sem juros
						</span>
					</div>

					<div className="mt-4 flex flex-wrap gap-2">
						<span className="o-pilula">Pronto em {produto.prazo}</span>
						<span className="o-pilula">{produto.medidas}</span>
					</div>

					<div className="mt-5">
						<p className="font-semibold">
							Cor do filamento:{" "}
							<span className="o-destaque">{nomeCor(cor)}</span>
						</p>
						<div className="mt-2 flex flex-wrap gap-3" role="group" aria-label="Cor do filamento">
							{produto.cores.map(c => (
								<button
									key={c}
									type="button"
									className="o-cor"
									style={{ "--cor": c } as CSSProperties}
									aria-pressed={c === cor}
									aria-label={nomeCor(c)}
									onClick={() => aoTrocarCor(c)}
								/>
							))}
						</div>
					</div>

					<button
						type="button"
						className={`o-botao o-botao--principal mt-6 w-full${comprimindo ? " o-comprime" : ""}`}
						onClick={adicionar}
					>
						Adicionar ao carrinho
					</button>
					<p className="o-suave mt-3 text-[15px]">
						A gente imprime, lixa e confere peça por peça antes de mandar.
					</p>
				</div>
			</div>
		</div>
	);
}
