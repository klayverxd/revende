import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";
import { categorias, linkAssunto } from "@/dados/loja";
import { INSTAGRAM } from "@/dados/instagram";
import { Bico, Insta, Whats } from "./arte";
import { Formas } from "./formas";
import { Marca } from "./marca";

/**
 * O rodapé.
 *
 * Carrega as categorias porque é a segunda chance de quem rolou o site
 * inteiro sem achar o que queria — e porque é o que o Google lê para
 * entender que o site tem mais do que a home.
 */
export function Rodape() {
	return (
		<footer className="lj-rodape">
			{/* O fecho da página também é superfície cheia: ganha formas. */}
			<Formas arranjo="rodape" />
			<div className="lj-pontos absolute inset-0 -z-10" aria-hidden="true" />
			<div className="lj-faixa">
				<div className="lj-rodape-grade">
					<div>
						<p className="lj-marca mb-2 text-[1.375rem]">
							<Marca />
						</p>
						<p className="lj-display mb-3 text-[1.0625rem] text-[var(--tema-capa-traco)]">
							{MARCA.lema}
						</p>
						<p className="text-[0.9375rem] leading-relaxed">
							Peças impressas em 3D, feitas à mão por um casal. Você escolhe o modelo e a
							cor. A gente imprime e manda para todo o Brasil.
						</p>
						<div className="mt-4 flex flex-wrap gap-2">
							<a
								className="lj-btn lj-btn-claro"
								href={linkAssunto("Oi! Vim pelo site.")}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Whats tamanho={18} />
								WhatsApp
							</a>
							<a
								className="lj-btn lj-btn-fantasma"
								href={INSTAGRAM.url}
								target="_blank"
								rel="noopener noreferrer"
							>
								<Insta tamanho={18} />
								Instagram
							</a>
						</div>
					</div>

					<nav aria-labelledby="rodape-categorias">
						<h3 id="rodape-categorias">Categorias</h3>
						<ul className="flex flex-col">
							{categorias.map(c => (
								<li key={c.id}>
									<Link href={`/produtos?categoria=${c.id}`}>{c.nome}</Link>
								</li>
							))}
						</ul>
					</nav>

					<nav aria-labelledby="rodape-loja">
						<h3 id="rodape-loja">A loja</h3>
						<ul className="flex flex-col">
							<li>
								<Link href="/produtos">Todos os produtos</Link>
							</li>
							<li>
								<Link href="/como-funciona">Como funciona</Link>
							</li>
							<li>
								<Link href="/revendedores">Seja um revendedor</Link>
							</li>
							<li>
								<Link href="/contato">Contato</Link>
							</li>
						</ul>
					</nav>
				</div>

				<p className="lj-mini mt-10 flex items-center gap-2">
					<Bico tamanho={18} />
					{MARCA.lema}. © {new Date().getFullYear()} {MARCA.nome}.
				</p>
			</div>
		</footer>
	);
}
