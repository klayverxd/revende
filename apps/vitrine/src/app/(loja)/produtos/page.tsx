import type { Metadata } from "next";
import { Catalogo } from "@/componentes/loja/catalogo";
import { ChamadaWhatsApp } from "@/componentes/loja/blocos";
import type { Filtro, Ordem } from "@/dados/loja";
import { carregarCatalogo } from "@/dados/catalogo-servidor";

export const metadata: Metadata = {
	title: "Produtos | Imprimimos 3D",
	description:
		"Todo o catálogo: chaveiros, lembrancinhas, letreiros, luminárias, brinquedos, miniaturas e utilidades. Filtre por categoria, ocasião e por quando você precisa.",
	// Os filtros ficam na URL (?categoria=…), e todas as combinações são a
	// mesma página para o Google: uma só no índice, sem dezenas de cópias.
	alternates: { canonical: "/produtos" },
};

type Params = Record<string, string | string[] | undefined>;

/** Um parâmetro de URL pode vir uma vez ou várias; aqui é sempre lista. */
function lista(valor: string | string[] | undefined): string[] {
	if (valor === undefined) return [];
	return Array.isArray(valor) ? valor : [valor];
}

/**
 * O filtro nasce na URL e só depois vira estado do cliente.
 *
 * É o que faz `/produtos?ocasiao=natal` funcionar vindo de um link do
 * WhatsApp, do rodapé ou da capa de uma seção — sem isso, cada entrada
 * precisaria de uma rota própria.
 */
export default async function PaginaProdutos({
	searchParams,
}: {
	searchParams: Promise<Params>;
}) {
	const [params, catalogo] = await Promise.all([searchParams, carregarCatalogo()]);
	const { produtos, categorias, ocasioes, temasProduto } = catalogo;
	const q = params.q;

	const inicial: Filtro = {
		termo: typeof q === "string" ? q : "",
		categorias: lista(params.categoria),
		ocasioes: lista(params.ocasiao),
		temas: lista(params.tema),
		disponibilidades: lista(params.entrega) as Filtro["disponibilidades"],
		personalizavel: params.personalizavel === "1",
		promocao: params.promocao === "1",
	};

	const ordem = (typeof params.ordem === "string" ? params.ordem : "relevancia") as Ordem;

	return (
		<>
			<Catalogo
				inicial={inicial}
				ordemInicial={ordem}
				produtos={produtos}
				nomes={{ categorias, ocasioes, temasProduto }}
			/>
			<ChamadaWhatsApp />
		</>
	);
}
