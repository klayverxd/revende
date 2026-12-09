/**
 * Quem é do workspace: o dono e os membros que aceitaram o convite.
 *
 * Fonte única para três perguntas que se repetiam em três telas — quem pode
 * ser responsável, de quem é este comentário, quem dá para marcar com @ — e
 * para o servidor saber quem pode receber aviso.
 *
 * Vem de `pessoas_do_workspace()` (migration 038). Até ela, a lista saía de
 * `membro_equipe` mais a própria pessoa, e um membro não enxergava o dono:
 * a RLS mostra a ele só a própria linha, e o dono não tem linha. Sem a 038
 * aplicada, cai nesse caminho antigo — a tela fica como era, sem quebrar.
 */
import { createClient } from "@/lib/supabase/server";
import { nomeDaPessoa } from "@/modules/aviso/mencao";

export interface PessoaDoWorkspace {
	readonly id: string;
	readonly nome: string;
	/** É quem está usando o sistema agora. */
	readonly eu: boolean;
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Você primeiro, depois os outros por nome. */
function ordenar(pessoas: PessoaDoWorkspace[]): PessoaDoWorkspace[] {
	return pessoas.sort((a, b) => Number(b.eu) - Number(a.eu) || a.nome.localeCompare(b.nome));
}

export async function carregarPessoas(cliente?: Supabase): Promise<PessoaDoWorkspace[]> {
	const supabase = cliente ?? (await createClient());

	const { data, error } = await supabase.rpc("pessoas_do_workspace");
	if (!error && Array.isArray(data)) {
		return ordenar(
			(data as Array<{ id: string; email: string | null; eu: boolean }>).map(p => ({
				id: p.id,
				nome: nomeDaPessoa(p.email),
				eu: Boolean(p.eu),
			}))
		);
	}

	// Sem a 038: o caminho de antes, que não vê o dono quando quem pede é membro.
	const [{ data: membros }, { data: auth }] = await Promise.all([
		supabase.from("membro_equipe").select("membro_id, email_convidado"),
		supabase.auth.getUser(),
	]);

	const saida: PessoaDoWorkspace[] = [];
	if (auth?.user) {
		saida.push({ id: auth.user.id, nome: nomeDaPessoa(auth.user.email), eu: true });
	}
	for (const m of membros ?? []) {
		const id = m.membro_id as string | null;
		if (!id || saida.some(p => p.id === id)) continue;
		saida.push({ id, nome: nomeDaPessoa(m.email_convidado as string | null), eu: false });
	}
	return ordenar(saida);
}
