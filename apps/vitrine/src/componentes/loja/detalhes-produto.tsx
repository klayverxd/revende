import Link from "next/link";
import { ROTULO_DISPONIBILIDADE, type Produto } from "@/dados/loja";
import type { CorFilamento } from "@/dados/cores";
import { Mais } from "./arte";
import { LequeDeCores } from "./leque-cores";

/**
 * As três dúvidas que aparecem embaixo da ficha.
 *
 * São sempre as mesmas três, e são as que chegam no WhatsApp antes de toda
 * compra: "dá para pôr o nome?", "como eu pago?" e "quando chega?". Responder
 * na página é a diferença entre fechar ali e abrir uma conversa que morre.
 *
 * **O texto é do produto, não genérico.** Uma peça que não é personalizável
 * dizendo "escreva o nome que quiser" é pior do que não ter seção nenhuma, e
 * o prazo é o número que o cliente veio buscar — ele entra na resposta, não
 * numa frase que manda olhar em outro lugar.
 *
 * Reusa `.lj-dobra`, a mesma sanfona das dúvidas da home: `<details>` nativo,
 * que abre sem JavaScript e já vem com o estado no teclado.
 *
 * Ao lado, no desktop (embaixo, no celular), "Nossas cores": o leque da home
 * em versão compacta, com as cores que temos agora. Fica na coluna da
 * direita, a mesma da ficha técnica lá em cima, onde antes sobrava um vão.
 */

interface Dobra {
	readonly titulo: string;
	readonly corpo: React.ReactNode;
}

function dobras(produto: Produto): Dobra[] {
	const entrega = ROTULO_DISPONIBILIDADE[produto.disponibilidade];
	const temCor = produto.cores.length > 1;

	const personalizacao: React.ReactNode = produto.personalizavel ? (
		<>
			Esta peça sai com o nome, a frase, a foto ou o tema que você escolher.
			Escreva no carrinho, junto do pedido{temCor ? ", e a cor você escolhe aqui em cima" : ""}.
			Quer outro tamanho, uma fonte diferente ou um detalhe que não está aqui?
			Fala com a gente antes de fechar: quase sempre dá.
		</>
	) : (
		<>
			Esta peça sai como está na foto{produto.medidas && `, em ${produto.medidas}`}
			{temCor ? ", na cor que você escolher aqui em cima" : ""}. Se você precisa de
			uma versão diferente (outro tamanho, um nome gravado, outra cor), manda uma
			mensagem: a gente faz sob medida e diz o preço antes.
		</>
	);

	return [
		{ titulo: "Personalização", corpo: personalizacao },
		{
			titulo: "Como funciona a compra",
			corpo: (
				<>
					Junte as peças no carrinho e toque em pedir: a mensagem chega pronta no
					nosso WhatsApp, com as peças e as cores que você escolheu. Ali a gente
					combina os detalhes, o valor, o prazo e o frete. Não há cadastro nem
					cartão no site, e a produção só começa depois do pagamento.
				</>
			),
		},
		{
			titulo: "Prazo e envio",
			corpo: (
				<>
					{entrega.explica && `${entrega.explica} `}
					{produto.prazo &&
						`A produção leva ${produto.prazo.toLowerCase()} a partir do pagamento. `}
					O frete
					depende do seu endereço e a gente combina no WhatsApp antes de postar.
					Nada é enviado sem você saber quando chega. Enviamos para todo o Brasil.
				</>
			),
		},
	];
}

export function DetalhesProduto({
	produto,
	cores = [],
}: {
	readonly produto: Produto;
	readonly cores?: readonly CorFilamento[];
}) {
	// A peça com cores próprias já tem a escolha lá em cima, que vai para o
	// carrinho: uma segunda lista de cores na mesma página brigaria com ela.
	const paleta = produto.cores.length > 1 ? [] : cores;
	return (
		<section className="lj-secao pt-0">
			<div className={`lj-faixa${paleta.length > 0 ? " lg:grid lg:grid-cols-2 lg:items-start lg:gap-12" : ""}`}>
				<div>
					<h2 className="lj-h3">Detalhes</h2>
					<div className="mt-4 max-w-[70ch]">
						{dobras(produto).map(d => (
							<details key={d.titulo} className="lj-dobra">
								<summary>
									{d.titulo}
									<Mais tamanho={20} />
								</summary>
								<p className="lj-dobra-corpo">{d.corpo}</p>
							</details>
						))}
					</div>
					<p className="lj-mini mt-1">
						<Link href="/como-funciona" className="inline-flex min-h-11 items-center font-semibold underline">
							Ver todas as dúvidas frequentes
						</Link>
					</p>
				</div>
				{paleta.length > 0 && (
					<div className="mt-10 lg:mt-0">
						<h2 className="lj-h3">Nossas cores</h2>
						<LequeDeCores cores={[...paleta]} compacto />
					</div>
				)}
			</div>
		</section>
	);
}
