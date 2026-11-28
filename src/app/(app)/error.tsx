"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui";

/**
 * Limite de erro das telas autenticadas.
 *
 * Mostra o que aconteceu e o que fazer — nunca a mensagem crua do banco, que
 * pode conter nome de coluna e estrutura interna. O `digest` é o que liga esta
 * tela à linha do log do servidor.
 */
export default function ErroNaTela({
	error,
	reset,
}: Readonly<{ error: Error & { digest?: string }; reset: () => void }>) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	return (
		<div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
			<TriangleAlert aria-hidden className="size-6 text-warning" />
			<div>
				<h1 className="text-lg font-semibold text-ink">Esta tela não carregou</h1>
				<p className="mt-1 text-sm text-ink/70">
					Pode ter sido uma falha de conexão. Tente de novo; se continuar, recarregue a
					página.
				</p>
			</div>
			<Button onClick={reset}>Tentar de novo</Button>
			{error.digest && (
				<p className="text-xs text-mid-gray">
					Código do erro: <span className="tabular-nums">{error.digest}</span>
				</p>
			)}
		</div>
	);
}
