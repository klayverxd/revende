/**
 * Este aparelho recebe aviso? E, se não, por quê.
 *
 * A resposta muda o que o botão diz, e errar aqui custa caro: um botão
 * "Ativar" que não faz nada no iPhone ensina a pessoa a não confiar no
 * aviso. Cada situação tem uma frase própria na tela.
 *
 * Puro: quem lê o navegador é o componente, e passa os fatos para cá.
 */

export type SituacaoDoAparelho =
	/** O site não tem a chave pública VAPID: ninguém recebe, em aparelho nenhum. */
	| "sem-chave"
	/** Navegador sem service worker, push ou notificação. */
	| "sem-suporte"
	/** iPhone e iPad só recebem com o sistema adicionado à Tela de Início. */
	| "instalar-no-iphone"
	/** Sem service worker registrado — é o caso do `npm run dev`. */
	| "so-no-site-publicado"
	/** A pessoa recusou; o navegador não pergunta de novo. */
	| "bloqueado"
	| "desligado"
	| "ligado";

export interface FatosDoAparelho {
	readonly temChave: boolean;
	readonly temServiceWorker: boolean;
	readonly temPush: boolean;
	readonly temNotificacao: boolean;
	readonly ehIOS: boolean;
	/** Aberto como app (Tela de Início), não numa aba do navegador. */
	readonly instalado: boolean;
	readonly registrado: boolean;
	readonly permissao: "default" | "granted" | "denied";
	readonly inscrito: boolean;
}

export function situacaoDoAparelho(f: FatosDoAparelho): SituacaoDoAparelho {
	// Primeiro: sem a chave, mandar instalar no iPhone seria fazer a pessoa
	// trabalhar por um aviso que não vai chegar.
	if (!f.temChave) return "sem-chave";
	// Antes do suporte: no Safari do iPhone, fora da Tela de Início, o push
	// simplesmente não existe — e "sem suporte" mandaria a pessoa desistir
	// quando ela está a dois toques de conseguir.
	if (f.ehIOS && !f.instalado) return "instalar-no-iphone";
	if (!f.temServiceWorker || !f.temPush || !f.temNotificacao) return "sem-suporte";
	if (!f.registrado) return "so-no-site-publicado";
	if (f.permissao === "denied") return "bloqueado";
	if (f.permissao === "granted" && f.inscrito) return "ligado";
	return "desligado";
}

/**
 * iPhone ou iPad. O iPad com iPadOS se apresenta como Mac, e só o toque o
 * denuncia.
 */
export function ehIOS(userAgent: string, toques = 0): boolean {
	if (/iPhone|iPad|iPod/i.test(userAgent)) return true;
	return /Macintosh/i.test(userAgent) && toques > 1;
}

/** "Chrome no Windows" — para a pessoa reconhecer o aparelho depois. */
export function nomeDoAparelho(userAgent: string, toques = 0): string {
	const ua = userAgent;
	const sistema = ehIOS(ua, toques)
		? /iPad|Macintosh/i.test(ua)
			? "iPad"
			: "iPhone"
		: /Android/i.test(ua)
			? "Android"
			: /Windows/i.test(ua)
				? "Windows"
				: /Mac OS X|Macintosh/i.test(ua)
					? "Mac"
					: /Linux/i.test(ua)
						? "Linux"
						: null;

	const navegador = /Edg\//.test(ua)
		? "Edge"
		: /SamsungBrowser/.test(ua)
			? "Samsung Internet"
			: /Firefox|FxiOS/.test(ua)
				? "Firefox"
				: /Chrome|CriOS/.test(ua)
					? "Chrome"
					: /Safari/.test(ua)
						? "Safari"
						: null;

	if (navegador && sistema) return `${navegador} no ${sistema}`;
	return navegador ?? sistema ?? "Navegador";
}

/**
 * A chave pública VAPID (base64url) nos bytes que `pushManager.subscribe`
 * pede.
 */
export function chaveParaBytes(base64url: string): Uint8Array<ArrayBuffer> {
	const base64 = base64url.replaceAll("-", "+").replaceAll("_", "/");
	const completo = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
	const binario = atob(completo);
	const bytes = new Uint8Array(new ArrayBuffer(binario.length));
	for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
	return bytes;
}
