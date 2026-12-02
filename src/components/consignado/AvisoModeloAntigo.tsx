import Link from "next/link";
import { Archive } from "lucide-react";

/**
 * O aviso que marca as telas do consignado antigo como histórico.
 *
 * `envio`, `envio_item` e as conferências por envio continuam de pé e
 * continuam sendo lidas — a migration 030 converteu tudo em movimentações,
 * mas o registro original fica. O que mudou é que **nada escreve mais aqui**:
 * sem este aviso, a tela parece viva e convida a lançar num lugar de onde o
 * saldo já não sai.
 *
 * Não tem `DROP` no horizonte: apagar o original tiraria a única forma de
 * conferir a conversão.
 */
export default function AvisoModeloAntigo({
	children,
}: {
	readonly children?: React.ReactNode;
}) {
	return (
		<div className="flex items-start gap-3 rounded-card border border-hairline bg-surface-alt px-4 py-3">
			<Archive aria-hidden className="mt-0.5 size-4 shrink-0 text-mid-gray" />
			<p className="text-sm text-mid-gray">
				{children ?? (
					<>
						Histórico do modelo antigo, só para consulta. O que está hoje em cada
						loja, e tudo o que entra e sai, vive no livro de movimentações.
					</>
				)}{" "}
				<Link href="/revendedores" className="font-medium text-accent hover:underline">
					Ir para as lojas
				</Link>
				.
			</p>
		</div>
	);
}
