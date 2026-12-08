"use client";

import { useEffect, useMemo, useState } from "react";
import {
	contarFiltros,
	FILTRO_VAZIO,
	filtrar,
	ordenar,
	ORDENS,
	type Filtro,
	type Nomes,
	type Ordem,
	type Produto,
} from "@/dados/loja";
import { CarretelVazio, Filtro as IconeFiltro, Fechar, Lupa } from "./arte";
import { Cartao } from "./cartao";
import { Formas } from "./formas";
import { PainelFiltros } from "./filtros";
import { useTravaRolagem } from "./trava-rolagem";

/**
 * O catálogo: busca, filtros, ordem e grade.
 *
 * O filtro é espelhado na URL (`?q=&categoria=&ocasiao=…`). Dá trabalho, e
 * paga: a capa de uma seção da home é só um link para cá já filtrado, o
 * cliente manda "olha esse" no WhatsApp com o filtro dentro, e o botão
 * "voltar" do celular desfaz o último filtro em vez de sair do site.
 */

function lerFiltro(params: URLSearchParams): Filtro {
	const lista = (chave: string) => params.getAll(chave).filter(Boolean);
	return {
		termo: params.get("q") ?? "",
		categorias: lista("categoria"),
		ocasioes: lista("ocasiao"),
		temas: lista("tema"),
		disponibilidades: lista("entrega") as Filtro["disponibilidades"],
		personalizavel: params.get("personalizavel") === "1",
		promocao: params.get("promocao") === "1",
	};
}

function escreverFiltro(f: Filtro, ordem: Ordem): string {
	const params = new URLSearchParams();
	if (f.termo) params.set("q", f.termo);
	f.categorias.forEach(v => params.append("categoria", v));
	f.ocasioes.forEach(v => params.append("ocasiao", v));
	f.temas.forEach(v => params.append("tema", v));
	f.disponibilidades.forEach(v => params.append("entrega", v));
	if (f.personalizavel) params.set("personalizavel", "1");
	if (f.promocao) params.set("promocao", "1");
	if (ordem !== "relevancia") params.set("ordem", ordem);
	const texto = params.toString();
	return texto ? `?${texto}` : "";
}

export function Catalogo({
	inicial,
	ordemInicial,
	produtos,
	nomes,
}: {
	inicial: Filtro;
	ordemInicial: Ordem;
	produtos: Produto[];
	nomes: Nomes;
}) {
	const [filtro, setFiltro] = useState<Filtro>(inicial);
	const [ordem, setOrdem] = useState<Ordem>(ordemInicial);
	const [gaveta, setGaveta] = useState(false);
	useTravaRolagem(gaveta);

	/*
	 * A gaveta só existe abaixo de `lg` — acima dela os filtros são uma coluna
	 * fixa. Quem abre a gaveta e alarga a janela ficaria com a página travada
	 * por uma gaveta que ninguém vê mais, então ela se fecha na virada.
	 */
	useEffect(() => {
		const largo = window.matchMedia("(min-width: 1024px)");
		const aoVirar = () => {
			if (largo.matches) setGaveta(false);
		};
		aoVirar();
		largo.addEventListener("change", aoVirar);
		return () => largo.removeEventListener("change", aoVirar);
	}, []);

	/**
	 * A URL acompanha o filtro, mas sem entrar no histórico: `replaceState`
	 * direto, e não `router.replace`, porque no App Router o replace refaz o
	 * render do servidor a cada toque de chip — e aqui não há nada no servidor
	 * para refazer, os dados já estão no cliente.
	 */
	useEffect(() => {
		const url = `${window.location.pathname}${escreverFiltro(filtro, ordem)}`;
		window.history.replaceState(null, "", url);
	}, [filtro, ordem]);

	// O botão "voltar" do celular tem de desfazer o filtro, não sair do site.
	useEffect(() => {
		function aoVoltar() {
			const params = new URLSearchParams(window.location.search);
			setFiltro(lerFiltro(params));
			setOrdem((params.get("ordem") as Ordem) ?? "relevancia");
		}
		window.addEventListener("popstate", aoVoltar);
		return () => window.removeEventListener("popstate", aoVoltar);
	}, []);

	const resultado = useMemo(
		() => ordenar(filtrar(produtos, filtro, nomes), ordem),
		[produtos, nomes, filtro, ordem],
	);
	const marcados = contarFiltros(filtro);

	return (
		<div className="lj-faixa lj-secao lj-com-formas">
			<Formas arranjo="catalogo" />
			<h1 className="lj-h2">Produtos</h1>
			<p className="lj-corpo mt-2">
				Filtre por categoria, ocasião ou por quando você precisa.
			</p>

			{/*
			  * A busca acompanha a largura da GRADE, não a da página.
			  *
			  * Em largura total ela atravessava por cima da coluna de filtros
			  * sem se alinhar a nada, e sobravam mil pixels para digitar
			  * "chaveiro". O teto de 34rem a prende numa medida de leitura e
			  * a deixa no mesmo eixo do primeiro cartão.
			  */}
			<div className="mt-6 flex gap-3 lg:max-w-[34rem]">
				<form
					role="search"
					className="lj-busca"
					onSubmit={e => {
						e.preventDefault();
						(e.currentTarget.elements.namedItem("q") as HTMLInputElement)?.blur();
					}}
				>
					<Lupa />
					<input
						type="search"
						name="q"
						value={filtro.termo}
						onChange={e => setFiltro({ ...filtro, termo: e.target.value })}
						placeholder="Buscar"
						aria-label="Buscar produtos"
						enterKeyHint="search"
					/>
					{filtro.termo && (
						<button
							type="button"
							className="lj-icone-botao -mr-2 h-9 w-9"
							onClick={() => setFiltro({ ...filtro, termo: "" })}
							aria-label="Limpar a busca"
						>
							<Fechar tamanho={16} />
						</button>
					)}
				</form>

				<button
					type="button"
					className="lj-btn lj-btn-claro flex-none px-4 lg:hidden"
					onClick={() => setGaveta(true)}
					aria-label={marcados > 0 ? `Filtros, ${marcados} ativos` : "Filtros"}
				>
					<IconeFiltro />
					{marcados > 0 && (
						<span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--lj-acao)] px-1 text-[11px] font-bold text-[var(--lj-acao-tinta)]">
							{marcados}
						</span>
					)}
				</button>
			</div>

			<div className="mt-8 lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-10">
				{/* No desktop os filtros ficam sempre à vista: a coluna existe e sobra. */}
				<aside className="hidden lg:block">
					<div className="flex items-baseline justify-between gap-3">
						<h2 className="lj-olho">Filtros</h2>
						{marcados > 0 && (
							<button
								type="button"
								className="lj-mini underline"
								onClick={() => setFiltro({ ...FILTRO_VAZIO, termo: filtro.termo })}
							>
								limpar
							</button>
						)}
					</div>
					<div className="mt-4">
						<PainelFiltros base={produtos} nomes={nomes} filtro={filtro} mudar={setFiltro} />
					</div>
				</aside>

				<div>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<p className="lj-mini" aria-live="polite">
							{resultado.length === 0
								? "Nenhum produto"
								: resultado.length === 1
									? "1 produto"
									: `${resultado.length} produtos`}
						</p>
						<label className="lj-mini flex items-center gap-2">
							Ordenar
							<select
								className="lj-select"
								value={ordem}
								onChange={e => setOrdem(e.target.value as Ordem)}
							>
								{ORDENS.map(o => (
									<option key={o.id} value={o.id}>
										{o.nome}
									</option>
								))}
							</select>
						</label>
					</div>

					{resultado.length === 0 ? (
						<div className="lj-vazio">
							<CarretelVazio />
							<p className="font-semibold text-[var(--lj-tinta)]">
								Nada com esses filtros.
							</p>
							<p className="max-w-[34ch]">
								Tire um filtro, ou chame a gente no WhatsApp: muita coisa que fazemos não
								está no site.
							</p>
							<button
								type="button"
								className="lj-btn lj-btn-claro mt-1"
								onClick={() => setFiltro(FILTRO_VAZIO)}
							>
								Limpar os filtros
							</button>
						</div>
					) : (
						<div className="lj-grade mt-5">
							{resultado.map(p => (
								<Cartao key={p.id} produto={p} />
							))}
						</div>
					)}
				</div>
			</div>

			{gaveta && (
				<>
					<button
						type="button"
						className="lj-fundo lg:hidden"
						onClick={() => setGaveta(false)}
						aria-label="Fechar os filtros"
					/>
					<div
						className="lj-gaveta lg:hidden"
						role="dialog"
						aria-modal="true"
						aria-label="Filtros"
					>
						<div className="lj-puxador" aria-hidden="true" />
						<div className="flex items-center justify-between gap-3">
							<h2 className="lj-h3">Filtros</h2>
							<button
								type="button"
								className="lj-icone-botao"
								onClick={() => setGaveta(false)}
								aria-label="Fechar"
							>
								<Fechar />
							</button>
						</div>

						<div className="mt-3">
							<PainelFiltros base={produtos} nomes={nomes} filtro={filtro} mudar={setFiltro} />
						</div>

						{/* A barra fica colada embaixo: de 10 filtros em diante o botão
						    de aplicar sairia da tela e ninguém o acharia. */}
						<div className="sticky bottom-0 flex gap-2 bg-[var(--lj-bancada)] pb-4 pt-3">
							{marcados > 0 && (
								<button
									type="button"
									className="lj-btn lj-btn-fantasma flex-none"
									onClick={() => setFiltro({ ...FILTRO_VAZIO, termo: filtro.termo })}
								>
									Limpar
								</button>
							)}
							<button
								type="button"
								className="lj-btn flex-1"
								onClick={() => setGaveta(false)}
							>
								Ver {resultado.length}{" "}
								{resultado.length === 1 ? "produto" : "produtos"}
							</button>
						</div>
					</div>
				</>
			)}
		</div>
	);
}
