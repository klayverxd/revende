import Link from "next/link";

/**
 * 404 da aplicação inteira.
 *
 * Serve também o `notFound()` do extrato público (`/r/[token]`), e por isso é
 * deliberadamente genérico: não distingue "token não existe" de "token
 * desativado" de "rota inexistente". Qualquer diferença aqui confirmaria a
 * existência de um token para quem estivesse sondando.
 */
export default function NaoEncontrado() {
	return (
		<div className="flex min-h-screen items-center justify-center bg-canvas px-4">
			<div className="flex max-w-md flex-col items-center gap-4 text-center">
				<p className="text-5xl font-semibold tracking-tight text-hairline">404</p>

				<div className="flex flex-col gap-1">
					<h1 className="text-lg font-semibold text-ink">
						Página não encontrada
					</h1>
					<p className="text-sm text-ink/70">
						O endereço não existe, ou o link que você recebeu não está mais
						válido.
					</p>
				</div>

				<Link
					href="/hoje"
					className="text-sm font-medium text-primary underline underline-offset-2 hover:text-primary-hover"
				>
					Ir para o início
				</Link>
			</div>
		</div>
	);
}
