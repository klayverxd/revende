import Link from "next/link";
import { Card, MigrationPendente, PageHeading, Stat } from "@/components/ui";
import { carregarOuPedirMigration } from "@/lib/queries/erro";
import {
	carregarConfig,
	listarCategorias,
	listarProdutosVitrine,
	listarSecoes,
	listarTags,
	resumoVitrine,
} from "@/lib/queries/vitrine";
import { MIGRATION_VITRINE } from "./constantes";
import SecoesView from "./SecoesView";

export default async function PaginaVitrine() {
	const carga = await carregarOuPedirMigration(() =>
		Promise.all([
			listarSecoes(),
			listarCategorias(),
			listarTags(),
			listarProdutosVitrine(),
			resumoVitrine(),
			carregarConfig(),
		]),
	);

	if (!carga.pronto) {
		return (
			<MigrationPendente
				arquivo={MIGRATION_VITRINE}
				oQueCria="traz as categorias, as tags, as seções e as views públicas do site"
				detalhe={carga.detalhe}
			/>
		);
	}

	const [secoes, categorias, tags, produtos, resumo, config] = carga.dados;

	const c = resumo.completude;

	/**
	 * O estado do catálogo em três frases, antes que alguém descubra sozinho.
	 *
	 * Os contadores vêm de `@/modules/vitrine/completude`, que olha o catálogo
	 * inteiro — e não só o que já está visível, como esta lista fazia. A
	 * diferença aparece justamente depois de uma carga em lote, quando quase
	 * tudo está fora do site esperando foto: a versão antiga mostrava zero
	 * pendência e dava a impressão de que não havia nada a fazer.
	 */
	const pendencias = [
		c.noArQuebrado > 0 && {
			texto: `${c.noArQuebrado} ${c.noArQuebrado === 1 ? "produto está no site" : "produtos estão no site"} sem preço, foto ou categoria — o cliente vê isso agora.`,
			href: "/vitrine/produtos",
			tom: "bg-danger",
		},
		c.quaseLa > 0 && {
			texto: `${c.quaseLa} ${c.quaseLa === 1 ? "produto está pronto" : "produtos estão prontos"} e ainda fora do site: é um clique.`,
			href: "/vitrine/produtos",
			tom: "bg-success",
		},
		c.aCompletar > 0 && {
			texto: `${c.aCompletar} ${c.aCompletar === 1 ? "produto ainda precisa" : "produtos ainda precisam"} de foto, preço ou categoria.`,
			href: "/vitrine/produtos",
			tom: "bg-warning",
		},
		c.soInterno > 0 && {
			texto: `${c.soInterno} sem custo cadastrado: o site não liga, mas a margem sim.`,
			href: "/produtos",
			tom: "bg-mid-gray",
		},
		!config.publicado && {
			texto: "A loja está despublicada: nada aparece no site, mesmo com produtos marcados.",
			href: "/vitrine/config",
			tom: "bg-danger",
		},
	].filter((p): p is { texto: string; href: string; tom: string } => Boolean(p));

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
									className={`mt-1.5 size-1.5 shrink-0 rounded-full ${p.tom}`}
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
