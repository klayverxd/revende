import Link from "next/link";
import { Card, PageHeading, Stat } from "@/components/ui";
import {
	carregarConfig,
	listarCategorias,
	listarProdutosVitrine,
	listarSecoes,
	listarTags,
	resumoVitrine,
} from "@/lib/queries/vitrine";
import SecoesView from "./SecoesView";

export default async function PaginaVitrine() {
	const [secoes, categorias, tags, produtos, resumo, config] = await Promise.all([
		listarSecoes(),
		listarCategorias(),
		listarTags(),
		listarProdutosVitrine(),
		resumoVitrine(),
		carregarConfig(),
	]);

	/**
	 * O que impede o site de ficar bom, dito antes de o usuário descobrir
	 * sozinho. Produto visível sem preço nem aparece na view pública — e nada
	 * na lista de produtos denuncia isso.
	 */
	const pendencias = [
		resumo.semPreco > 0 && {
			texto: `${resumo.semPreco} ${resumo.semPreco === 1 ? "produto visível está" : "produtos visíveis estão"} sem preço e não ${resumo.semPreco === 1 ? "aparece" : "aparecem"} no site.`,
			href: "/produtos",
		},
		resumo.semCategoria > 0 && {
			texto: `${resumo.semCategoria} sem categoria: ${resumo.semCategoria === 1 ? "não aparece" : "não aparecem"} nos atalhos da home.`,
			href: "/vitrine/produtos",
		},
		resumo.semDescricao > 0 && {
			texto: `${resumo.semDescricao} sem descrição para o cliente.`,
			href: "/vitrine/produtos",
		},
		!config.publicado && {
			texto: "A loja está despublicada: nada aparece no site, mesmo com produtos marcados.",
			href: "/vitrine/config",
		},
	].filter((p): p is { texto: string; href: string } => Boolean(p));

	return (
		<>
			<PageHeading
				titulo="Site de vendas"
				descricao="Monte a home: as seções, a capa de cada época e os produtos que aparecem em cada uma."
			/>

			<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
				<Card>
					<Stat
						rotulo="No site"
						valor={resumo.visiveis}
						nota={`de ${resumo.total} no catálogo`}
					/>
				</Card>
				<Card>
					<Stat rotulo="Seções ativas" valor={resumo.secoesAtivas} />
				</Card>
				<Card>
					<Stat rotulo="Categorias" valor={categorias.filter(c => c.ativo).length} />
				</Card>
				<Card>
					<Stat
						rotulo="Situação"
						valor={config.publicado ? "No ar" : "Fora do ar"}
						nota={config.loja_slug || "sem endereço"}
					/>
				</Card>
			</div>

			{pendencias.length > 0 && (
				<Card title="Antes de publicar">
					<ul className="flex flex-col gap-2">
						{pendencias.map(p => (
							<li key={p.texto} className="flex items-start gap-2 text-sm">
								<span
									aria-hidden
									className="mt-1.5 size-1.5 shrink-0 rounded-full bg-warning"
								/>
								<span className="text-ink">
									{p.texto}{" "}
									<Link href={p.href} className="font-medium text-accent underline">
										resolver
									</Link>
								</span>
							</li>
						))}
					</ul>
				</Card>
			)}

			<SecoesView
				secoes={secoes}
				categorias={categorias}
				tags={tags}
				produtos={produtos.filter(p => p.vitrine_visivel)}
			/>
		</>
	);
}
