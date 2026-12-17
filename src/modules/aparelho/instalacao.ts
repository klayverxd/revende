/**
 * Como instalar o sistema como app neste aparelho.
 *
 * Só o Chrome (e os navegadores feitos sobre ele) deixa um botão do site
 * abrir a instalação. No iPhone não existe esse caminho: é o Compartilhar do
 * Safari. Um botão "Instalar" que não faz nada no iPhone ensinaria a pessoa a
 * não confiar nele — por isso cada situação tem a sua resposta.
 *
 * Puro: quem lê o navegador é o componente, e passa os fatos para cá.
 */

export type ComoInstalar =
	/** Já está aberto como app: não há o que oferecer. */
	| "instalado"
	/** O navegador entregou o pedido de instalação: um toque resolve. */
	| "botao"
	/** iPhone ou iPad: só pelo Compartilhar. */
	| "iphone"
	/** Navegador sem o pedido (ou ainda não entregou): pelo menu dele. */
	| "menu-do-navegador";

export interface FatosDaInstalacao {
	/** Aberto pela Tela de Início, não numa aba. */
	readonly instalado: boolean;
	readonly ehIOS: boolean;
	/** O navegador disparou `beforeinstallprompt` e ele ainda vale. */
	readonly temPedido: boolean;
}

export function comoInstalar(f: FatosDaInstalacao): ComoInstalar {
	if (f.instalado) return "instalado";
	// O iPhone vem antes do pedido: o Safari nunca o dispara, e um pedido
	// "falso" ali seria um botão morto.
	if (f.ehIOS) return "iphone";
	if (f.temPedido) return "botao";
	return "menu-do-navegador";
}

/** O passo a passo, quando um toque não basta. */
export const PASSOS_INSTALACAO: Record<"iphone" | "menu-do-navegador", readonly string[]> = {
	iphone: [
		"Abra o sistema no Safari.",
		"Toque em Compartilhar (o quadrado com a seta para cima).",
		"Toque em Adicionar à Tela de Início e depois em Adicionar.",
		"Daqui em diante, abra pelo ícone. Só assim o iPhone recebe os avisos.",
	],
	"menu-do-navegador": [
		"Toque no menu do navegador (os três pontinhos).",
		"Escolha Instalar app ou Adicionar à tela inicial.",
	],
};
