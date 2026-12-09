import { notFound } from "next/navigation";
import { buscarCardCompleto, buscarMembros } from "@/lib/queries/card";
import { buscarEtiquetas } from "@/lib/queries/esteira";
import { buscarModelos } from "@/app/(app)/pedidos/actions";
import { PageHeader } from "@/components/layout/PageHeader";
import { sufixoDaBusca } from "@/modules/pedido/busca";
import { marcarAvisosDoCard } from "@/app/(app)/avisos/actions";
import CardDetalhe from "./CardDetalhe";

interface Props {
	readonly params: Promise<{ id: string }>;
	/** `?q=` é a busca da esteira, devolvida no "Voltar". */
	readonly searchParams: Promise<{ q?: string | string[] }>;
}

export default async function CardPage({ params, searchParams }: Props) {
	const { id } = await params;
	const { q } = await searchParams;
	const voltarPara = `/producao${sufixoDaBusca(typeof q === "string" ? q : "")}`;

	const [card, etiquetas, membros, modelosRaw] = await Promise.all([
		buscarCardCompleto(id),
		buscarEtiquetas(),
		buscarMembros(),
		buscarModelos(),
		// Quem abriu o card já viu o que havia nele: os avisos dele saem do
		// sininho. Arrumação — se falhar, o card abre do mesmo jeito.
		marcarAvisosDoCard(id).catch(() => undefined),
	]);

	if (!card) notFound();

	/**
	 * O preço sugerido é o do catálogo para uma unidade. É o que a tela
	 * preenche sozinha quando se escolhe o produto — redigitar à mão é onde o
	 * valor do pedido começa a divergir do preço de tabela.
	 */
	const modelos = modelosRaw.map(m => ({
		modelo_id: m.modelo_id,
		codigo: m.codigo,
		nome: m.nome,
		custo_producao: m.custo_producao,
		preco_sugerido:
			m.preco?.find(p => p.ativo && (p.quantidade_minima ?? 1) <= 1)?.preco ?? null,
	}));

	return (
		<>
			<PageHeader title={card.titulo?.trim() || card.numero_pedido} />
			<CardDetalhe
				card={card}
				etiquetasDisponiveis={etiquetas}
				modelos={modelos}
				anexos={card.anexos.map(a => ({
					anexoId: a.anexo_id,
					nome: a.nome,
					tipo: a.tipo,
					ehCapa: a.eh_capa,
					url: a.url,
				}))}
				membros={membros}
				voltarPara={voltarPara}
			/>
		</>
	);
}
