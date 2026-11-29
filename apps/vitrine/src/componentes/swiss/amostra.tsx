"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MARCA } from "@imprimimos/tokens";
import {
	linkWhatsApp,
	produtoPorId,
	produtos,
	produtosDaSecao,
	secoes,
	temas,
	type Produto,
	type TemaId,
} from "@/dados/catalogo";
import { BarraInferior, GavetaCarrinho, Toast, type LinhaCarrinho } from "./carrinho";
import { CapaSecao } from "./capa";
import { CardProduto } from "./card-produto";
import { Estados } from "./estados";
import { ALinha } from "./linha";
import { TrechoProduto } from "./detalhe";
import { Cabecalho, Hero, LegendaTema } from "./topo";

const SECAO_SAZONAL = secoes.find(s => s.tema !== "neutro") ?? secoes[0];
const SECAO_NEUTRA = secoes.find(s => s.tema === "neutro") ?? secoes[0];

/**
 * Texto da capa sazonal por época.
 *
 * O do Dia dos Professores vem dos dados; os outros três são da amostra, só
 * para o seletor ter o que mostrar. Num site de verdade os quatro saem da
 * mesma tabela de seções — a capa é dado, não código.
 */
const CAPA_SAZONAL: Record<
	TemaId,
	{ campanha?: string; titulo: string; subtitulo: string; chamada: string }
> = {
	neutro: {
		titulo: "Feito sob medida",
		subtitulo: "Nome, data ou frase curta: você manda o texto, a gente imprime.",
		chamada: "Ver a coleção",
	},
	natal: {
		campanha: "Natal",
		titulo: "Natal na mesa",
		subtitulo: "Enfeites, marcadores de lugar e o nome de cada um na ceia.",
		chamada: "Ver a coleção de dezembro",
	},
	professores: {
		campanha: SECAO_SAZONAL.titulo,
		titulo: SECAO_SAZONAL.titulo,
		subtitulo: SECAO_SAZONAL.subtitulo,
		chamada: SECAO_SAZONAL.chamada,
	},
	religioso: {
		campanha: "Batizado e primeira comunhão",
		titulo: "Lembrança de batizado",
		subtitulo: "Peças sóbrias, com o nome e a data, para entregar na saída.",
		chamada: "Ver a coleção",
	},
};

const PRODUTOS_SAZONAIS = produtosDaSecao(SECAO_SAZONAL);
const PRODUTOS_NEUTROS = produtosDaSecao(SECAO_NEUTRA);

const CARD_NORMAL = produtoPorId("chaveiro-nome") ?? produtos[0];
const CARD_PROMO = produtos.find(p => p.precoDe !== null) ?? produtos[0];
const CARD_ESGOTADO = produtos.find(p => p.esgotado) ?? produtos[0];
const PRODUTO_FICHA = produtoPorId("chaveiro-nome") ?? produtos[0];

/**
 * Amostra G — Swiss Modernism.
 *
 * O estado todo mora aqui: tema sazonal, carrinho, pulo do contador e toast.
 * Os componentes abaixo só recebem e devolvem — a amostra é uma página, não
 * uma aplicação, e nada aqui precisa sobreviver à recarga.
 */
export function AmostraSwiss() {
	const [tema, setTema] = useState<TemaId>(SECAO_SAZONAL.tema);
	const [itens, setItens] = useState<LinhaCarrinho[]>([]);
	const [aberto, setAberto] = useState(false);
	const [sinal, setSinal] = useState(0);
	const [toast, setToast] = useState<string | null>(null);

	const capa = CAPA_SAZONAL[tema];

	const adicionar = useCallback((produto: Produto) => {
		if (produto.esgotado) return;
		setItens(atual => {
			const achou = atual.find(i => i.produto.id === produto.id);
			if (achou) {
				return atual.map(i =>
					i.produto.id === produto.id ? { ...i, qtd: i.qtd + 1 } : i,
				);
			}
			return [...atual, { produto, qtd: 1 }];
		});
		setSinal(s => s + 1);
		setToast(`Adicionado: ${produto.nome}`);
	}, []);

	const mudarQtd = useCallback((id: string, delta: number) => {
		setItens(atual =>
			atual
				.map(i => (i.produto.id === id ? { ...i, qtd: i.qtd + delta } : i))
				.filter(i => i.qtd > 0),
		);
	}, []);

	const fechar = useCallback(() => setAberto(false), []);

	// O toast sai sozinho. Um temporizador só, reiniciado a cada adição.
	useEffect(() => {
		if (!toast) return;
		const t = setTimeout(() => setToast(null), 2600);
		return () => clearTimeout(t);
	}, [toast, sinal]);

	const total = useMemo(
		() => itens.reduce((s, i) => s + i.produto.preco * i.qtd, 0),
		[itens],
	);

	const link = useMemo(
		() => linkWhatsApp(itens.flatMap(i => Array<Produto>(i.qtd).fill(i.produto))),
		[itens],
	);

	return (
		<div className="sw" data-tema={tema}>
			{/* Os fios das colunas: a grade é parte da estética, não um rascunho. */}
			<div className="sw-fios" aria-hidden="true">
				<div className="sw-fios__interno">
					<div className="sw-fios__campo" />
				</div>
			</div>

			<Cabecalho />
			<Hero />
			<LegendaTema temas={temas} atual={tema} aoTrocar={setTema} />

			<CapaSecao
				indice={1}
				variante="campo"
				campanha={capa.campanha}
				titulo={capa.titulo}
				subtitulo={capa.subtitulo}
				chamada={capa.chamada}
				destino="#colecao-sazonal"
			/>

			<section className="sw-faixa" id="colecao-sazonal">
				<div className="sw-bloco">
					<div className="sw-secao__cabeca-linha">
						<h2 className="sw-h3">Da coleção</h2>
						<span className="sw-rotulo sw-num">
							{PRODUTOS_SAZONAIS.length} peças · deslize
						</span>
					</div>

					<div className="sw-trilho-faixa">
						<div className="trilho">
							{PRODUTOS_SAZONAIS.map((p, i) => (
								<div key={p.id} className="sw-trilho-item">
									<CardProduto
										produto={p}
										indice={i + 1}
										aoAdicionar={adicionar}
										marcarCampanha
									/>
								</div>
							))}
						</div>
					</div>
				</div>
			</section>

			<ALinha />

			<CapaSecao
				indice={2}
				variante="limpa"
				titulo={SECAO_NEUTRA.titulo}
				subtitulo={SECAO_NEUTRA.subtitulo}
				chamada={SECAO_NEUTRA.chamada}
				destino="#colecao-neutra"
			/>

			<section className="sw-faixa" id="colecao-neutra">
				<div className="sw-grade sw-bloco">
					{PRODUTOS_NEUTROS.map((p, i) => (
						<div key={p.id} className="sw-cel sw-produto">
							<CardProduto produto={p} indice={i + 1} aoAdicionar={adicionar} />
						</div>
					))}
				</div>
			</section>

			<Estados
				normal={CARD_NORMAL}
				promocao={CARD_PROMO}
				esgotado={CARD_ESGOTADO}
				aoAdicionar={adicionar}
			/>

			<TrechoProduto produto={PRODUTO_FICHA} aoAdicionar={adicionar} />

			{/* Colofão: o jeito suíço de assinar — a régua declarada por escrito. */}
			<footer className="sw-faixa sw-regua">
				<div className="sw-grade sw-bloco">
					<div className="sw-cel sw-colofao__marca">
						<p className="sw-marca">{MARCA.nome}</p>
						<p className="sw-colofao">
							Peças impressas em 3D, feitas por duas pessoas. Pedido e dúvida pelo
							WhatsApp.
						</p>
					</div>
					<div className="sw-cel sw-colofao__nota">
						<p className="sw-colofao sw-num">
							Grade de 4 colunas no celular, 6 no tablet e 12 no desktop, medianiz
							de 16 px. Tipografia Schibsted Grotesk. Amostra de direção visual
							com dados fictícios.
						</p>
					</div>
				</div>
			</footer>

			<BarraInferior
				itens={itens}
				total={total}
				pulo={sinal}
				aoAbrir={() => setAberto(true)}
				link={link}
			/>

			{aberto ? (
				<GavetaCarrinho
					itens={itens}
					total={total}
					link={link}
					aoFechar={fechar}
					aoMudarQtd={mudarQtd}
					aoEsvaziar={() => setItens([])}
				/>
			) : null}

			{toast ? <Toast key={sinal} mensagem={toast} /> : null}
		</div>
	);
}
