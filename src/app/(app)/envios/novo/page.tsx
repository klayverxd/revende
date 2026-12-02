import { redirect } from "next/navigation";

interface PageProps {
	/** `/envios/novo?revendedor=<uuid>` — o link antigo, vindo da página da loja. */
	readonly searchParams: Promise<{ revendedor?: string }>;
}

/**
 * O formulário de novo envio saiu: enviar virou um movimento do livro.
 *
 * Era a última porta que ainda escrevia em `envio`/`envio_item` — e escrever
 * ali depois da conversão da migration 030 criava mercadoria que o saldo da
 * loja não enxerga. Em vez de apagar o caminho, ele leva para onde a ação
 * existe de verdade: a aba Saldo da loja, com Enviar, Repor, Devolver,
 * Conferir e Perda lado a lado.
 *
 * Sem a loja na URL não há para onde levar com precisão, então cai na lista.
 */
export default async function NovoEnvioPage({ searchParams }: Readonly<PageProps>) {
	const { revendedor } = await searchParams;
	redirect(revendedor ? `/revendedores/${revendedor}/saldo` : "/revendedores");
}
