"use client";

/**
 * Os quatro estados do card, lado a lado, para o dono comparar.
 *
 * O "pressionado" fica travado por classe: no celular ninguém consegue
 * segurar o dedo e olhar a tela ao mesmo tempo, e sem isso o estado não
 * entraria na comparação.
 */
import { produtoPorId, type Produto } from "@/dados/catalogo";
import { Cartao } from "./cartao";

const ESTADOS: Array<{ rotulo: string; id: string; pressionado?: boolean }> = [
	{ rotulo: "Normal", id: "cortador-estrela" },
	{ rotulo: "Pressionado", id: "chaveiro-nome", pressionado: true },
	{ rotulo: "Promoção", id: "carimbo-logo" },
	{ rotulo: "Esgotado", id: "letreiro-mesa" },
];

interface PropsEstados {
	aoAdicionar: (produto: Produto) => void;
}

export function Estados({ aoAdicionar }: PropsEstados) {
	return (
		<section className="p3-estados" aria-labelledby="p3-estados-titulo">
			<div className="p3-largura">
				<p className="p3-nota">Card de produto</p>
				<h2 className="p3-secao-titulo" id="p3-estados-titulo">
					Os quatro estados
				</h2>
			</div>
			<ul className="p3-estados-trilho trilho p3-largura">
				{ESTADOS.map(estado => {
					const produto = produtoPorId(estado.id);
					if (!produto) return null;
					return (
						<li key={estado.rotulo} className="p3-estados-item">
							<p className="p3-estados-rotulo">{estado.rotulo}</p>
							<Cartao produto={produto} aoAdicionar={aoAdicionar} pressionado={estado.pressionado} />
						</li>
					);
				})}
			</ul>
		</section>
	);
}
