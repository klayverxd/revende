/**
 * O feed do Instagram que a home mostra.
 *
 * ────────────────────────────────────────────────────────────────────────────
 * POR QUE OS ARQUIVOS SÃO NOSSOS, e não um widget.
 *
 * O caminho óbvio seria um Elfsight ou um SnapWidget da vida: cola um
 * `<script>` e aparece o feed. Três motivos para não:
 *
 *   1. PESO. São 80–200 kB de JavaScript de terceiro, mais as imagens vindo
 *      de outro domínio, num site que inteiro tem 121 kB e é aberto no 4G
 *      vindo do próprio Instagram.
 *   2. CONTROLE. O widget traz o visual DELE — cantos, sombras, tipografia —
 *      no meio de uma página que gastou muito para ter os seus.
 *   3. DURABILIDADE. É mais um serviço que pode mudar de preço, cair ou
 *      encerrar, levando junto um bloco da home.
 *
 * Então as capas ficam em `public/reels/` e a lista aqui. Quem preenche é
 * `scripts/baixar-reels.mjs`, que fala com a API do Instagram, baixa as capas
 * e reescreve `instagram.json`. Rodar aquilo é um comando; o site não depende
 * de nada em tempo de execução.
 *
 * ENQUANTO A LISTA ESTIVER VAZIA o bloco não some: ele vira a chamada curta,
 * só com o convite e o botão. É de propósito — um site sem feed configurado
 * ainda precisa mandar quem está interessado para o perfil.
 * ────────────────────────────────────────────────────────────────────────────
 */
import dados from "./instagram.json";

export interface Reel {
	/** O id da mídia no Instagram. Serve de chave e de nome do arquivo. */
	readonly id: string;
	/** O endereço do post. É para onde o cartão leva. */
	readonly permalink: string;
	/** Caminho da capa dentro de `public/`. */
	readonly capa: string;
	/** A legenda, cortada. Vira o rótulo acessível do cartão. */
	readonly legenda: string;
}

export const INSTAGRAM = {
	perfil: dados.perfil,
	url: `https://www.instagram.com/${dados.perfil}/`,
	reels: dados.reels as readonly Reel[],
};
