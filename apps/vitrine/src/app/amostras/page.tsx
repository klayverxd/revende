import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";

const AMOSTRAS = [
	{
		href: "/amostras/brutalista",
		nome: "Neo-brutalismo divertido",
		resumo:
			"Bordas pretas grossas, sombras sólidas deslocadas, cores chapadas e tipografia display pesada. Botões que afundam ao tocar.",
		risco: "O contraste alto ajuda a leitura, mas a cara é forte: pode não vestir bem uma data religiosa.",
	},
	{
		href: "/amostras/retropop",
		nome: "Retropop",
		resumo:
			"Paleta quente dos anos 60–70 — creme, laranja, mostarda — contra o azul da marca. Pílulas, arcos, bolinhas e grão.",
		risco: "A paleta quente é alegre o ano todo, mas disputa com o azul: o azul precisa de espaço para continuar sendo a âncora.",
	},
	{
		href: "/amostras/organica",
		nome: "Formas orgânicas",
		resumo:
			"Formas fluidas, cantos muito arredondados, cores suaves com o azul de âncora e tipografia amigável.",
		risco: "A mais coringa das três e a mais fácil de vestir qualquer data — e também a que menos chama atenção no feed.",
	},
];

export default function IndiceAmostras() {
	return (
		<main className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
			<p className="text-sm font-medium text-marca">{MARCA.nome}</p>
			<h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
				Três direções para o site de vendas
			</h1>
			<p className="mt-3 text-neutral-600">
				Cada página é um site de verdade, com as mesmas peças e os mesmos dados — muda só
				a direção visual. Todas têm o seletor de tema sazonal no topo, para mostrar que a
				base veste Natal, Dia dos Professores e data religiosa sem trocar de identidade.
			</p>
			<p className="mt-2 text-neutral-600">
				<strong className="font-medium text-neutral-900">Abra no celular primeiro.</strong>{" "}
				Foi onde elas foram desenhadas, e é por onde a maioria dos clientes chega.
			</p>

			<ul className="mt-8 flex flex-col gap-4">
				{AMOSTRAS.map(a => (
					<li key={a.href}>
						<Link
							href={a.href}
							className="block rounded-2xl border border-neutral-200 p-5 transition-colors hover:border-marca hover:bg-marca-claro/40"
						>
							<h2 className="text-lg font-semibold">{a.nome}</h2>
							<p className="mt-1 text-neutral-700">{a.resumo}</p>
							<p className="mt-2 text-sm text-neutral-500">
								<span className="font-medium text-neutral-700">Risco:</span> {a.risco}
							</p>
						</Link>
					</li>
				))}
			</ul>

			<p className="mt-10 text-sm text-neutral-500">
				A comparação escrita, com a recomendação, está em{" "}
				<code className="rounded bg-neutral-100 px-1.5 py-0.5">docs/vitrine/amostras.md</code>.
			</p>
		</main>
	);
}
