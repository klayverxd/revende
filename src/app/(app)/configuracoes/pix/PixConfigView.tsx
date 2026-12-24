"use client";

import { useState } from "react";
import { Button, Card, Input, useToast } from "@/components/ui";
import { gerarPixCopiaECola } from "@/modules/pix/brcode";
import { salvarConfigPix } from "./actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

export interface PixConfig {
	chave: string;
	nomeBeneficiario: string;
	cidade: string;
}

/**
 * Os três campos que o BR Code exige, e uma prévia.
 *
 * A prévia existe porque um código inválido só se descobre no app do banco,
 * que diz apenas "QR inválido". Ver o texto sair aqui, com um valor de
 * teste, é a forma mais barata de confirmar que a chave foi digitada certa.
 */
export default function PixConfigView({ inicial }: { readonly inicial: PixConfig | null }) {
	const { showToast } = useToast();
	const [chave, setChave] = useState(inicial?.chave ?? "");
	const [nome, setNome] = useState(inicial?.nomeBeneficiario ?? "");
	const [cidade, setCidade] = useState(inicial?.cidade ?? "");
	const [salvando, setSalvando] = useState(false);

	const previa =
		chave.trim() && nome.trim() && cidade.trim()
			? gerarPixCopiaECola({ chave, nome, cidade, valor: 24.9, referencia: "TESTE" })
			: null;

	async function salvar() {
		setSalvando(true);
		try {
			await salvarConfigPix({
				chave: chave.trim(),
				nome_beneficiario: nome.trim(),
				cidade: cidade.trim(),
			});
			showToast("Dados do Pix salvos", "success");
		} catch (err) {
			showToast(mensagemDeErro(err, "Não foi possível salvar"), "error");
		} finally {
			setSalvando(false);
		}
	}

	return (
		<Card>
			<div className="flex flex-col gap-4">
				<Input
					label="Chave Pix"
					hint="CPF, CNPJ, e-mail, telefone ou chave aleatória."
					value={chave}
					onChange={e => setChave(e.target.value)}
				/>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<Input
						label="Nome do beneficiário"
						hint="Até 25 caracteres, sem acento — é o padrão do Banco Central."
						value={nome}
						onChange={e => setNome(e.target.value)}
					/>
					<Input
						label="Cidade"
						hint="Até 15 caracteres."
						value={cidade}
						onChange={e => setCidade(e.target.value)}
					/>
				</div>

				{previa && (
					<div className="rounded-nested bg-canvas p-4">
						<p className="text-sm font-medium text-ink">
							Prévia, com um valor de teste de R$ 24,90
						</p>
						<p className="mt-1 text-sm text-mid-gray">
							Cole no app do banco para confirmar que a chave está certa. Não transfere
							nada até você confirmar lá.
						</p>
						<code className="mt-2 block overflow-x-auto rounded-control bg-paper px-3 py-2 text-xs break-all text-ink">
							{previa}
						</code>
					</div>
				)}

				<Button className="self-start" loading={salvando} onClick={salvar}>
					Salvar
				</Button>
			</div>
		</Card>
	);
}
