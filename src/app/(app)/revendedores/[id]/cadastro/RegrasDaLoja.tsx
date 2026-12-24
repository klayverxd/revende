"use client";

import { useState } from "react";
import { Button, Card, Input, Select, SegmentedControl, useToast } from "@/components/ui";
import { LABEL } from "@/components/ui/field-classes";
import { fmtBRL, parseNum } from "@/lib/format";
import {
	montarAcerto,
	proximaVisitaSugerida,
	REGRAS_SEM_CONTAGEM,
	ROTULO_REGRA,
	type ConfigAcerto,
	type QuemRecebe,
	type RegraSemContagem,
} from "@/modules/consignado";
import { salvarRegrasDaLoja } from "../../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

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
	/** A comissão da loja, só para o exemplo em dinheiro sair com o número dela. */
	readonly comissao: ConfigAcerto;
	readonly frequenciaDias: number | null;
	readonly proximaVisita: string | null;
	readonly regraPrecoSemContagem: RegraSemContagem;
	/** Data da última conferência fechada, para sugerir a próxima visita. */
	readonly ultimaVisita: string | null;
}

const MODOS: { value: QuemRecebe; label: string }[] = [
	{ value: "EMPRESA", label: "A mim" },
	{ value: "LOJA", label: "Ao lojista" },
];

/**
 * Uma venda de R$ 100, só para o card mostrar o sentido em dinheiro.
 *
 * São R$ 100 porque o card de cima, o da comissão, já explica a divisão com
 * esse mesmo valor ("em uma venda de R$ 100,00, o revendedor recebe..."). Dois
 * exemplos com valores diferentes na mesma tela fariam o leitor procurar a
 * relação entre eles, que não existe.
 *
 * Passa pelo `montarAcerto` de verdade em vez de uma conta à parte: assim o
 * exemplo nunca diverge do número que o acerto vai mostrar depois.
 */
const EXEMPLO = [{ modeloId: "exemplo", qtdVendida: 10, precoUnitario: 10 }] as const;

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
	const exemplo = montarAcerto([...EXEMPLO], atuais.comissao, quemRecebe);
	const porPeca = atuais.comissao.modeloAcerto === "VALOR_MINIMO";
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
			showToast(mensagemDeErro(err, "Não foi possível salvar"), "error");
		} finally {
			setSalvando(false);
		}
	}

	return (
		<Card title="Como esta loja funciona" className="flex max-w-lg flex-col gap-5">
			<div>
				<span className={`${LABEL} mb-1.5 block`}>O cliente paga a quem?</span>
				<SegmentedControl
					label="O cliente paga a quem"
					value={quemRecebe}
					onChange={setQuemRecebe}
					options={MODOS}
					className="w-full max-w-xs"
				/>
				<p className="mt-2 text-sm text-mid-gray">
					{quemRecebe === "EMPRESA"
						? "O Pix do mostruário é seu, ou o lojista te repassa o que recebeu. O dinheiro das vendas fica com você."
						: "O Pix do mostruário é do lojista. O dinheiro das vendas fica com ele até a conferência."}
				</p>
				<p className="mt-1.5 text-sm text-mid-gray">
					{porPeca ? (
						<>
							Como aqui você cobra um valor fixo por peça vendida, o acerto é sempre a seu
							favor: este campo não muda o número, só registra de onde vem o dinheiro.
						</>
					) : exemplo.vocePaga ? (
						<>
							Por isso, na conferência{" "}
							<strong className="font-medium text-ink">você paga</strong> a comissão à loja
							— em {fmtBRL(exemplo.valorBruto)} vendidos, {fmtBRL(exemplo.valorDoAcerto)}.
						</>
					) : (
						<>
							Por isso, na conferência{" "}
							<strong className="font-medium text-ink">a loja te paga</strong> o preço menos
							a comissão — em {fmtBRL(exemplo.valorBruto)} vendidos,{" "}
							{fmtBRL(exemplo.valorDoAcerto)}.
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
