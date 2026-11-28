/**
 * Esqueleto mostrado enquanto uma tela autenticada carrega.
 *
 * Repete a forma do conteúdo (cabeçalho e cards) em vez de um "carregando..."
 * centralizado, para a página não dar um salto quando os dados chegam.
 */
export default function Carregando() {
	return (
		<div className="mx-auto flex w-full max-w-7xl flex-col gap-6" aria-busy>
			<span className="sr-only">Carregando</span>

			<div className="flex flex-col gap-2">
				<div className="h-7 w-56 animate-pulse rounded-nested bg-hairline" />
				<div className="h-4 w-80 max-w-full animate-pulse rounded-nested bg-hairline/60" />
			</div>

			<div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
				{[0, 1, 2, 3].map(i => (
					<div
						key={i}
						className="h-40 animate-pulse rounded-card border border-hairline bg-paper"
					/>
				))}
			</div>
		</div>
	);
}
