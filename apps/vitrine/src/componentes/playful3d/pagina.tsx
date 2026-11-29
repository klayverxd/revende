"use client";

/**
 * Playful 3D — a página.
 *
 * Ordem pensada para 390 px: barra do polegar primeiro, topo com a impressora,
 * rolo da vez, capa sazonal + carrossel, capa neutra + grade, estados do card
 * e um trecho de página de produto. Tudo com um contêiner só de 420 px de
 * largura máxima; o desktop é a mesma página com mais colunas.
 *
 * O estado vive aqui em cima (carrinho, tema, gaveta, aviso) e desce por
 * props. Os `useCallback` não são enfeite: `Cartao` e `Peca` são `memo`, e sem
 * referência estável cada adição redesenharia todos os SVGs da página.
 */
import { useCallback, useMemo, useState } from "react";
import { produtoPorId, produtosDaSecao, secoes, type Produto, type TemaId } from "@/dados/catalogo";
import { MARCA } from "@imprimimos/tokens";
import { Aviso, BarraInferior, Gaveta, type Linha } from "./carrinho";
import { Capa } from "./capa";
import { Cartao } from "./cartao";
import { Detalhe } from "./detalhe";
import { Estados } from "./estados";
import { DefinicoesPecas } from "./pecas";
import { SeletorTema, TINTA_TEMA } from "./tema";
import { Topo } from "./topo";

const SAZONAL = secoes[0];
const GERAL = secoes[1];

/**
 * Texto da capa sazonal, por tema.
 *
 * As capas são dados: no site de verdade isto vem do banco junto com a seção,
 * com ordem e vigência. Aqui fica local porque o catálogo fictício só traz a
 * seção de Dia dos Professores — e é dela que sai o texto desse tema.
 */
const CAPA_SAZONAL: Record<TemaId, { selo: string; titulo: string; subtitulo: string; chamada: string }> = {
	neutro: {
		selo: "Coleção",
		titulo: "Presente do ano todo",
		subtitulo: "Peça com nome, data ou frase — a gente imprime na cor que você escolher",
		chamada: "Ver a coleção",
	},
	natal: {
		selo: "Dezembro",
		titulo: "Natal na mesa posta",
		subtitulo: "Lembrancinha de ceia e amigo oculto, com o nome de cada um",
		chamada: "Ver a coleção",
	},
	professores: {
		selo: "15 de outubro",
		titulo: SAZONAL.titulo,
		subtitulo: SAZONAL.subtitulo,
		chamada: SAZONAL.chamada,
	},
	religioso: {
		selo: "Batizado e primeira comunhão",
		titulo: "Lembrança de fé",
		subtitulo: "Para entregar na saída da igreja, com o nome e a data da celebração",
		chamada: "Ver a coleção",
	},
};

export function Pagina() {
	const [tema, setTema] = useState<TemaId>("professores");
	const [linhas, setLinhas] = useState<Linha[]>([]);
	const [gaveta, setGaveta] = useState(false);
	const [aviso, setAviso] = useState({ texto: "", selo: 0 });

	const adicionar = useCallback((produto: Produto) => {
		setLinhas(anteriores => {
			const i = anteriores.findIndex(l => l.produto.id === produto.id);
			if (i < 0) return [...anteriores, { produto, qtd: 1 }];
			const copia = anteriores.slice();
			copia[i] = { ...copia[i], qtd: copia[i].qtd + 1 };
			return copia;
		});
		setAviso({ texto: `${produto.nome} no carrinho`, selo: Date.now() });
	}, []);

	const mudarQtd = useCallback((id: string, delta: number) => {
		setLinhas(anteriores =>
			anteriores
				.map(l => (l.produto.id === id ? { ...l, qtd: l.qtd + delta } : l))
				.filter(l => l.qtd > 0),
		);
	}, []);

	const abrirGaveta = useCallback(() => setGaveta(true), []);
	const fecharGaveta = useCallback(() => setGaveta(false), []);

	const tinta = TINTA_TEMA[tema];
	const capa = CAPA_SAZONAL[tema];
	const pecasSazonais = useMemo(() => produtosDaSecao(SAZONAL), []);
	const pecasGerais = useMemo(() => produtosDaSecao(GERAL), []);
	const destaque = produtoPorId("chaveiro-nome");

	return (
		<div className="p3" data-tema={tema}>
			<DefinicoesPecas />
			<Topo tinta={tinta} />
			<SeletorTema atual={tema} aoTrocar={setTema} />

			<main>
				{/* Capa sazonal: herda o tema da página, que é o rolo da vez. */}
				<Capa
					selo={capa.selo}
					titulo={capa.titulo}
					subtitulo={capa.subtitulo}
					chamada={capa.chamada}
					pecas={pecasSazonais}
					tinta={tinta}
				/>
				<ul className="p3-carrossel trilho p3-largura" aria-label={capa.titulo}>
					{pecasSazonais.map(produto => (
						<li key={produto.id} className="p3-carrossel-item">
							<Cartao produto={produto} aoAdicionar={adicionar} />
						</li>
					))}
				</ul>

				{/* Capa neutra: o tema fica preso na seção, e convive com o sazonal. */}
				<Capa
					id="mais-pedidos"
					tema="neutro"
					selo="Sempre tem"
					titulo={GERAL.titulo}
					subtitulo={GERAL.subtitulo}
					chamada={GERAL.chamada}
					pecas={pecasGerais}
					tinta={TINTA_TEMA.neutro}
				/>
				<ul className="p3-grade p3-largura" aria-label={GERAL.titulo}>
					{pecasGerais.map(produto => (
						<li key={produto.id}>
							<Cartao produto={produto} aoAdicionar={adicionar} />
						</li>
					))}
				</ul>

				<Estados aoAdicionar={adicionar} />
				{destaque && <Detalhe produto={destaque} aoAdicionar={adicionar} />}
			</main>

			<footer className="p3-rodape">
				<div className="p3-largura">
					<p className="p3-rodape-marca">{MARCA.nome}</p>
					<p className="p3-rodape-txt">
						Oficina de impressão 3D tocada por um casal. Cada peça sai da máquina, é lixada,
						conferida e embalada à mão.
					</p>
					<p className="p3-rodape-nota">Amostra de direção visual — produtos e preços fictícios.</p>
				</div>
			</footer>

			<BarraInferior linhas={linhas} aoAbrir={abrirGaveta} />
			<Gaveta aberta={gaveta} linhas={linhas} aoFechar={fecharGaveta} aoMudar={mudarQtd} />
			<Aviso texto={aviso.texto} selo={aviso.selo} />
		</div>
	);
}
