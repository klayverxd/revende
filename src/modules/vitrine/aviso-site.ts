/**
 * Para onde o sistema manda o aviso "o site mudou".
 *
 * A Vitrine guarda o catálogo por dez minutos; com o aviso, ela busca de
 * novo na próxima visita (usuário, 2026-12-20: queria ver na hora o que
 * salva). O endereço vem de `VITRINE_URL` na Vercel do sistema.
 *
 * Só https, ou http no próprio computador: o aviso leva a senha no
 * cabeçalho, e senha não viaja em texto aberto pela internet.
 */
export const CAMINHO_DO_AVISO = "/api/revalidar";

export function enderecoDoAviso(base: string | undefined): string | null {
	if (!base?.trim()) return null;
	let url: URL;
	try {
		url = new URL(base.trim());
	} catch {
		return null;
	}
	const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
	if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
	return new URL(CAMINHO_DO_AVISO, url.origin).toString();
}
