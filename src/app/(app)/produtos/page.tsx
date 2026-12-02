import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "@/components/ui";
import { buscarEstoque } from "@/app/(app)/estoque/actions";
import { carregarMarkups } from "@/lib/queries/calculadora";
import { listarProdutosVitrine } from "@/lib/queries/vitrine";
import { faltasDoProduto, type Falta } from "@/modules/vitrine/completude";
import ProdutosTable, { type ProdutoRow } from "./ProdutosTable";

/**
 * O que falta em cada produto, por modelo_id.
 *
 * Numa consulta à parte e **falhando em silêncio** de propósito: os campos do
 * site vêm da migration 025, e um catálogo inteiro que não abre porque o aviso
 * de "falta foto" não carregou seria um estrago muito maior que o aviso.
 * Sem ela, o catálogo aparece igual, só sem as marcações.
 */
async function faltasPorProduto(): Promise<Map<string, Falta[]>> {
	try {
		const produtos = await listarProdutosVitrine();
		return new Map(produtos.map(p => [p.modelo_id, faltasDoProduto(p)]));
	} catch {
		return new Map();
	}
}

export default async function ProdutosPage() {
	const supabase = await createClient();

	// Fetch modelos ativos com preços e estoque
	const [{ data: modelos }, { data: precos }, estoque, markups, faltas] = await Promise.all([
		supabase
			.from("modelo")
			.select("modelo_id, codigo, nome, custo_producao, estoque_minimo, ativo")
			.is("deleted_at", null)
			.order("nome"),
		supabase
			.from("modelo_preco")
			.select("modelo_id, quantidade_minima, preco, rotulo")
			.eq("ativo", true)
			.is("deleted_at", null),
		buscarEstoque(),
		carregarMarkups(),
		faltasPorProduto(),
	]);

	// Calcula estoque disponível por modelo
	const estoqueMap: Record<string, number> = {};
	for (const row of estoque) {
		estoqueMap[row.modelo_id] = row.disponivel;
	}

	// Resolve preços por modelo
	const precoMap: Record<string, number | null> = {};
	const atacadoMap: Record<string, { preco: number; qtd: number } | null> = {};
	for (const p of precos ?? []) {
		if (p.quantidade_minima === 1) {
			precoMap[p.modelo_id] = p.preco;
		} else if (p.rotulo === "Atacado") {
			atacadoMap[p.modelo_id] = { preco: p.preco, qtd: p.quantidade_minima };
		}
	}

	const rows: ProdutoRow[] = (modelos ?? []).map(m => ({
		modelo_id: m.modelo_id,
		codigo: m.codigo,
		nome: m.nome,
		custo_producao: m.custo_producao,
		estoque_minimo: m.estoque_minimo ?? 0,
		ativo: m.ativo,
		preco_1un: precoMap[m.modelo_id] ?? null,
		preco_atacado: atacadoMap[m.modelo_id]?.preco ?? null,
		qtd_atacado: atacadoMap[m.modelo_id]?.qtd ?? null,
		estoque_disponivel: estoqueMap[m.modelo_id] ?? 0,
		// Produto inativo não está na consulta do site; fica sem marcação, e
		// está certo: ele não vai a lugar nenhum.
		faltas: faltas.get(m.modelo_id) ?? [],
	}));

	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
			<PageHeading
				titulo="Produtos"
				descricao="O catálogo com custo, preço de venda e estoque de cada peça."
			/>
			<ProdutosTable produtos={rows} markups={markups} />
		</div>
	);
}
