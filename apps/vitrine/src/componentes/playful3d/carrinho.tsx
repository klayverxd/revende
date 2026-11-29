"use client";

/**
 * Carrinho: barra inferior fixa, gaveta e aviso.
 *
 * A barra mora na zona do polegar e tem as duas ações que importam — ver o
 * carrinho e pedir no WhatsApp — com 48 px de altura cada e espaço entre elas.
 * É a primeira coisa desenhada da página e a única que não rola.
 *
 * O ícone do carrinho é a caixa da oficina, no mesmo isométrico de todas as
 * outras peças: mais uma vez, o 3D é do produto, não é enfeite.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { linkWhatsApp, preco, type Produto } from "@/dados/catalogo";
import { Botao, BotaoLink } from "./botao";
import { usePulo } from "./ganchos";
import { bloco } from "./iso";

export interface Linha {
	produto: Produto;
	qtd: number;
}

const CAIXA = bloco({ l: 22, p: 22, a: 15 });

function IconeCaixa() {
	return (
		<svg viewBox="-24 -30 48 44" className="p3-icone-caixa" aria-hidden="true" focusable="false">
			<g className="p3-tom" style={{ "--p3-cor": "var(--color-marca)" } as CSSProperties}>
				<polygon points={CAIXA.esq} className="p3-f p3-f-esq" />
				<polygon points={CAIXA.esq} className="p3-cam p3-cam-esq p3-cam-claro" />
				<polygon points={CAIXA.dir} className="p3-f p3-f-dir" />
				<polygon points={CAIXA.topo} className="p3-f p3-f-topo" />
			</g>
		</svg>
	);
}

/** Lista de produtos repetida pela quantidade — é o que o WhatsApp espera. */
function expandir(linhas: Linha[]): Produto[] {
	return linhas.flatMap(l => Array.from({ length: l.qtd }, () => l.produto));
}

export function totalDo(linhas: Linha[]): number {
	return linhas.reduce((soma, l) => soma + l.produto.preco * l.qtd, 0);
}

export function pecasEm(linhas: Linha[]): number {
	return linhas.reduce((soma, l) => soma + l.qtd, 0);
}

/* ───────────────────────────── barra inferior ──────────────────────────── */

interface PropsBarra {
	linhas: Linha[];
	aoAbrir: () => void;
}

export function BarraInferior({ linhas, aoAbrir }: PropsBarra) {
	const quantas = pecasEm(linhas);
	const pulando = usePulo(quantas);
	const vazio = quantas === 0;

	return (
		<div className="p3-barra">
			<div className="p3-barra-dentro">
				<button
					type="button"
					className="p3-barra-carrinho"
					onClick={aoAbrir}
					disabled={vazio}
					aria-label={vazio ? "Carrinho vazio" : `Ver carrinho com ${quantas} ${quantas === 1 ? "peça" : "peças"}`}
				>
					<span className="p3-barra-icone">
						<IconeCaixa />
						{quantas > 0 && (
							<span className={`p3-contador${pulando ? " p3-pulou" : ""}`} aria-hidden="true">
								{quantas}
							</span>
						)}
					</span>
					<span className="p3-barra-valor">{vazio ? "Carrinho" : preco(totalDo(linhas))}</span>
				</button>

				{vazio ? (
					<Botao largo tom="acao" desabilitado>
						Pedir no WhatsApp
					</Botao>
				) : (
					<BotaoLink largo tom="acao" href={linkWhatsApp(expandir(linhas))} externo>
						Pedir no WhatsApp
					</BotaoLink>
				)}
			</div>
		</div>
	);
}

/* ──────────────────────────────── a gaveta ─────────────────────────────── */

interface PropsGaveta {
	aberta: boolean;
	linhas: Linha[];
	aoFechar: () => void;
	aoMudar: (id: string, delta: number) => void;
}

export function Gaveta({ aberta, linhas, aoFechar, aoMudar }: PropsGaveta) {
	const fechar = useRef<HTMLButtonElement | null>(null);

	useEffect(() => {
		if (!aberta) return;
		fechar.current?.focus();
		const aoTeclar = (e: KeyboardEvent) => {
			if (e.key === "Escape") aoFechar();
		};
		window.addEventListener("keydown", aoTeclar);
		return () => window.removeEventListener("keydown", aoTeclar);
	}, [aberta, aoFechar]);

	return (
		<>
			<button
				type="button"
				className={`p3-veu${aberta ? " p3-veu-aberto" : ""}`}
				tabIndex={-1}
				aria-label="Fechar o carrinho"
				onClick={aoFechar}
			/>
			<section
				className={`p3-gaveta${aberta ? " p3-gaveta-aberta" : ""}`}
				role="dialog"
				aria-modal="true"
				aria-label="Seu carrinho"
			>
				<header className="p3-gaveta-topo">
					<h2 className="p3-gaveta-titulo">Seu carrinho</h2>
					<button type="button" className="p3-fechar" onClick={aoFechar} ref={fechar}>
						Fechar
					</button>
				</header>

				<ul className="p3-gaveta-lista">
					{linhas.map(l => (
						<li key={l.produto.id} className="p3-gaveta-item">
							<span className="p3-gaveta-peca">
								<span className="p3-gaveta-nome">{l.produto.nome}</span>
								<span className="p3-gaveta-preco">{preco(l.produto.preco * l.qtd)}</span>
							</span>
							<span className="p3-passo">
								<button
									type="button"
									onClick={() => aoMudar(l.produto.id, -1)}
									aria-label={`Tirar uma unidade de ${l.produto.nome}`}
								>
									−
								</button>
								<span aria-live="off">{l.qtd}</span>
								<button
									type="button"
									onClick={() => aoMudar(l.produto.id, 1)}
									aria-label={`Somar uma unidade de ${l.produto.nome}`}
								>
									+
								</button>
							</span>
						</li>
					))}
					{linhas.length === 0 && <li className="p3-gaveta-vazio">Nada aqui ainda.</li>}
				</ul>

				<footer className="p3-gaveta-pe">
					<p className="p3-gaveta-total">
						<span>Total</span>
						<strong>{preco(totalDo(linhas))}</strong>
					</p>
					{linhas.length === 0 ? (
						<Botao largo tom="acao" desabilitado>
							Fechar pedido no WhatsApp
						</Botao>
					) : (
						<BotaoLink largo tom="acao" href={linkWhatsApp(expandir(linhas))} externo>
							Fechar pedido no WhatsApp
						</BotaoLink>
					)}
					<p className="p3-gaveta-nota">A mensagem já vai pronta, com a lista e o total.</p>
				</footer>
			</section>
		</>
	);
}

/* ───────────────────────────────── o aviso ─────────────────────────────── */

interface PropsAviso {
	texto: string;
	/** Muda a cada adição; é o que faz o aviso reaparecer. */
	selo: number;
}

export function Aviso({ texto, selo }: PropsAviso) {
	const [visivel, setVisivel] = useState(false);

	useEffect(() => {
		if (selo === 0) return;
		setVisivel(true);
		const id = window.setTimeout(() => setVisivel(false), 1900);
		return () => window.clearTimeout(id);
	}, [selo]);

	return (
		<div className="p3-aviso-area" aria-live="polite">
			<p className={`p3-aviso${visivel ? " p3-aviso-visivel" : ""}`}>{visivel ? texto : ""}</p>
		</div>
	);
}
