import { redirect } from "next/navigation";

/**
 * A tela antiga do pedido saiu do caminho.
 *
 * Acrescentar um item era: esteira → card → ESTA página → formulário completo
 * num modal, que apagava e reinseria a lista inteira. Quatro superfícies para
 * uma linha — e o "voltar" daqui ia para `/pedidos`, que redireciona para
 * `/producao`, então o caminho de volta passava por um desvio.
 *
 * Tudo o que esta página fazia agora está no card: itens, cliente, canal,
 * pagamento, anexos. Link antigo, favorito e notificação continuam chegando
 * ao lugar certo por aqui.
 */
export default async function PedidoPage({
	params,
}: {
	readonly params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	redirect(`/producao/${id}`);
}
