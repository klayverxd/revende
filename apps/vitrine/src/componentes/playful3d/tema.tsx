"use client";

/**
 * Seletor de tema sazonal — aqui ele é o rolo que está na máquina.
 *
 * A direção inteira é feita de peças impressas, então a troca de estação tem
 * um lugar óbvio: o filamento. As amostras são redondas como carretel, com o
 * furo no meio e o brilho vindo de cima e da esquerda, como em toda sombra
 * desta página. Trocar o rolo repinta o bico, as peças das capas e os
 * destaques — a tipografia, a grade e os componentes não mudam.
 */
import type { CSSProperties } from "react";
import { temas, type TemaId } from "@/dados/catalogo";

/**
 * O hex de cada `--tema-destaque` do `globals.css`.
 *
 * O CSS sozinho não resolveria: as peças precisam da cor em TypeScript para
 * decidir se as linhas de camada saem claras ou escuras em cima dela. Se o
 * valor mudar no `globals.css`, muda aqui também.
 */
export const TINTA_TEMA: Record<TemaId, string> = {
	neutro: "#1e56d6",
	natal: "#0f7a3d",
	professores: "#b45309",
	religioso: "#5b4bb5",
};

interface PropsSeletor {
	atual: TemaId;
	aoTrocar: (tema: TemaId) => void;
}

export function SeletorTema({ atual, aoTrocar }: PropsSeletor) {
	return (
		<section className="p3-temas p3-largura" aria-labelledby="p3-temas-titulo">
			<h2 className="p3-temas-titulo" id="p3-temas-titulo">
				Rolo da vez
			</h2>
			<p className="p3-temas-ajuda">A loja veste a data. A peça é a mesma.</p>
			<div className="p3-temas-trilho trilho" role="group" aria-label="Tema sazonal da loja">
				{temas.map(tema => {
					const ativo = tema.id === atual;
					return (
						<button
							key={tema.id}
							type="button"
							className={`p3-rolo${ativo ? " p3-rolo-ativo" : ""}`}
							style={{ "--p3-fio": TINTA_TEMA[tema.id] } as CSSProperties}
							aria-pressed={ativo}
							onClick={() => aoTrocar(tema.id)}
						>
							<span className="p3-rolo-disco" aria-hidden="true" />
							<span className="p3-rolo-nome">{tema.nome}</span>
						</button>
					);
				})}
			</div>
		</section>
	);
}
