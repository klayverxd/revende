import { Database } from "lucide-react";

/**
 * "Esta tela precisa de uma migration que ainda não rodou."
 *
 * As migrations deste projeto são aplicadas à mão, no SQL Editor do Supabase,
 * e o código costuma chegar antes delas. Sem esta tela, o resultado é o
 * `error.tsx` genérico com um código de erro — que não diz nada a quem pode
 * resolver em dois minutos copiando um arquivo.
 *
 * O `detalhe` é a mensagem do Postgres. Aparece aqui de propósito: é só o
 * nome de uma tabela ou coluna que falta, e é exatamente o que confirma qual
 * migration é.
 */
export default function MigrationPendente({
	arquivo,
	oQueCria,
	detalhe,
}: {
	/** Nome do arquivo, como está em `supabase/migrations/`. */
	readonly arquivo: string;
	/** Uma linha dizendo o que a migration traz. */
	readonly oQueCria: string;
	readonly detalhe?: string;
}) {
	return (
		<section className="mx-auto flex max-w-xl flex-col items-start gap-4 rounded-card border border-hairline bg-paper p-6 shadow-card">
			<Database aria-hidden className="size-6 text-accent" />

			<div>
				<h2 className="text-lg font-semibold text-ink">
					Esta tela precisa de uma migration
				</h2>
				<p className="mt-1 text-sm text-ink/80">
					O código já está aqui, mas o banco ainda não tem as tabelas. Nada está
					quebrado — falta aplicar <strong className="font-medium">{arquivo}</strong>,
					que {oQueCria}.
				</p>
			</div>

			<ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-ink/80">
				<li>
					Abra <code className="rounded-sm bg-canvas px-1.5 py-0.5">{`supabase/migrations/${arquivo}`}</code>{" "}
					no projeto.
				</li>
				<li>Cole o arquivo inteiro no SQL Editor do Supabase e execute.</li>
				<li>Recarregue esta página.</li>
			</ol>

			<p className="text-xs text-mid-gray">
				A migration é aditiva: não remove nem renomeia nada em uso, e o resto do
				sistema continua funcionando igual depois dela.
			</p>

			{detalhe && (
				<p className="w-full truncate rounded-nested bg-canvas px-3 py-2 font-mono text-xs text-mid-gray">
					{detalhe}
				</p>
			)}
		</section>
	);
}
