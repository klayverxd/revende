import { Database } from "lucide-react";

/**
 * "Esta tela precisa de uma migration que ainda não rodou."
 *
 * As migrations deste projeto são aplicadas à mão, no SQL Editor do Supabase,
 * e o código costuma chegar antes delas. Sem esta tela, o resultado é o
 * `error.tsx` genérico com um código de erro — que não diz nada a quem pode
 * resolver em dois minutos copiando um arquivo.
 *
 * O SEGUNDO BLOCO EXISTE PORQUE O DIAGNÓSTICO É AMBÍGUO. O erro que chega
 * (`PGRST205`) quer dizer "o PostgREST não tem esta tabela no cache de
 * schema", e isso acontece em dois casos que a aplicação não distingue: a
 * migration não rodou, ou rodou e o cache ficou velho. Quem já aplicou e
 * continua vendo esta tela precisa de uma saída, não de uma repetição.
 *
 * O `detalhe` é a mensagem do Postgres — o nome da tabela ou coluna que
 * falta. Aparece aqui de propósito: é o que confirma qual é o caso.
 */
export default function MigrationPendente({
	arquivo,
	oQueCria,
	detalhe,
	conferencia,
	alinhamento,
}: {
	/** Nome do arquivo, como está em `supabase/migrations/`. */
	readonly arquivo: string;
	/** Uma linha dizendo o que a migration traz. */
	readonly oQueCria: string;
	readonly detalhe?: string;
	/** Consulta que diz o que existe de fato, em `supabase/consultas/`. */
	readonly conferencia?: string;
	/** Arquivo que põe em dia uma versão anterior desta mesma migration. */
	readonly alinhamento?: string;
}) {
	return (
		<section className="mx-auto flex max-w-xl flex-col gap-5 rounded-card border border-hairline bg-paper p-6 shadow-card">
			<div className="flex flex-col gap-4">
				<Database aria-hidden className="size-6 text-accent" />

				<div>
					<h2 className="text-lg font-semibold text-ink">
						Esta tela precisa de uma migration
					</h2>
					<p className="mt-1 text-sm text-ink/80">
						O código já está aqui, mas o banco ainda não tem as tabelas. Nada está
						quebrado — falta aplicar{" "}
						<strong className="font-medium">{arquivo}</strong>, que {oQueCria}.
					</p>
				</div>

				<ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-ink/80">
					<li>
						Abra{" "}
						<code className="rounded-sm bg-canvas px-1.5 py-0.5">{`supabase/migrations/${arquivo}`}</code>{" "}
						no projeto.
					</li>
					<li>Cole o arquivo inteiro no SQL Editor do Supabase e execute.</li>
					<li>Recarregue esta página.</li>
				</ol>

				<p className="text-xs text-mid-gray">
					A migration é aditiva: não remove nem renomeia nada em uso, e o resto do
					sistema continua funcionando igual depois dela.
				</p>
			</div>

			<div className="rounded-nested border border-hairline bg-canvas p-4">
				<h3 className="text-sm font-medium text-ink">Já apliquei e continua aqui</h3>
				<p className="mt-1 text-sm text-ink/80">
					Então é quase certo que seja o <strong className="font-medium">cache de
					schema</strong>: o Supabase fala com o banco por uma camada que guarda a
					lista de tabelas em memória, e ela às vezes demora a perceber a mudança. A
					tabela existe, e a aplicação ainda não a enxerga.
				</p>
				<ol className="mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-sm text-ink/80">
					<li>
						No SQL Editor, rode{" "}
						<code className="rounded-sm bg-paper px-1.5 py-0.5">
							NOTIFY pgrst, &apos;reload schema&apos;;
						</code>
					</li>
					<li>Recarregue esta página com Ctrl+Shift+R.</li>
					{alinhamento && (
						<li>
							Se você aplicou esta migration há alguns dias, pode faltar uma coluna
							que entrou depois — o erro é o mesmo. Rode{" "}
							<code className="rounded-sm bg-paper px-1.5 py-0.5">{alinhamento}</code>,
							que é seguro em qualquer caso.
						</li>
					)}
					{conferencia && (
						<li>
							Para ver o que existe de fato no banco, item a item, rode{" "}
							<code className="rounded-sm bg-paper px-1.5 py-0.5">{conferencia}</code>.
						</li>
					)}
				</ol>
			</div>

			{detalhe && (
				<div>
					<p className="text-xs text-mid-gray">O que o banco respondeu:</p>
					<p className="mt-1 rounded-nested bg-canvas px-3 py-2 font-mono text-xs break-words text-mid-gray">
						{detalhe}
					</p>
				</div>
			)}
		</section>
	);
}
