import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";

interface Amostra {
	href: string;
	nome: string;
	resumo: string;
	risco: string;
}

/**
 * As oito direções em teste. A ordem aqui é a do contraste entre elas — vizinhas
 * são diferentes de propósito, para a comparação não virar um degradê.
 */
const AMOSTRAS: Amostra[] = [
	{
		href: "/amostras/brutalista",
		nome: "Neo-brutalismo divertido",
		resumo:
			"Bordas pretas grossas, sombras sólidas deslocadas, cores chapadas e tipografia display pesada. Botões que afundam ao tocar.",
		risco:
			"Contraste alto ajuda a leitura, mas a cara é forte: pode não vestir bem uma data religiosa.",
	},
	{
		href: "/amostras/tradicional",
		nome: "Tradicional",
		resumo:
			"Serifa clássica, grade simétrica, muito branco, selos de garantia e prazo. Diz “pode comprar” sem precisar falar.",
		risco:
			"Vira e-commerce genérico se o feito à mão não aparecer — e aqui o feito à mão é o produto.",
	},
	{
		href: "/amostras/retropop",
		nome: "Retropop",
		resumo:
			"Paleta quente dos anos 60–70 — creme, laranja, mostarda — contra o azul da marca. Pílulas, arcos, bolinhas e grão.",
		risco:
			"A paleta quente disputa com o azul: o azul precisa de espaço para continuar sendo a âncora.",
	},
	{
		href: "/amostras/swiss",
		nome: "Swiss Modernism",
		resumo:
			"Grade rígida e visível, grotesca neutra, hierarquia só por tamanho e peso, zero ornamento. A cor é sinal, não enfeite.",
		risco:
			"É fria. Uma loja com cara de consultoria não vende lembrancinha de Dia dos Professores.",
	},
	{
		href: "/amostras/minimalista",
		nome: "Minimalista divertido",
		resumo:
			"Muito espaço e poucos elementos, com um gesto divertido por tela — um detalhe que se move, uma cor no ponto exato.",
		risco:
			"Se a diversão não for real, é só minimalismo sem graça — e aí não se distingue da Tradicional.",
	},
	{
		href: "/amostras/clay",
		nome: "Soft 3D / Claymorphism",
		resumo:
			"Superfícies de massinha: cantos muito arredondados, sombra interna e externa, pastéis saturados, volume de verdade.",
		risco:
			"Contraste baixo é o pecado nativo do estilo, e sombra macia não pode ser o único sinal de que algo é clicável.",
	},
	{
		href: "/amostras/organica",
		nome: "Formas orgânicas",
		resumo:
			"Formas fluidas, cantos muito arredondados, cores suaves com o azul de âncora e tipografia amigável.",
		risco:
			"A mais coringa das oito e também a que menos chama atenção no feed do Instagram.",
	},
	{
		href: "/amostras/playful3d",
		nome: "Playful 3D",
		resumo:
			"As peças em perspectiva, com sombra de direção consistente e profundidade em camadas. A estética e o produto são a mesma coisa.",
		risco: "Custa caro no 4G, e é fácil escorregar para formas 3D bonitas que a impressora não faz.",
	},
];

export default function IndiceAmostras() {
	return (
		<main className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
			<p className="text-sm font-medium text-marca">{MARCA.nome}</p>
			<h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
				Oito direções para o site de vendas
			</h1>
			<p className="mt-3 text-neutral-600">
				Cada página é um site de verdade, com os mesmos produtos e os mesmos dados — muda
				só a direção visual. Todas têm o seletor de tema sazonal, para mostrar se a base
				veste Natal, Dia dos Professores e data religiosa sem trocar de identidade.
			</p>
			<p className="mt-2 text-neutral-600">
				<strong className="font-medium text-neutral-900">Abra no celular primeiro.</strong>{" "}
				Foi onde elas foram desenhadas, e é por onde a maioria dos seus clientes chega.
			</p>

			<ul className="mt-8 flex flex-col gap-3">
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
				A comparação escrita, com a recomendação, fica em{" "}
				<code className="rounded bg-neutral-100 px-1.5 py-0.5">docs/vitrine/amostras.md</code>
				. Nenhuma direção foi escolhida ainda — a escolha é sua.
			</p>
		</main>
	);
}
