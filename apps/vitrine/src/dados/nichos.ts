import type { Catalogo, Categoria, Produto } from "./loja";

/**
 * A peça que representa um nicho em "O que você procura?".
 *
 * A seção já foi um disco com ícone e, depois, uma cápsula com ícone, e nas
 * duas o usuário esbarrou no mesmo ponto: o que pôr ali ("não tenho ideia do
 * que colocar"). A resposta é não escolher nada: a capa do nicho é um
 * produto dele, e muda sozinha quando o catálogo muda.
 *
 * A ordem da preferência:
 *   1. destaque COM foto — o que a loja quer mostrar, e mostrável;
 *   2. qualquer um com foto — foto vende mais que desenho;
 *   3. destaque sem foto — aparece desenhado, como no cartão;
 *   4. o primeiro da lista.
 *
 * Antes de tudo isso vale a capa FIXADA (`Categoria.capa`), quando houver e
 * o produto ainda estiver no nicho. Ela existe porque a regra acerta o
 * produto e pode errar a foto: em Festa e lembrancinhas o destaque com foto
 * era o letreiro de mesa, e a foto dele é um "Deus é fiel" — o nicho lia
 * como Religioso. Fixar é exceção; o padrão continua sendo não escolher.
 *
 * Nicho sem produto não tem capa (`undefined`), e quem chama não mostra o
 * nicho: atalho para uma prateleira vazia é um toque jogado fora.
 */
export function capaDoNicho(lista: readonly Produto[], fixada?: string): Produto | undefined {
	const temFoto = (p: Produto) => (p.fotos?.length ?? 0) > 0;
	return (
		(fixada ? lista.find(p => p.id === fixada) : undefined) ??
		lista.find(p => p.destaque && temFoto(p)) ??
		lista.find(temFoto) ??
		lista.find(p => p.destaque) ??
		lista[0]
	);
}

/** Os nichos que têm o que mostrar, cada um com a sua capa — na ordem do catálogo. */
export function nichosComCapa(
	c: Pick<Catalogo, "categorias" | "produtos">,
): (Categoria & { capa: Produto })[] {
	return c.categorias
		.map(cat => ({
			...cat,
			capa: capaDoNicho(
				c.produtos.filter(p => p.categoria === cat.id),
				cat.capa,
			),
		}))
		.filter((n): n is Categoria & { capa: Produto } => n.capa !== undefined);
}
