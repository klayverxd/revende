"use client";

import { useMemo, useState, useTransition } from "react";
import {
	Badge,
	Button,
	Card,
	EmptyState,
	Input,
	Modal,
	SegmentedControl,
	useToast,
} from "@/components/ui";
import { fmtBRL, fmtData, fmtDataHora } from "@/lib/format";
import {
	desfazerConferencia,
	desfazerRecebimento,
	limparDados,
	convidarMembro,
	removerMembro,
	type GrupoLimpeza,
	type MembroEquipe,
} from "./actions";

export interface ConferenciaRecente {
	envio_id: string;
	revendedor_id: string;
	status: "CONFERIDO" | "ENCERRADO";
	data_envio: string;
	updated_at: string;
	revendedor_nome: string;
}

interface ConferenciaRevendedor {
	revendedor_id: string;
	revendedor_nome: string;
	envios: ConferenciaRecente[];
}

export interface AcertoRecebidoRecente {
	acerto_id: string;
	data_recebimento: string | null;
	valor_repassado: number | null;
	updated_at: string;
	revendedor_nome: string;
}

interface Props {
	readonly conferencias: ConferenciaRecente[];
	readonly acertos: AcertoRecebidoRecente[];
	readonly equipe: MembroEquipe[];
}

type Tab = "DESFAZER" | "LIMPAR" | "EQUIPE";

const ABAS = [
	{ value: "DESFAZER", label: "Desfazer ações" },
	{ value: "LIMPAR", label: "Limpar dados" },
	{ value: "EQUIPE", label: "Equipe" },
] as const;

/** Aviso de ação sem volta: laranja só como ponto, nunca como fundo. */
function Aviso({ children }: { readonly children: React.ReactNode }) {
	return (
		<p className="mt-3 flex items-start gap-1.5 text-xs text-mid-gray">
			<span aria-hidden className="mt-1 size-1.5 shrink-0 rounded-full bg-warning" />
			<span>{children}</span>
		</p>
	);
}

// ─── Dados dos grupos de limpeza ────────────────────────────────────────────
const GRUPOS: Array<{
	id: GrupoLimpeza;
	label: string;
	descricao: string;
}> = [
	{
		id: "envios",
		label: "Envios e conferências",
		descricao: "Remove todos os envios, itens e acertos financeiros.",
	},
	{
		id: "modelos",
		label: "Modelos e preços",
		descricao:
			"Remove todos os modelos, faixas de preço e preços por revendedor.",
	},
	{
		id: "revendedores",
		label: "Revendedores",
		descricao: "Remove todos os revendedores e seus preços personalizados.",
	},
	{
		id: "vendas",
		label: "Vendas diretas",
		descricao: "Remove todas as vendas diretas e seus itens.",
	},
	{
		id: "producoes",
		label: "Produções",
		descricao: "Remove todos os registros de entrada de estoque.",
	},
	{
		id: "calculadora",
		label: "Calculadora",
		descricao:
			"Remove todos os cálculos salvos, equipamentos e matérias-primas configurados.",
	},
];

// ─── Componente principal ───────────────────────────────────────────────────
export default function ConfiguracoesView({ conferencias, acertos, equipe }: Props) {
	const { showToast } = useToast();
	const [tab, setTab] = useState<Tab>("DESFAZER");

	// Agrupa conferências por revendedor
	const conferenciasPorRevendedor: ConferenciaRevendedor[] = useMemo(() => {
		const map = new Map<string, ConferenciaRevendedor>();
		for (const c of conferencias) {
			if (!map.has(c.revendedor_id)) {
				map.set(c.revendedor_id, {
					revendedor_id: c.revendedor_id,
					revendedor_nome: c.revendedor_nome,
					envios: [],
				});
			}
			map.get(c.revendedor_id)!.envios.push(c);
		}
		return [...map.values()];
	}, [conferencias]);

	// Undo states
	const [desfazendoConferencia, setDesfazendoConferencia] = useState<
		string | null
	>(null);
	const [confirmConferencia, setConfirmConferencia] =
		useState<ConferenciaRevendedor | null>(null);

	const [desfazendoAcerto, setDesfazendoAcerto] = useState<string | null>(null);
	const [confirmAcerto, setConfirmAcerto] =
		useState<AcertoRecebidoRecente | null>(null);

	// Limpar states
	const [confirmLimpar, setConfirmLimpar] = useState<GrupoLimpeza | null>(null);
	const [confirmLimparTudo, setConfirmLimparTudo] = useState(false);
	const [isPending, startTransition] = useTransition();

	// Equipe states
	const [membros, setMembros] = useState<MembroEquipe[]>(equipe);
	const [emailConvite, setEmailConvite] = useState("");
	const [convidando, setConvidando] = useState(false);
	const [removendoId, setRemovendoId] = useState<string | null>(null);

	// ── Handlers ────────────────────────────────────────────────────────────

	async function handleDesfazerConferencia(grupo: ConferenciaRevendedor) {
		setDesfazendoConferencia(grupo.revendedor_id);
		try {
			await desfazerConferencia(grupo.revendedor_id);
			const n = grupo.envios.length;
			showToast(
				`${n} envio${n !== 1 ? "s" : ""} de ${grupo.revendedor_nome} voltaram para ABERTO`,
				"success"
			);
			setConfirmConferencia(null);
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao desfazer conferência",
				"error"
			);
		} finally {
			setDesfazendoConferencia(null);
		}
	}

	async function handleDesfazerAcerto(acertoId: string) {
		setDesfazendoAcerto(acertoId);
		try {
			await desfazerRecebimento(acertoId);
			showToast(
				"Recebimento desfeito — acerto voltou para PENDENTE",
				"success"
			);
			setConfirmAcerto(null);
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao desfazer recebimento",
				"error"
			);
		} finally {
			setDesfazendoAcerto(null);
		}
	}

	function handleLimpar(grupo: GrupoLimpeza) {
		startTransition(async () => {
			try {
				await limparDados(grupo);
				const label =
					grupo === "tudo"
						? "Todos os dados foram removidos"
						: `Dados de "${GRUPOS.find(g => g.id === grupo)?.label ?? grupo}" removidos`;
				showToast(label, "success");
			} catch (err) {
				showToast(
					err instanceof Error ? err.message : "Erro ao limpar dados",
					"error"
				);
			} finally {
				setConfirmLimpar(null);
				setConfirmLimparTudo(false);
			}
		});
	}

	async function handleConvidar() {
		if (!emailConvite.trim()) return;
		setConvidando(true);
		try {
			const novo = await convidarMembro(emailConvite);
			setMembros(prev => [...prev, novo]);
			setEmailConvite("");
			showToast("Convite registrado", "success");
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao convidar",
				"error"
			);
		} finally {
			setConvidando(false);
		}
	}

	async function handleRemover(id: string) {
		setRemovendoId(id);
		try {
			await removerMembro(id);
			setMembros(prev => prev.filter(m => m.id !== id));
			showToast("Membro removido", "success");
		} catch (err) {
			showToast(
				err instanceof Error ? err.message : "Erro ao remover",
				"error"
			);
		} finally {
			setRemovendoId(null);
		}
	}

	// ── Renderização ─────────────────────────────────────────────────────────
	return (
		<div className="flex flex-col gap-6">
			<SegmentedControl
				label="Seção das configurações"
				options={ABAS}
				value={tab}
				onChange={setTab}
			/>

			{/* ── Aba: Desfazer ações ─────────────────────────────────────────── */}
			{tab === "DESFAZER" && (
				<div className="flex flex-col gap-4">
					{/* Conferências recentes */}
					<Card
						title="Últimas conferências"
						description="Desfazer devolve os envios da loja para ABERTO e apaga os acertos gerados."
					>
						{conferenciasPorRevendedor.length === 0 ? (
							<EmptyState
								titulo="Nenhuma conferência recente"
								descricao="Assim que você fechar a conferência de um envio, ela aparece aqui por alguns dias."
							/>
						) : (
							<div className="flex flex-col gap-2">
								{conferenciasPorRevendedor.map(grupo => (
									<div
										key={grupo.revendedor_id}
										className="flex items-center justify-between gap-3 rounded-nested bg-canvas px-4 py-3"
									>
										<div className="flex min-w-0 flex-col gap-0.5">
											<p className="truncate text-sm font-medium text-ink">
												{grupo.revendedor_nome}
											</p>
											<p className="text-xs text-ink/70">
												{grupo.envios.length} envio{grupo.envios.length !== 1 ? "s" : ""}{" "}
												· mais recente: {fmtDataHora(grupo.envios[0].updated_at)}
											</p>
										</div>
										<Button
											variant="danger"
											size="sm"
											loading={desfazendoConferencia === grupo.revendedor_id}
											onClick={() => setConfirmConferencia(grupo)}
										>
											Desfazer
										</Button>
									</div>
								))}
							</div>
						)}
					</Card>

					{/* Acertos recebidos recentes */}
					<Card
						title="Últimos recebimentos registrados"
						description="Desfazer devolve o acerto para PENDENTE."
					>
						{acertos.length === 0 ? (
							<EmptyState
								titulo="Nenhum recebimento recente"
								descricao="Registre um recebimento no Financeiro e ele aparece aqui para eventual correção."
							/>
						) : (
							<div className="flex flex-col gap-2">
								{acertos.map(a => (
									<div
										key={a.acerto_id}
										className="flex items-center justify-between gap-3 rounded-nested bg-canvas px-4 py-3"
									>
										<div className="flex min-w-0 flex-col gap-0.5">
											<p className="truncate text-sm font-medium text-ink">
												{a.revendedor_nome}
											</p>
											<p className="text-xs text-ink/70">
												Recebido em {fmtData(a.data_recebimento)} ·{" "}
												{fmtBRL(a.valor_repassado)}
											</p>
										</div>
										<div className="flex shrink-0 items-center gap-2">
											<Badge variant="success">Recebido</Badge>
											<Button
												variant="danger"
												size="sm"
												loading={desfazendoAcerto === a.acerto_id}
												onClick={() => setConfirmAcerto(a)}
											>
												Desfazer
											</Button>
										</div>
									</div>
								))}
							</div>
						)}
					</Card>
				</div>
			)}

			{/* ── Aba: Limpar Dados ────────────────────────────────────────────── */}
			{tab === "LIMPAR" && (
				<div className="flex flex-col gap-4">
					<p className="text-sm text-ink/70">
						Remove registros por categoria. Os dados são arquivados (soft
						delete) — não aparecem mais na interface, mas o histórico fica
						preservado no banco.
					</p>

					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
						{GRUPOS.map(g => (
							<Card key={g.id} className="flex flex-col gap-3">
								<div>
									<p className="text-sm font-semibold text-ink">{g.label}</p>
									<p className="mt-0.5 text-sm text-mid-gray">{g.descricao}</p>
								</div>
								<Button
									variant="danger"
									size="sm"
									className="mt-auto self-end"
									onClick={() => setConfirmLimpar(g.id)}
								>
									Limpar
								</Button>
							</Card>
						))}
					</div>

					{/* Limpar tudo */}
					<Card className="flex flex-col gap-3">
						<div>
							<p className="flex items-center gap-1.5 text-sm font-semibold text-danger">
								<span aria-hidden className="size-1.5 shrink-0 rounded-full bg-danger" />
								Limpar tudo
							</p>
							<p className="mt-0.5 text-sm text-mid-gray">
								Remove todos os dados do sistema — modelos, revendedores,
								envios, conferências, acertos, vendas, produções e calculadora.
								Esta ação não pode ser desfeita.
							</p>
						</div>
						<Button
							variant="danger"
							size="sm"
							className="self-end"
							onClick={() => setConfirmLimparTudo(true)}
						>
							Limpar tudo
						</Button>
					</Card>
				</div>
			)}

			{/* ── Aba: Equipe ─────────────────────────────────────────────────── */}
			{tab === "EQUIPE" && (
				<div className="flex flex-col gap-4">
					<Card
						title="Convidar pessoa"
						description="Informe o e-mail de quem vai usar o painel. Ela precisa criar uma conta em /register com esse mesmo e-mail."
					>
						<div className="flex items-end gap-2">
							<Input
								label="E-mail"
								type="email"
								value={emailConvite}
								onChange={e => setEmailConvite(e.target.value)}
								placeholder="email@exemplo.com"
								className="flex-1"
								onKeyDown={e => e.key === "Enter" && handleConvidar()}
							/>
							<Button loading={convidando} onClick={handleConvidar}>
								Convidar
							</Button>
						</div>
					</Card>

					<Card title="Membros do time">
						{membros.length === 0 ? (
							<EmptyState
								titulo="Nenhum membro convidado ainda"
								descricao="Convide alguém acima para que a pessoa veja os mesmos dados que você."
							/>
						) : (
							<div className="flex flex-col gap-2">
								{membros.map(m => (
									<div
										key={m.id}
										className="flex items-center justify-between gap-3 rounded-nested bg-canvas px-4 py-3"
									>
										<div className="flex min-w-0 flex-col gap-0.5">
											<p className="truncate text-sm font-medium text-ink">
												{m.email_convidado}
											</p>
											<p className="text-xs text-ink/70">
												{m.membro_id ? "Conta ativa" : "Aguardando cadastro"}
											</p>
										</div>
										<div className="flex shrink-0 items-center gap-2">
											<Badge variant={m.membro_id ? "success" : "warning"}>
												{m.membro_id ? "Ativo" : "Pendente"}
											</Badge>
											<Button
												variant="danger"
												size="sm"
												loading={removendoId === m.id}
												onClick={() => handleRemover(m.id)}
											>
												Remover
											</Button>
										</div>
									</div>
								))}
							</div>
						)}
					</Card>
				</div>
			)}

			{/* ── Modal: Confirmar desfazer conferência ───────────────────────── */}
			<Modal
				open={!!confirmConferencia}
				onClose={() => setConfirmConferencia(null)}
				title="Desfazer conferência"
				footer={
					<>
						<Button variant="outline" onClick={() => setConfirmConferencia(null)}>
							Cancelar
						</Button>
						<Button
							variant="danger"
							loading={desfazendoConferencia === confirmConferencia?.revendedor_id}
							onClick={() =>
								confirmConferencia &&
								handleDesfazerConferencia(confirmConferencia)
							}
						>
							Confirmar desfazer
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink">
					Todos os <strong>{confirmConferencia?.envios.length} envio{(confirmConferencia?.envios.length ?? 0) === 1 ? "" : "s"}</strong> de{" "}
					<strong>{confirmConferencia?.revendedor_nome}</strong> voltarão para{" "}
					<strong>ABERTO</strong>. As quantidades contadas serão zeradas e os
					acertos financeiros removidos.
				</p>
				<Aviso>Esta ação não pode ser desfeita automaticamente.</Aviso>
			</Modal>

			{/* ── Modal: Confirmar desfazer recebimento ───────────────────────── */}
			<Modal
				open={!!confirmAcerto}
				onClose={() => setConfirmAcerto(null)}
				title="Desfazer recebimento"
				footer={
					<>
						<Button variant="outline" onClick={() => setConfirmAcerto(null)}>
							Cancelar
						</Button>
						<Button
							variant="danger"
							loading={desfazendoAcerto === confirmAcerto?.acerto_id}
							onClick={() =>
								confirmAcerto && handleDesfazerAcerto(confirmAcerto.acerto_id)
							}
						>
							Confirmar desfazer
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink">
					O recebimento de{" "}
					<strong>{fmtBRL(confirmAcerto?.valor_repassado ?? null)}</strong>{" "}
					de <strong>{confirmAcerto?.revendedor_nome}</strong> voltará para o
					status <strong>PENDENTE</strong>.
				</p>
				<Aviso>O envio associado voltará para CONFERIDO caso esteja ENCERRADO.</Aviso>
			</Modal>

			{/* ── Modal: Confirmar limpar grupo ───────────────────────────────── */}
			<Modal
				open={!!confirmLimpar}
				onClose={() => setConfirmLimpar(null)}
				title="Confirmar limpeza"
				footer={
					<>
						<Button variant="outline" onClick={() => setConfirmLimpar(null)}>
							Cancelar
						</Button>
						<Button
							variant="danger"
							loading={isPending}
							onClick={() => confirmLimpar && handleLimpar(confirmLimpar)}
						>
							Limpar dados
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink">
					Você está prestes a remover todos os dados de{" "}
					<strong>{GRUPOS.find(g => g.id === confirmLimpar)?.label}</strong>. Os
					registros serão arquivados e não aparecerão mais na interface.
				</p>
				<p className="mt-3 text-xs text-danger">
					Atenção: dados dependentes (acertos, itens, etc.) também serão
					removidos.
				</p>
			</Modal>

			{/* ── Modal: Confirmar limpar tudo ────────────────────────────────── */}
			<Modal
				open={confirmLimparTudo}
				onClose={() => setConfirmLimparTudo(false)}
				title="Limpar todos os dados"
				footer={
					<>
						<Button variant="outline" onClick={() => setConfirmLimparTudo(false)}>
							Cancelar
						</Button>
						<Button variant="danger" loading={isPending} onClick={() => handleLimpar("tudo")}>
							Limpar tudo
						</Button>
					</>
				}
			>
				<p className="text-sm text-ink">
					Esta ação removerá <strong>todos os dados</strong> do sistema:
					modelos, revendedores, envios, conferências, acertos, vendas diretas,
					produções e configurações da calculadora.
				</p>
				<p className="mt-3 text-xs font-medium text-danger">
					Atenção: esta ação não pode ser desfeita. Tem certeza?
				</p>
			</Modal>
		</div>
	);
}
