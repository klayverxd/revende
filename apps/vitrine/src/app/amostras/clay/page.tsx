import { AmostraClay } from "@/componentes/clay/amostra";

/**
 * `/amostras/clay` — Soft 3D / Claymorphism.
 *
 * A página é só a casca: o tema sazonal e o carrinho são estado, então tudo
 * vive no componente de cliente. Os dados continuam vindo do catálogo
 * fictício local (`src/dados/catalogo.ts`), igual às outras amostras, para a
 * comparação ser honesta.
 */
export default function PaginaClay() {
	return <AmostraClay />;
}
