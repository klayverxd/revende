"use client";

import { useState } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { ArteProduto } from "./arte";

/**
 * Trecho da página de produto, com o seletor de cor do filamento.
 *
 * As amostras de cor são carretéis vistos de frente — disco da cor, furo no
 * meio. Trocar a cor troca o traço do desenho: é a segunda vez na página
 * inteira em que a cor entra, e é no ponto exato onde ela significa alguma
 * coisa (a peça vai sair nesta cor).
 *
 * Detalhe que resolve um problema real: filamento claro não aparece em fundo
 * claro. Quando a cor escolhida é clara, a lousa vira escura. A graça e a
 * legibilidade são a mesma decisão.
 */

const NOMES: Record<string, string> = {
	"#1e56d6": "Azul Imprimimos",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

function nomeDaCor(hex: string): string {
	return NOMES[hex.toLowerCase()] ?? "Cor da oficina";
}

/** Luminância relativa simplificada: decide se a lousa precisa escurecer. */
function ehClara(hex: string): boolean {
	const n = Number.parseInt(hex.replace("#", ""), 16);
	if (Number.isNaN(n)) return false;
	const r = (n >> 16) & 255;
	const g = (n >> 8) & 255;
	const b = n & 255;
	return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.6;
}

export function TrechoProduto({
	produto,
	aoAdicionar,
}: {
	produto: Produto;
	aoAdicionar: (p: Produto) => void;
}) {
	const [cor, setCor] = useState(produto.cores[0]);
	const lousaEscura = ehClara(cor);

	return (
		<div className="grid gap-6 md:grid-cols-2 md:items-center md:gap-12">
			<div
				className={`mi-produto-tile camadas ${lousaEscura ? "mi-tile-escuro" : ""}`}
				style={{ color: cor }}
			>
				<ArteProduto id={produto.id} />
			</div>

			<div>
				<p className="mi-olho">Página de produto</p>
				<h2 className="mi-h2 mt-2">{produto.nome}</h2>

				<p className="mi-precos mt-3">
					<span className="mi-preco text-2xl">{preco(produto.preco)}</span>
					<span className="mi-medida">no Pix ou em até 3x</span>
				</p>

				<p className="mi-corpo mt-4">{produto.descricao}</p>

				<fieldset className="mt-6">
					<legend className="mi-olho">Cor do filamento</legend>
					<div className="mt-2 flex flex-wrap items-center gap-1">
						{produto.cores.map(c => (
							<button
								key={c}
								type="button"
								className="mi-cor"
								style={{ "--cor": c } as React.CSSProperties}
								aria-pressed={c === cor}
								aria-label={nomeDaCor(c)}
								onClick={() => setCor(c)}
							/>
						))}
						<span className="mi-medida ml-2">{nomeDaCor(cor)}</span>
					</div>
				</fieldset>

				<dl className="mt-6">
					<div className="mi-dado">
						<dt className="mi-suave">Medidas</dt>
						<dd className="font-semibold">{produto.medidas}</dd>
					</div>
					<div className="mi-dado">
						<dt className="mi-suave">Fica pronto em</dt>
						<dd className="font-semibold">{produto.prazo}</dd>
					</div>
					<div className="mi-dado">
						<dt className="mi-suave">Feito</dt>
						<dd className="font-semibold">Aqui, um a um</dd>
					</div>
				</dl>

				<button
					type="button"
					className="mi-btn mt-6 w-full md:w-auto md:px-10"
					onClick={() => aoAdicionar(produto)}
				>
					Adicionar · {preco(produto.preco)}
				</button>
			</div>
		</div>
	);
}
