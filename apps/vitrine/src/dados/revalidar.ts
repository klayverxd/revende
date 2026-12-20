/**
 * O aviso do sistema: "o site mudou, busque de novo".
 *
 * A loja guarda o catálogo por dez minutos, e a primeira visita depois disso
 * ainda recebia a cópia velha. O usuário quis ver na hora o que salva no
 * sistema (2026-12-20). Agora o sistema chama `POST /api/revalidar` depois
 * de cada gravação que mexe no site, e a próxima visita já vem com o novo.
 * Os dez minutos continuam como rede: se o aviso não chegar, nada quebra.
 *
 * O endereço é público, então só atende quem traz a senha
 * `VITRINE_REVALIDAR_SEGREDO` (a mesma nos dois projetos da Vercel). Sem a
 * variável, responde 404, como se não existisse. Mesmo com a senha, o
 * máximo que alguém faz é a loja buscar o catálogo de novo.
 *
 * Sem React nem Next: a rota só liga isto ao `revalidatePath`.
 */
import { createHash, timingSafeEqual } from "node:crypto";

export { TAG_DADOS } from "./supabase-publico";

/** Senha curta se adivinha; abaixo disso a rota fica desligada. */
export const TAMANHO_MINIMO_SEGREDO = 32;

/** O valor de `Authorization: Bearer <senha>`, ou vazio. */
export function lerSenha(cabecalho: string | null): string {
	return cabecalho?.match(/^Bearer\s+(\S+)$/)?.[1] ?? "";
}

/**
 * Compara pelo resumo de cada um: o tempo da comparação não diz quantas
 * letras acertou, nem o tamanho da senha.
 */
export function senhaConfere(recebida: string, esperada: string): boolean {
	const a = createHash("sha256").update(recebida).digest();
	const b = createHash("sha256").update(esperada).digest();
	return timingSafeEqual(a, b);
}

/** 200 atualiza; 401 é senha errada; 404 é a rota desligada. */
export function respostaAoAviso(cabecalho: string | null, segredo: string | undefined): 200 | 401 | 404 {
	if (!segredo || segredo.length < TAMANHO_MINIMO_SEGREDO) return 404;
	const recebida = lerSenha(cabecalho);
	if (!recebida || !senhaConfere(recebida, segredo)) return 401;
	return 200;
}
