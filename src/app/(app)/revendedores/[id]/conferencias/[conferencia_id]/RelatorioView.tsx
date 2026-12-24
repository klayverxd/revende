"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Copy, MessageCircle, Printer, TriangleAlert } from "lucide-react";
import { Badge, Button, Card, Stat, useToast } from "@/components/ui";
import { fmtBRL, fmtData, fmtQtd } from "@/lib/format";
import { marcarAcertoQuitado } from "./actions";
import FotosDaVisita from "./FotosDaVisita";
import type { RelatorioDeConferencia } from "@/lib/queries/conferencia-relatorio";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * O relatório da conferência, que é também o acerto.
 *
 * Ele é lido em dois lugares muito diferentes: na tela, por você, e em PDF ou
 * print pelo lojista. Por isso tudo o que é botão sai na impressão
 * (`print:hidden`) e a tabela volta a ser tabela — a impressão do sistema é
 * sempre no claro, pela skill de design.
 */

const ROTULO_TIPO: Record<string, string> = {
	INICIAL: "Conferência inicial",
	PRESENCIAL: "Conferência na loja",
	REMOTA: "Conferência informada pelo lojista",
};

export default function RelatorioView({
	relatorio,
}: {
	readonly relatorio: RelatorioDeConferencia;
}) {
	const { showToast } = useToast();
	const [quitando, setQuitando] = useState(false);
	const r = relatorio;

	const vendidos = r.itens.filter(i => i.qtdVendida > 0);
	const perdas = r.itens.filter(i => i.qtdPerda > 0);
	const naLoja = r.itens.filter(i => i.qtdContada > 0);

	const mensagem = [
		`*${r.nomeLoja}* — acerto de ${fmtData(r.data)}`,
		"",
		...vendidos.map(
			i => `• ${i.nome}: ${fmtQtd(i.qtdVendida)} × ${fmtBRL(i.precoUnitario ?? 0)} = ${fmtBRL(i.valorTotal)}`,
		),
		"",
		`Total vendido: ${fmtBRL(r.valorBruto)}`,
		r.vocePaga
			? `Sua comissão: ${fmtBRL(r.comissao)}`
			: `Valor a repassar: ${fmtBRL(r.valorLiquido)}`,
		r.saldoAnterior > 0 ? `Saldo anterior: ${fmtBRL(r.saldoAnterior)}` : "",
		`*${r.vocePaga ? "Vamos te pagar" : "A pagar"}: ${fmtBRL(r.total)}*`,
		"",
		`Ficaram na loja: ${fmtQtd(naLoja.reduce((s, i) => s + i.qtdContada, 0))} peças.`,
		r.pixCopiaECola ? "" : "",
		r.pixCopiaECola ? "Pix copia e cola:" : "",
		r.pixCopiaECola ?? "",
	]
		.filter(Boolean)
		.join("\n");

	const linkWhatsApp = `https://wa.me/${(r.telefone ?? "").replaceAll(/\D/g, "")}?text=${encodeURIComponent(mensagem)}`;

	async function copiar(texto: string, oque: string) {
		try {
			await navigator.clipboard.writeText(texto);
			showToast(`${oque} copiado`, "success");
		} catch {
			showToast("Não foi possível copiar", "error");
		}
	}

	async function quitar() {
		if (!r.acertoId) return;
		setQuitando(true);
		try {
			await marcarAcertoQuitado(r.acertoId, r.revendedorId);
			showToast("Acerto quitado", "success");
		} catch (err) {
			showToast(mensagemDeErro(err, "Não foi possível quitar"), "error");
		} finally {
			setQuitando(false);
		}
	}

	return (
		<div className="flex flex-col gap-5">
			{/* ── Ações, que não vão para o papel ──────────────────────────── */}
			<div className="flex flex-wrap gap-2 print:hidden">
				<Button variant="outline" onClick={() => globalThis.print()}>
					<Printer aria-hidden />
					Imprimir ou salvar em PDF
				</Button>
				{r.telefone && (
					<a
						href={linkWhatsApp}
						target="_blank"
						rel="noopener noreferrer"
						className="inline-flex h-10 items-center gap-2 rounded-control border border-hairline px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas sm:h-9"
					>
						<MessageCircle className="size-4" aria-hidden />
						Mandar no WhatsApp
					</a>
				)}
				<Button variant="ghost" onClick={() => copiar(mensagem, "Resumo")}>
					<Copy aria-hidden />
					Copiar resumo
				</Button>
				{r.acertoId && r.acertoStatus === "PENDENTE" && (
					<Button loading={quitando} onClick={quitar}>
						<Check aria-hidden />
						Marcar como quitado
					</Button>
				)}
				{r.acertoStatus === "RECEBIDO" && <Badge variant="success">Acerto quitado</Badge>}
			</div>

			{/* ── O número que importa ─────────────────────────────────────── */}
			<Card
				title={`${ROTULO_TIPO[r.tipo] ?? "Conferência"} · ${fmtData(r.data)}`}
				description={r.nomeLoja}
			>
				<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<Stat rotulo="Vendido" valor={fmtBRL(r.valorBruto)} tamanho="destaque" />
					<Stat
						rotulo={r.vocePaga ? "Comissão da loja" : "A repassar a você"}
						valor={fmtBRL(r.vocePaga ? r.comissao : r.valorLiquido)}
					/>
					<Stat rotulo="Saldo anterior" valor={fmtBRL(r.saldoAnterior)} />
					<Stat
						rotulo={r.vocePaga ? "Você paga" : "A loja paga"}
						valor={fmtBRL(r.total)}
						tamanho="destaque"
					/>
				</div>

				{r.divergenciaPix && (
					<p
						className={`mt-4 flex items-start gap-2 text-sm print:hidden ${
							r.divergenciaPix.ha ? "text-ink" : "text-ink/75"
						}`}
					>
						{r.divergenciaPix.ha && (
							<TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
						)}
						<span>
							Pix recebidos no período: {fmtBRL(r.divergenciaPix.recebido)}, contra{" "}
							{fmtBRL(r.divergenciaPix.esperado)} vendidos.{" "}
							{r.divergenciaPix.ha ? (
								<>
									Diferença de{" "}
									<strong className="font-medium">
										{fmtBRL(Math.abs(r.divergenciaPix.diferenca))}
									</strong>
									. {r.divergenciaPix.explicacao}
								</>
							) : (
								"Bateu."
							)}
						</span>
					</p>
				)}

				{!r.vocePaga && r.total > 0 && !r.pixCopiaECola && (
					<p className="mt-4 text-sm text-ink/75 print:hidden">
						Para mandar um Pix copia e cola com este valor, cadastre a chave em{" "}
						<Link
							href="/configuracoes/pix"
							className="font-medium text-accent underline underline-offset-2"
						>
							Configurações → Pix
						</Link>
						.
					</p>
				)}

				{r.pixCopiaECola && (
					<div className="mt-4 rounded-nested bg-canvas p-4 print:hidden">
						<p className="text-sm font-medium text-ink">Pix copia e cola</p>
						<p className="mt-1 text-sm text-mid-gray">
							Já com o valor de {fmtBRL(r.total)}. O lojista cola no app do banco.
						</p>
						<code className="mt-2 block overflow-x-auto rounded-control bg-paper px-3 py-2 text-xs break-all text-ink">
							{r.pixCopiaECola}
						</code>
						<Button
							variant="outline"
							size="sm"
							className="mt-2"
							onClick={() => copiar(r.pixCopiaECola!, "Código Pix")}
						>
							<Copy aria-hidden />
							Copiar código
						</Button>
					</div>
				)}
			</Card>

			{/* ── O que foi vendido ────────────────────────────────────────── */}
			<Card title="Vendido no período">
				{vendidos.length === 0 ? (
					<p className="text-sm text-ink/75">Nada foi vendido entre uma visita e outra.</p>
				) : (
					<table className="w-full text-sm">
						<caption className="sr-only">Produtos vendidos, com quantidade e valor</caption>
						<thead>
							<tr className="border-b border-hairline text-xs font-medium text-mid-gray">
								<th scope="col" className="py-2 text-left font-medium">Produto</th>
								<th scope="col" className="px-2 py-2 text-right font-medium">Vendidas</th>
								<th scope="col" className="px-2 py-2 text-right font-medium">Preço</th>
								<th scope="col" className="py-2 text-right font-medium">Total</th>
							</tr>
						</thead>
						<tbody>
							{vendidos.map(i => (
								<tr key={i.modeloId} className="border-b border-hairline tabular-nums last:border-0">
									<td className="py-2.5 text-ink">
										{i.nome}
										{i.codigo && <span className="ml-2 text-xs text-mid-gray">{i.codigo}</span>}
									</td>
									<td className="px-2 py-2.5 text-right text-ink">{fmtQtd(i.qtdVendida)}</td>
									<td className="px-2 py-2.5 text-right text-ink/75">
										{fmtBRL(i.precoUnitario ?? 0)}
									</td>
									<td className="py-2.5 text-right font-medium text-ink">{fmtBRL(i.valorTotal)}</td>
								</tr>
							))}
						</tbody>
						<tfoot>
							<tr className="border-t border-hairline tabular-nums">
								<td className="py-2.5 font-medium text-ink" colSpan={3}>Total</td>
								<td className="py-2.5 text-right font-semibold text-ink">{fmtBRL(r.valorBruto)}</td>
							</tr>
						</tfoot>
					</table>
				)}
			</Card>

			{/* ── O que entrou e o que saiu ────────────────────────────────── */}
			{r.movimentosDoPeriodo.length > 0 && (
				<Card
					title="Entregas e retiradas do período"
					description="O que foi levado e o que voltou desde a visita anterior."
				>
					<ul className="flex flex-col">
						{r.movimentosDoPeriodo.map((m, i) => (
							<li
								key={`${m.tipo}-${m.modeloNome}-${m.data}-${i}`}
								className="flex items-baseline justify-between gap-3 border-b border-hairline py-2 text-sm last:border-0"
							>
								<span className="text-ink">
									<span className="font-medium">
										{m.tipo === "RETIRADA" ? "Retirada" : m.tipo === "ENVIO" ? "Entrega" : "Reposição"}
									</span>{" "}
									{m.modeloNome}
								</span>
								<span className="shrink-0 tabular-nums text-ink/75">
									{fmtQtd(m.quantidade)} · {fmtData(m.data)}
								</span>
							</li>
						))}
					</ul>
				</Card>
			)}

			{/* ── O que ficou e o que se perdeu ────────────────────────────── */}
			<Card title="Situação atual na loja">
				{naLoja.length === 0 ? (
					<p className="text-sm text-ink/75">A loja ficou sem peças.</p>
				) : (
					<ul className="flex flex-col">
						{naLoja.map(i => (
							<li
								key={i.modeloId}
								className="flex items-baseline justify-between gap-3 border-b border-hairline py-2 text-sm last:border-0"
							>
								<span className="text-ink">{i.nome}</span>
								<span className="shrink-0 tabular-nums text-ink/75">
									{fmtQtd(i.qtdContada)} peças · {fmtBRL((i.precoUnitario ?? 0) * i.qtdContada)}
								</span>
							</li>
						))}
					</ul>
				)}

				{perdas.length > 0 && (
					<div className="mt-4 border-t border-hairline pt-4">
						<p className="text-sm font-medium text-ink">Perdas registradas</p>
						<p className="mt-0.5 text-sm text-mid-gray">
							Absorvidas por nós: não entram na sua conta.
						</p>
						<ul className="mt-2 flex flex-col gap-1 text-sm text-ink/75">
							{perdas.map(i => (
								<li key={i.modeloId}>
									{i.nome}: {fmtQtd(i.qtdPerda)}
								</li>
							))}
						</ul>
					</div>
				)}

				{r.observacao && (
					<p className="mt-4 border-t border-hairline pt-4 text-sm text-ink/75">
						{r.observacao}
					</p>
				)}
			</Card>

			{/* ── Registro da visita ───────────────────────────────────────── */}
			<FotosDaVisita
				conferenciaId={r.conferenciaId}
				revendedorId={r.revendedorId}
				fotos={r.fotos}
			/>

			{r.fotos.length > 0 && (
				<div className="hidden gap-3 print:grid print:grid-cols-2">
					{r.fotos.map(f =>
						f.url ? (
							<Image
								key={f.fotoId}
								src={f.url}
								alt={f.descricao ?? "Foto da vitrine"}
								width={400}
								height={300}
								unoptimized
								className="rounded-nested"
							/>
						) : null,
					)}
				</div>
			)}
		</div>
	);
}
