/**
 * Avisa a Vitrine que algo do site mudou, para ela se atualizar na hora.
 *
 * Sem isto, o que se salva aqui levava até dez minutos para aparecer na
 * loja, e a primeira visita depois disso ainda via a cópia velha (usuário,
 * 2026-12-20). Toda action que grava produto, preço, foto, seção, categoria,
 * tag ou filamento chama `avisarSite()` junto com o `revalidatePath`.
 *
 * O aviso sai DEPOIS da resposta (`after`): quem salvou não espera pela
 * loja, e se ela estiver fora do ar o salvar não falha — os dez minutos
 * continuam valendo. Precisa de duas variáveis na Vercel do sistema,
 * `VITRINE_URL` e `VITRINE_REVALIDAR_SEGREDO` (a mesma senha que está no
 * projeto da Vitrine). Sem elas, não faz nada. Ver o README.
 */
import { after } from "next/server";

import { enderecoDoAviso } from "@/modules/vitrine/aviso-site";

export function avisarSite(): void {
	const endereco = enderecoDoAviso(process.env.VITRINE_URL);
	const segredo = process.env.VITRINE_REVALIDAR_SEGREDO;
	if (!endereco || !segredo) return;

	after(async () => {
		try {
			const resposta = await fetch(endereco, {
				method: "POST",
				headers: { authorization: `Bearer ${segredo}` },
				cache: "no-store",
				signal: AbortSignal.timeout(5000),
			});
			// 401 é senha diferente nos dois projetos; 404, a Vitrine sem ela.
			if (!resposta.ok) console.warn(`[site] o aviso para a loja respondeu ${resposta.status}`);
		} catch (erro) {
			console.warn("[site] o aviso para a loja não chegou:", erro instanceof Error ? erro.message : erro);
		}
	});
}
