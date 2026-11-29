"use client";

/**
 * Trecho da página de produto, com o seletor de cor.
 *
 * O seletor é a peça mais importante desta direção: a cor não troca uma foto,
 * troca o filamento do objeto que está ali em 3D — as três faces, as linhas de
 * camada e o tom da sombra são recalculados juntos. A peça dá um giro curto
 * para a mudança ser percebida sem piscar a tela.
 *
 * Acessibilidade: cada amostra tem nome. Escolher por cor sozinha deixa de
 * fora quem não distingue as cores, então o nome aparece no rótulo e, escrito,
 * ao lado do título.
 */
import { useCallback, useState, type CSSProperties } from "react";
import { preco, type Produto } from "@/dados/catalogo";
import { Botao } from "./botao";
import { usePulo } from "./ganchos";
import { Peca } from "./pecas";

const NOME_COR: Record<string, string> = {
	"#1e56d6": "Azul Imprimimos",
	"#e7000b": "Vermelho",
	"#16a34a": "Verde",
	"#ffc23d": "Amarelo",
	"#0a0a0a": "Preto",
	"#ffffff": "Branco",
};

function nomeDaCor(hex: string): string {
	return NOME_COR[hex.toLowerCase()] ?? "Cor da casa";
}

interface PropsDetalhe {
	produto: Produto;
	aoAdicionar: (produto: Produto) => void;
}

export function Detalhe({ produto, aoAdicionar }: PropsDetalhe) {
	const [indice, setIndice] = useState(0);
	const [cliques, setCliques] = useState(0);
	const girando = usePulo(indice);
	const estufando = usePulo(cliques);
	const cor = produto.cores[indice] ?? produto.cores[0];

	const adicionar = useCallback(() => {
		setCliques(c => c + 1);
		aoAdicionar(produto);
	}, [aoAdicionar, produto]);

	return (
		<section className="p3-detalhe p3-largura" aria-labelledby="p3-detalhe-nome">
			<p className="p3-nota">Página do produto</p>

			<div className="p3-detalhe-caixa">
				<div className={`p3-detalhe-palco${girando ? " p3-girou" : ""}`}>
					<Peca produto={produto.id} cor={cor} />
				</div>

				<div className="p3-detalhe-texto">
					<p className="p3-cartao-cat">
						{produto.categoria} · {produto.ocasiao}
					</p>
					<h2 className="p3-detalhe-nome" id="p3-detalhe-nome">
						{produto.nome}
					</h2>
					<p className="p3-detalhe-preco">{preco(produto.preco)}</p>
					<p className="p3-detalhe-desc">{produto.descricao}</p>

					<ul className="p3-fichas">
						<li>{produto.medidas}</li>
						<li>Pronto em {produto.prazo}</li>
					</ul>

					<h3 className="p3-detalhe-rotulo" id="p3-cor-rotulo">
						Cor do filamento: <strong>{nomeDaCor(cor)}</strong>
					</h3>
					<div className="p3-cores" role="group" aria-labelledby="p3-cor-rotulo">
						{produto.cores.map((c, i) => (
							<button
								key={c}
								type="button"
								className={`p3-amostra${i === indice ? " p3-amostra-ativa" : ""}`}
								style={{ "--p3-fio": c } as CSSProperties}
								aria-pressed={i === indice}
								aria-label={nomeDaCor(c)}
								onClick={() => setIndice(i)}
							>
								<span className="p3-amostra-disco" aria-hidden="true" />
							</button>
						))}
					</div>

					<Botao largo tom="acao" onClick={adicionar} estufando={estufando}>
						Adicionar — {preco(produto.preco)}
					</Botao>
				</div>
			</div>
		</section>
	);
}
