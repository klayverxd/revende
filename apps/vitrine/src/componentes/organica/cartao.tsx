"use client";

import { useEffect, useRef, useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./arte";

/**
 * Card de produto da direção orgânica.
 *
 * A moldura é um blob e ela se deforma junto com o card: ao passar o mouse
 * **e** ao encostar o dedo, porque no celular ninguém tem hover. O botão de
 * adicionar é redondo, de 48px, e fica na faixa de baixo do card — o polegar
 * chega nele sem cobrir o preço.
 */
export function CartaoProduto({
	produto,
	aoAdicionar,
	pressionado = false,
	cor,
	variante = 0,
}: {
	produto: Produto;
	aoAdicionar: (p: Produto) => void;
	/** força o estado pressionado — usado na vitrine de estados */
	pressionado?: boolean;
	/** cor do filamento, quando a escolha vem de fora do card */
	cor?: string;
	/** alterna o raio da moldura para a grade não virar fileira de círculos */
	variante?: number;
}) {
	const [tocando, setTocando] = useState(false);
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
		aoAdicionar(produto);
	}

	const desconto =
		produto.precoDe && produto.precoDe > produto.preco
			? Math.round((1 - produto.preco / produto.precoDe) * 100)
			: 0;

	return (
		<article
			className={`o-cartao${pressionado || tocando ? " o-pressionado" : ""}`}
			onPointerDown={() => setTocando(true)}
			onPointerUp={() => setTocando(false)}
			onPointerCancel={() => setTocando(false)}
			onPointerLeave={() => setTocando(false)}
		>
			<div className="relative">
				{desconto > 0 && !produto.esgotado && <span className="o-selo">-{desconto}%</span>}
				{produto.esgotado && <span className="o-selo o-selo--esgotado">Esgotado</span>}
				<div
					className={`o-moldura camadas${variante % 2 === 1 ? " o-moldura--b" : ""}${
						produto.esgotado ? " o-moldura--apagada" : ""
					}`}
				>
					<ArteProduto id={produto.id} cor={cor ?? produto.cores[0]} />
				</div>
			</div>

			<div className="flex flex-col gap-1">
				<p className="o-nome">{produto.nome}</p>
				<p className="o-suave text-[15px] leading-tight">
					{produto.esgotado ? "Volta em breve" : `Pronto em ${produto.prazo}`}
				</p>
			</div>

			<div className="mt-auto flex items-end justify-between gap-2">
				<div>
					{desconto > 0 && <p className="o-preco-de">{preco(produto.precoDe ?? 0)}</p>}
					<p className={`o-preco${desconto > 0 ? " text-[color:var(--o-promo)]" : ""}`}>
						{preco(produto.preco)}
					</p>
				</div>
				<button
					type="button"
					className={`o-mais${comprimindo ? " o-comprime" : ""}`}
					disabled={produto.esgotado}
					onClick={adicionar}
					aria-label={
						produto.esgotado
							? `${produto.nome} está esgotado`
							: `Adicionar ${produto.nome} ao carrinho`
					}
				>
					<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
						<path
							d="M12 6v12M6 12h12"
							stroke="currentColor"
							strokeWidth="2.8"
							strokeLinecap="round"
						/>
					</svg>
				</button>
			</div>
		</article>
	);
}
