import Link from "next/link";
import { MARCA } from "@imprimimos/tokens";
import { linkAssunto } from "@/dados/loja";
import { carregarCatalogo } from "@/dados/catalogo-servidor";
import { INSTAGRAM } from "@/dados/instagram";
import { REVENDA_ABERTA } from "@/dados/revenda";
import { Insta, Whats } from "./arte";
import { SeloEmBreve } from "./em-breve";
import { Formas } from "./formas";

/**
 * O rodapé.
 *
 * Carrega as categorias porque é a segunda chance de quem rolou o site
 * inteiro sem achar o que queria — e porque é o que o Google lê para
 * entender que o site tem mais do que a home.
 */
export async function Rodape() {
	const { categorias } = await carregarCatalogo();
	return (
		<footer className="lj-rodape">
			{/* O fecho da página também é superfície cheia: ganha formas. */}
			<Formas arranjo="rodape" />
			<div className="lj-pontos absolute inset-0 -z-10" aria-hidden="true" />
			<div className="lj-faixa">
				<div className="lj-rodape-grade">
					<div>
						{/*
						 * O logo redondo (`logo.svg`), não o horizontal: o cabeçalho
						 * já assina com a palavra, e o rodapé fecha com o desenho
						 * completo — o bico sobre IMPRI/MIMOS. Pedido do usuário,
						 * 2026-12-07.
						 */}
						<p className="mb-4">
							<span className="sr-only">{MARCA.nome}</span>
							<span className="lj-logo-chao" aria-hidden="true">
								<span className="lj-logo-redondo" />
							</span>
						</p>
						<p className="lj-display mb-3 text-[1.0625rem] text-[var(--lj-navy-suave)]">
							{MARCA.lema}
						</p>
						<p className="text-[0.9375rem] leading-relaxed">
							Peças impressas em 3D. Você escolhe o modelo e a cor. A gente imprime e
							manda para todo o Brasil.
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
								{REVENDA_ABERTA ? (
									<Link href="/revendedores">Seja um revendedor</Link>
								) : (
									<Link href="/revendedores" className="gap-2">
										Revenda
										<SeloEmBreve />
									</Link>
								)}
							</li>
							<li>
								<Link href="/contato#quem-somos">Quem somos</Link>
							</li>
							<li>
								<Link href="/contato">Contato</Link>
							</li>
						</ul>
					</nav>
				</div>

				<p className="lj-mini lj-rodape-fim">
					{MARCA.lema}. © {new Date().getFullYear()} {MARCA.nome}.
				</p>
			</div>
		</footer>
	);
}
