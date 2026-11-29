"use client";

import { useRef, useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto, IconePrazo } from "./arte";

/**
 * O cartão de produto da direção tradicional.
 *
 * Simétrico, de moldura fina, com a peça centrada — ilustração de catálogo.
 * O que ele tem e a prateleira não tem é o **prazo daquela peça**, impresso
 * junto do preço. Não é "entrega rápida": é "pronto em 10 a 15 dias", porque
 * a miniatura é pintada à mão e leva isso mesmo.
 *
 * Quatro estados: normal, pressionado (que é o hover do dedo), promoção e
 * esgotado. O esgotado não some e não mente: continua com preço, prazo e um
 * botão que serve para alguma coisa.
 */
export function CartaoProduto({
	produto,
	aoAdicionar,
	aoAvisar,
	pressionado = false,
	noTrilho = false,
}: {
	produto: Produto;
	aoAdicionar: (p: Produto) => void;
	aoAvisar?: (p: Produto) => void;
	pressionado?: boolean;
	noTrilho?: boolean;
}) {
	const [tocando, setTocando] = useState(false);
	const [comprimindo, setComprimindo] = useState(false);
	const relogio = useRef<number | null>(null);

	const emOferta = produto.precoDe !== null && produto.precoDe > produto.preco;
	const ativo = pressionado || tocando;

	function adicionar() {
		setComprimindo(true);
		if (relogio.current) window.clearTimeout(relogio.current);
		relogio.current = window.setTimeout(() => setComprimindo(false), 160);
		aoAdicionar(produto);
	}

	return (
		<article
			className={`t-cartao${noTrilho ? " t-cartao--trilho" : ""}`}
			data-pressionado={ativo ? "true" : "false"}
			data-esgotado={produto.esgotado ? "true" : "false"}
			onPointerDown={() => setTocando(true)}
			onPointerUp={() => setTocando(false)}
			onPointerCancel={() => setTocando(false)}
			onPointerLeave={() => setTocando(false)}
		>
			<div className="t-arte camadas">
				{emOferta && <span className="t-etiqueta">Oferta</span>}
				<ArteProduto produtoId={produto.id} cor={produto.cores[0]} />
				{produto.esgotado && <span className="t-faixa-esgotado">Esgotado</span>}
			</div>

			<div className="mt-2.5 flex flex-1 flex-col text-center">
				<p className="t-sobrancelha" style={{ color: "var(--t-suave)" }}>
					{produto.categoria}
				</p>
				<h3 className="t-nome mt-1">{produto.nome}</h3>

				<p className="t-prazo mt-1.5 justify-center">
					<IconePrazo tamanho={15} />
					<span>
						Pronto em <strong>{produto.prazo}</strong>
					</span>
				</p>

				<div className="mt-2">
					{emOferta && produto.precoDe !== null && (
						<p className="t-preco-de">{preco(produto.precoDe)}</p>
					)}
					<p className={`t-preco${emOferta ? " t-preco--oferta" : ""}`}>{preco(produto.preco)}</p>
					{emOferta && produto.precoDe !== null && (
						<p className="t-prazo mt-0.5 justify-center">
							<span>economia de {preco(produto.precoDe - produto.preco)}</span>
						</p>
					)}
				</div>

				<div className="mt-auto pt-3">
					{produto.esgotado ? (
						/* Curto de propósito: a 360px "Avisar quando voltar" quebra em três
						   linhas e estica o cartão. A frase inteira fica no rótulo de
						   acessibilidade e no aviso que aparece depois. */
						<button
							type="button"
							className="t-botao t-botao--discreto w-full"
							aria-label={`Avisar quando ${produto.nome} voltar`}
							onClick={() => aoAvisar?.(produto)}
						>
							Avise-me
						</button>
					) : (
						<button
							type="button"
							className="t-botao t-botao--principal w-full"
							data-pressionado={comprimindo ? "true" : "false"}
							onClick={adicionar}
						>
							Adicionar
						</button>
					)}
				</div>
			</div>
		</article>
	);
}

/** O cartão enquanto a página carrega: as linhas de camada no lugar da peça. */
export function CartaoEsqueleto() {
	return (
		<div className="t-cartao t-cartao--trilho" aria-hidden="true">
			<div className="t-arte camadas t-esqueleto" style={{ aspectRatio: "1 / 1" }} />
			<div className="mt-3 flex flex-col items-center gap-2">
				<div className="t-esqueleto h-4 w-4/5" />
				<div className="t-esqueleto h-4 w-2/5" />
				<div className="t-esqueleto mt-1 h-12 w-full" />
			</div>
		</div>
	);
}
