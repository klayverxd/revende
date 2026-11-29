import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";
import { categorias, linkAssunto } from "@/dados/loja";
import { Bico, Insta, Whats } from "./arte";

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
			<div className="lj-faixa">
				<div className="lj-rodape-grade">
					<div>
						<p className="lj-marca mb-1">
							<span className="lj-fio-marca" aria-hidden="true" />
							{MARCA.nome}
						</p>
						<p className="lj-display mb-3 text-[1.0625rem] text-[var(--lj-azul)]">
							{MARCA.lema}
						</p>
						<p className="lj-corpo text-[0.9375rem]">
							Peças impressas em 3D, feitas à mão por um casal. Você escolhe o modelo e a
							cor; a gente imprime, confere peça por peça e manda para todo o Brasil.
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
								href="https://www.instagram.com/"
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
					Impresso, conferido e embalado por nós dois. © {new Date().getFullYear()}{" "}
					{MARCA.nome}.
				</p>
			</div>
		</footer>
	);
}
