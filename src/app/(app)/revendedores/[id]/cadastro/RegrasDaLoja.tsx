"use client";

import { useState } from "react";
import { Button, Card, Input, Select, SegmentedControl, useToast } from "@/components/ui";
import { parseNum } from "@/lib/format";
import {
	proximaVisitaSugerida,
	REGRAS_SEM_CONTAGEM,
	ROTULO_QUEM_RECEBE,
	ROTULO_REGRA,
	type QuemRecebe,
	type RegraSemContagem,
} from "@/modules/consignado";
import { salvarRegrasDaLoja } from "../../actions";

/**
 * As regras que o modelo novo trouxe, num card só.
 *
 * Ficam separadas do cadastro antigo de propósito: aquele formulário já tem
 * nome, contato e comissão, e empurrar mais quatro campos lá dentro faria o
 * usuário rolar um formulário de duas telas para trocar uma frequência de
 * visita.
 *
 * O campo que mais importa é **quem recebe do cliente**: ele decide o SENTIDO
 * do acerto. Marcado errado, o sistema diz que você tem a receber quando na
 * verdade tem a pagar — o mesmo par de números com o sinal trocado.
 */

export interface RegrasAtuais {
	readonly revendedorId: string;
	readonly quemRecebe: QuemRecebe;
	readonly frequenciaDias: number | null;
	readonly proximaVisita: string | null;
	readonly regraPrecoSemContagem: RegraSemContagem;
	/** Data da última conferência fechada, para sugerir a próxima visita. */
	readonly ultimaVisita: string | null;
}

const MODOS: { value: QuemRecebe; label: string }[] = [
	{ value: "EMPRESA", label: "Você recebe" },
	{ value: "LOJA", label: "O lojista recebe" },
];

export default function RegrasDaLoja({ atuais }: { readonly atuais: RegrasAtuais }) {
	const { showToast } = useToast();
	const [quemRecebe, setQuemRecebe] = useState<QuemRecebe>(atuais.quemRecebe);
	const [frequencia, setFrequencia] = useState(
		atuais.frequenciaDias ? String(atuais.frequenciaDias) : "",
	);
	const [proximaVisita, setProximaVisita] = useState(atuais.proximaVisita ?? "");
	const [regra, setRegra] = useState<RegraSemContagem>(atuais.regraPrecoSemContagem);
	const [salvando, setSalvando] = useState(false);

	const dias = Math.round(parseNum(frequencia));
	const sugestao =
		dias > 0 ? proximaVisitaSugerida(atuais.ultimaVisita, dias) : null;

	async function salvar() {
		setSalvando(true);
		try {
			await salvarRegrasDaLoja(atuais.revendedorId, {
				quem_recebe: quemRecebe,
				frequencia_visita_dias: dias > 0 ? dias : null,
				proxima_visita: proximaVisita || null,
				regra_preco_sem_contagem: regra,
			});
			showToast("Regras da loja salvas", "success");
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Não foi possível salvar", "error");
		} finally {
			setSalvando(false);
		}
	}

	return (
		<Card title="Como esta loja funciona" className="flex max-w-lg flex-col gap-5">
			<div>
				<SegmentedControl
					label="Quem recebe do cliente final"
					value={quemRecebe}
					onChange={setQuemRecebe}
					options={MODOS}
				/>
				<p className="mt-2 text-sm text-mid-gray">
					{ROTULO_QUEM_RECEBE[quemRecebe]}.{" "}
					{quemRecebe === "EMPRESA" ? (
						<>
							No acerto você vê o que <strong className="font-medium text-ink">deve</strong>{" "}
							à loja: a comissão dela.
						</>
					) : (
						<>
							No acerto você vê o que a loja{" "}
							<strong className="font-medium text-ink">deve a você</strong>: o preço menos
							a comissão.
						</>
					)}
				</p>
			</div>

			<div className="grid grid-cols-1 gap-4 border-t border-hairline pt-5 sm:grid-cols-2">
				<Input
					label="Visitar a cada"
					type="number"
					suffix="dias"
					hint="A lista de lojas destaca as atrasadas por este número."
					value={frequencia}
					onChange={e => setFrequencia(e.target.value)}
				/>
				<Input
					label="Próxima visita"
					type="date"
					hint={
						sugestao && sugestao !== proximaVisita
							? `Pela frequência, seria ${sugestao}.`
							: "Atualizada sozinha a cada conferência."
					}
					value={proximaVisita}
					onChange={e => setProximaVisita(e.target.value)}
				/>
			</div>

			<div className="border-t border-hairline pt-5">
				<Select
					label="Mudança de preço sem visita"
					value={regra}
					onChange={e => setRegra(e.target.value as RegraSemContagem)}
					options={REGRAS_SEM_CONTAGEM.map(r => ({ value: r, label: ROTULO_REGRA[r] }))}
					hint="O que vale para o que foi vendido entre a última conferência e o reajuste."
				/>
			</div>

			<Button className="self-start" loading={salvando} onClick={salvar}>
				Salvar regras
			</Button>
		</Card>
	);
}
