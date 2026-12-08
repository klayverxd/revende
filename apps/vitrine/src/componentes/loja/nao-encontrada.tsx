import Link from "next/link";
import { Seta } from "./arte";
import { ChamadaWhatsApp } from "./blocos";
import { Formas } from "./formas";

/**
 * A página de "não encontrado", com a casa inteira em volta.
 *
 * Quem cai aqui quase sempre veio de um link: o de uma peça que saiu do site,
 * mandado no WhatsApp semanas atrás, ou um endereço cortado na hora de copiar.
 * A página genérica do Next (em inglês, branca, sem cabeçalho) fazia essa
 * pessoa achar que o site tinha acabado. Aqui ela vê a loja, entende o que
 * houve numa frase e tem as duas saídas que resolvem: o catálogo e a conversa.
 *
 * Serve às duas portas: `app/(loja)/not-found.tsx` (o `notFound()` de uma peça
 * que não existe) e `app/not-found.tsx` (qualquer endereço sem rota).
 */
export function NaoEncontrada() {
	return (
		<>
			<section className="lj-com-formas pb-4 pt-8 sm:pt-14">
				<Formas arranjo="leitura" />
				<div className="lj-faixa">
					<p className="lj-olho">Página não encontrada</p>
					<h1 className="lj-h1 mt-3">Este link não leva a nada</h1>
					<p className="lj-corpo mt-5">
						A peça pode ter saído do site, ou o endereço chegou com algum erro. O
						catálogo inteiro continua aqui.
					</p>
					<Link href="/produtos" className="lj-btn mt-7">
						Ver os produtos
						<span className="lj-btn-gota">
							<Seta />
						</span>
					</Link>
				</div>
			</section>
			<ChamadaWhatsApp
				titulo="Procurava uma peça específica?"
				texto="Manda o nome ou uma foto dela no WhatsApp que a gente encontra para você."
				assunto="Oi! Abri um link do site e a página não existe mais. Procurava uma peça."
			/>
		</>
	);
}
