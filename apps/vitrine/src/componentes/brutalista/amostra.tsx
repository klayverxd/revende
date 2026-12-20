"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MARCA } from "@imprimimos/tokens";
import {
	linkWhatsApp,
	produtoPorId,
	produtosDaSecao,
	secoes,
	type Produto,
	type TemaId,
} from "@/dados/catalogo";
import { Bico } from "./arte";
import { BarraInferior, GavetaCarrinho, Toast, type LinhaCarrinho } from "./carrinho";
import { CapaSecao } from "./capa";
import { CardProduto } from "./card-produto";
import { Estados } from "./estados";
import { TrechoProduto } from "./detalhe";
import { Cabecalho, Hero, SeletorTema } from "./topo";

const SECAO_SAZONAL = secoes.find(s => s.tema !== "neutro") ?? secoes[0];
const SECAO_NEUTRA = secoes.find(s => s.tema === "neutro") ?? secoes[0];

/**
 * Texto da capa sazonal por época.
 *
 * O do Dia dos Professores vem dos dados; os outros três são da amostra, só
 * para o seletor ter o que mostrar. Num site de verdade os quatro saem da
 * mesma tabela de seções.
 */
const CAPA_SAZONAL: Record<TemaId, { olho: string; titulo: string; subtitulo: string; chamada: string }> = {
	neutro: {
		olho: "Coleção do mês",
		titulo: "Feito sob medida",
		subtitulo: "Nome, data ou frase curta: você manda o texto, a gente imprime.",
		chamada: "Ver a coleção",
	},
	natal: {
		olho: "Coleção de dezembro",
		titulo: "Natal na mesa",
		subtitulo: "Enfeite, lembrancinha da ceia e cortador de biscoito, tudo impresso aqui.",
		chamada: "Ver a coleção",
	},
	professores: {
		olho: "Coleção de outubro",
		titulo: SECAO_SAZONAL.titulo,
		subtitulo: SECAO_SAZONAL.subtitulo,
		chamada: SECAO_SAZONAL.chamada,
	},
	religioso: {
		olho: "Coleção de lembranças",
		titulo: "Batizado e primeira comunhão",
		subtitulo: "Lembrança discreta, com o nome e a data de quem recebe.",
		chamada: "Ver a coleção",
	},
};

const PRODUTOS_SAZONAIS = produtosDaSecao(SECAO_SAZONAL);
const PRODUTOS_NEUTROS = produtosDaSecao(SECAO_NEUTRA);
const CATEGORIAS = ["Tudo", ...Array.from(new Set(PRODUTOS_NEUTROS.map(p => p.categoria)))];
const PRODUTO_DETALHE = produtoPorId("chaveiro-nome") ?? PRODUTOS_NEUTROS[0];

/** Conversa solta do topo: o carrinho tem a sua própria mensagem, com itens. */
const LINK_CONVERSA = `https://wa.me/?text=${encodeURIComponent(
	"Oi! Vi o site de vocês e queria falar sobre uma peça.",
)}`;

export function AmostraBrutalista() {
	const [tema, setTema] = useState<TemaId>("neutro");
	const [itens, setItens] = useState<string[]>([]);
	const [gaveta, setGaveta] = useState(false);
	const [categoria, setCategoria] = useState("Tudo");
	const [toast, setToast] = useState<string | null>(null);
	const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => {
		return () => {
			if (relogio.current) clearTimeout(relogio.current);
		};
	}, []);

	function adicionar(produto: Produto) {
		setItens(atual => [...atual, produto.id]);
		setToast(`${produto.nome} no carrinho`);
		if (relogio.current) clearTimeout(relogio.current);
		relogio.current = setTimeout(() => setToast(null), 2000);
	}

	function tirar(id: string) {
		setItens(atual => {
			const i = atual.indexOf(id);
			if (i < 0) return atual;
			return [...atual.slice(0, i), ...atual.slice(i + 1)];
		});
	}

	const produtosNoCarrinho = useMemo(
		() => itens.map(produtoPorId).filter((p): p is Produto => p !== undefined),
		[itens],
	);

	const linhas = useMemo<LinhaCarrinho[]>(() => {
		const mapa = new Map<string, LinhaCarrinho>();
		for (const produto of produtosNoCarrinho) {
			const linha = mapa.get(produto.id);
			if (linha) linha.qtd += 1;
			else mapa.set(produto.id, { produto, qtd: 1 });
		}
		return Array.from(mapa.values());
	}, [produtosNoCarrinho]);

	const total = produtosNoCarrinho.reduce((s, p) => s + p.preco, 0);
	const linkPedido = linkWhatsApp(produtosNoCarrinho);
	const capa = CAPA_SAZONAL[tema];

	const visiveis =
		categoria === "Tudo"
			? PRODUTOS_NEUTROS
			: PRODUTOS_NEUTROS.filter(p => p.categoria === categoria);

	return (
		<div className="brutal" data-tema={tema}>
			<Cabecalho />
			<Hero linkConversa={LINK_CONVERSA} />
			<SeletorTema tema={tema} aoTrocar={setTema} />

			{/* Capa sazonal: herda o tema da página e muda com o seletor. */}
			<section className="br-secao" id="colecao">
				<div className="br-casca">
					<CapaSecao
						olho={capa.olho}
						titulo={capa.titulo}
						subtitulo={capa.subtitulo}
						chamada={capa.chamada}
						alvo="#mais-pedidos"
					/>
				</div>
				<div className="br-casca br-trilho-topo">
					<div className="trilho br-trilho-casca br-vitrine">
						{PRODUTOS_SAZONAIS.map(p => (
							<CardProduto key={p.id} produto={p} aoAdicionar={adicionar} noTrilho />
						))}
					</div>
				</div>
			</section>

			{/* Capa neutra: fica neutra o ano inteiro, aconteça o que acontecer no seletor. */}
			<section className="br-secao" id="mais-pedidos">
				<div className="br-casca">
					<CapaSecao
						tema="neutro"
						olho="Direto da impressora"
						titulo={SECAO_NEUTRA.titulo}
						subtitulo={SECAO_NEUTRA.subtitulo}
						chamada={SECAO_NEUTRA.chamada}
						alvo="#produto"
					/>
				</div>

				<div className="br-casca">
					<div className="trilho br-trilho-casca br-chips" role="group" aria-label="Categorias">
						{CATEGORIAS.map(c => (
							<button
								key={c}
								type="button"
								className="br-chip"
								aria-pressed={c === categoria}
								onClick={() => setCategoria(c)}
							>
								{c}
							</button>
						))}
					</div>

					<div key={categoria} className="br-grade">
						{visiveis.map(p => (
							<CardProduto key={p.id} produto={p} aoAdicionar={adicionar} />
						))}
					</div>
				</div>
			</section>

			<Estados aoAdicionar={adicionar} />

			<TrechoProduto produto={PRODUTO_DETALHE} aoAdicionar={adicionar} />

			<footer className="br-rodape">
				<div className="br-rodape__casca">
					<p className="br-marca br-rodape__marca">
						<span className="br-marca__bico" aria-hidden="true">
							<Bico />
						</span>
						{MARCA.nome}
					</p>
					<p className="br-rodape__texto">
						Uma impressora, duas pessoas e muito filamento. A gente imprime, lixa, pinta e
						manda. Peça pelo WhatsApp que a conversa é com a gente mesmo.
					</p>
					<p className="br-rodape__nota">
						Amostra de direção visual, com produtos e preços fictícios.
					</p>
				</div>
			</footer>

			<BarraInferior
				quantidade={itens.length}
				total={total}
				aoAbrir={() => setGaveta(true)}
				linkPedido={linkPedido}
			/>
			<GavetaCarrinho
				aberta={gaveta}
				linhas={linhas}
				total={total}
				linkPedido={linkPedido}
				aoFechar={() => setGaveta(false)}
				aoTirar={tirar}
			/>
			<Toast visivel={toast !== null} texto={toast ?? "Adicionado"} />
		</div>
	);
}
