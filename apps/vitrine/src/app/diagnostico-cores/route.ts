import { deLinhas } from "@/dados/cores";
import { cabecalhos, consultaDasCores, variaveisDasCores } from "@/dados/cores-servidor";

/**
 * TEMPORÁRIO (2026-12-07). Diz por que o leque de cores não aparece no ar,
 * sem mostrar segredo nenhum: nem a chave, nem o endereço do projeto. Sai
 * assim que o leque aparecer.
 */
export const dynamic = "force-dynamic";

export async function GET() {
	const { url, chave, loja } = variaveisDasCores();

	const formato = !chave
		? "faltando"
		: chave.startsWith("eyJ")
			? "anon antiga (JWT)"
			: chave.startsWith("sb_publishable_")
				? "publishable nova"
				: chave.startsWith("sb_secret_")
					? "SECRETA — não pode ser esta"
					: "formato desconhecido";

	// Da chave antiga dá para ler o papel e o projeto, sem expor nada.
	let papel: string | null = null;
	let mesmoProjeto: boolean | null = null;
	let host = "";
	try {
		host = url ? new URL(url).hostname : "";
	} catch {
		host = "";
	}
	if (chave.startsWith("eyJ")) {
		try {
			const corpo = JSON.parse(Buffer.from(chave.split(".")[1] ?? "", "base64url").toString());
			papel = typeof corpo.role === "string" ? corpo.role : null;
			if (typeof corpo.ref === "string" && host) mesmoProjeto = host.startsWith(`${corpo.ref}.`);
		} catch {
			papel = "não deu para ler";
		}
	}

	const relatorio: Record<string, unknown> = {
		endereco: !url ? "faltando" : host.endsWith(".supabase.co") ? "ok (supabase.co)" : "não é um endereço supabase.co",
		chave: formato,
		papel,
		mesmoProjeto,
		loja: loja ?? "sem VITRINE_LOJA_SLUG",
	};

	if (!url || !chave) return Response.json(relatorio);

	try {
		const resposta = await fetch(consultaDasCores(url, loja), {
			headers: cabecalhos(chave),
			cache: "no-store",
			signal: AbortSignal.timeout(5000),
		});
		relatorio.status = resposta.status;
		const texto = await resposta.text();
		if (resposta.ok) {
			const linhas: unknown = JSON.parse(texto);
			relatorio.linhas = Array.isArray(linhas) ? linhas.length : "não é lista";
			relatorio.coresValidas = deLinhas(linhas).length;
		} else {
			// A mensagem do PostgREST ("Invalid API key", "relation does not
			// exist") não carrega segredo.
			relatorio.erro = texto.slice(0, 300);
		}
	} catch (erro) {
		relatorio.falha = erro instanceof Error ? `${erro.name}: ${erro.message}` : String(erro);
	}

	return Response.json(relatorio);
}
