"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus } from "lucide-react";
import { Button, Card, Combobox, Input, Modal, useToast } from "@/components/ui";
import type { DadosFilamentos } from "@/lib/queries/filamentos";
import {
	resumoPorCor,
	ROTULO_SITUACAO,
	situacaoRolo,
	type SituacaoRolo,
} from "@/modules/filamento/estoque";
import {
	EXPLICACAO_NATUREZA,
	fundoDoTom,
	NATUREZAS,
	problemaDasCores,
	ROTULO_NATUREZA,
	rotuloDaNatureza,
	type Natureza,
} from "@/modules/filamento/natureza";
import {
	salvarGrupo,
	salvarLimites,
	salvarTom,
	type EntradaGrupo,
	type EntradaTom,
} from "../actions";
import { mensagemDeErro } from "@/lib/mensagem-erro";

/**
 * Os limites e o cadastro de cores.
 *
 * Os limites pintam a prateleira inteira — mudar 200 para 300 repinta os 109
 * rolos de uma vez. Por isso a tela mostra, antes de salvar, quantos rolos
 * mudariam de faixa: é a única forma de o número significar alguma coisa.
 */

const CORES_FAIXA: Record<SituacaoRolo, string> = {
	ACABANDO: "bg-danger",
	MEDIO: "bg-warning",
	OK: "bg-success",
};

export default function ConfigView({ dados }: { dados: DadosFilamentos }) {
	const { showToast } = useToast();
	const [ocupado, iniciar] = useTransition();

	const [acabando, setAcabando] = useState(dados.limites.acabando);
	const [medio, setMedio] = useState(dados.limites.medio);
	const [limiteCompra, setLimiteCompra] = useState(dados.limites.compra);
	const [grupo, setGrupo] = useState<EntradaGrupo | null>(null);
	const [tom, setTom] = useState<EntradaTom | null>(null);

	const ativos = dados.rolos.filter(r => r.status === "ATIVO");
	const novos = { acabando, medio, compra: limiteCompra };

	/*
	 * Tom sem cor própria usa a do grupo, e é dela que o seletor parte: mudar
	 * o tom é quase sempre puxar a cor do grupo um pouco para o lado (o
	 * "Azul royal" a partir do Azul), e partir de um cinza fixo obrigava a
	 * achar o azul de novo. O campo continua vazio até alguém mexer — vazio é
	 * o que faz o tom acompanhar o grupo quando a cor do grupo muda.
	 */
	const grupoDoTom = tom ? dados.grupos.find(g => g.grupo_id === tom.grupo_id) : undefined;
	const corDoGrupo = hexValido(grupoDoTom?.cor_hex) ? (grupoDoTom?.cor_hex as string) : "#9AA0A6";
	const temCorPropria = hexValido(tom?.cor_hex);
	const corDoTom = temCorPropria ? (tom?.cor_hex as string) : corDoGrupo;

	/** Bicolor ou degradê sem a segunda cor: o salvar espera ela ser anotada. */
	const problemaDoTom =
		tom?.natureza != null
			? problemaDasCores(tom.natureza, tom.cor_hex, tom.cor_hex2, tom.cor_hex3)
			: null;
	const coerente = acabando < medio && acabando > 0;

	/** Quantos rolos mudariam de faixa com os limites que estão na tela. */
	const mudariam = coerente
		? ativos.filter(
				r => situacaoRolo(r.gramas, dados.limites) !== situacaoRolo(r.gramas, novos),
			).length
		: 0;

	const contagem = (s: SituacaoRolo, limites = novos) =>
		coerente ? ativos.filter(r => situacaoRolo(r.gramas, limites) === s).length : 0;

	/** Quantas CORES pediriam compra com o limite que está na tela. */
	const precisariam = resumoPorCor(
		ativos,
		dados.compras.map(c => ({
			tipo: c.tipo,
			tipoOrdem: c.tipoOrdem,
			grupo: c.grupo,
			grupoOrdem: c.grupoOrdem,
			fundo: c.fundo,
			status: c.status,
			rolos: c.rolos,
			gramasPorRolo: c.gramas_por_rolo,
			previsao: c.previsao,
		})),
		novos,
	).filter(l => l.situacao === "COMPRAR").length;

	function rodar(acao: () => Promise<void>, ok: string) {
		iniciar(async () => {
			try {
				await acao();
				showToast(ok, "success");
			} catch (e) {
				showToast(mensagemDeErro(e, "Deu erro"), "error");
			}
		});
	}

	const alterado =
		acabando !== dados.limites.acabando ||
		medio !== dados.limites.medio ||
		limiteCompra !== dados.limites.compra;

	return (
		<div className="grid gap-6 lg:grid-cols-2">
			<Card
				title="Limites de alerta"
				description="Em gramas. Valem para todos os rolos, de todos os tipos."
			>
				<div className="grid gap-4 sm:grid-cols-2">
					<Input
						label="Acabando até"
						type="number"
						suffix="g"
						value={acabando}
						onChange={e => setAcabando(Number(e.target.value))}
						error={
							acabando >= medio ? "Precisa ser menor que o limite de “médio”." : undefined
						}
					/>
					<Input
						label="Médio até"
						type="number"
						suffix="g"
						value={medio}
						onChange={e => setMedio(Number(e.target.value))}
						hint="Acima disso, OK."
					/>
				</div>

				<div className="mt-5">
					<p className="mb-2 text-sm font-medium text-ink">
						Como ficaria a prateleira
					</p>
					<div className="flex overflow-hidden rounded-full">
						{(["ACABANDO", "MEDIO", "OK"] as const).map(s => {
							const n = contagem(s);
							if (n === 0) return null;
							return (
								<div
									key={s}
									className={`${CORES_FAIXA[s]} h-2`}
									style={{ width: `${(n / Math.max(1, ativos.length)) * 100}%` }}
								/>
							);
						})}
					</div>
					<dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
						{(["ACABANDO", "MEDIO", "OK"] as const).map(s => (
							<div key={s} className="flex items-center gap-2">
								<span aria-hidden className={`size-2 rounded-full ${CORES_FAIXA[s]}`} />
								<dt className="text-mid-gray">{ROTULO_SITUACAO[s]}</dt>
								<dd className="font-medium text-ink tabular-nums">{contagem(s)}</dd>
							</div>
						))}
					</dl>

					{alterado && coerente && (
						<p className="mt-3 text-sm text-ink">
							{mudariam === 0
								? "Nenhum rolo mudaria de faixa."
								: `${mudariam} ${mudariam === 1 ? "rolo mudaria" : "rolos mudariam"} de faixa.`}
						</p>
					)}
				</div>

				<div className="mt-5 border-t border-hairline pt-5">
					<p className="text-sm font-medium text-ink">Quando comprar uma cor</p>
					<p className="mt-1 mb-3 text-sm text-mid-gray">
						Os dois limites acima olham <strong className="font-medium">um rolo</strong>;
						este olha a <strong className="font-medium">cor inteira</strong>, somando todos
						os rolos dela. Três rolos de 400 g não acendem alerta nenhum e mesmo assim a
						cor está no fim.
					</p>
					<div className="grid gap-4 sm:grid-cols-2">
						<Input
							label="Comprar abaixo de"
							type="number"
							suffix="g"
							value={limiteCompra}
							onChange={e => setLimiteCompra(Number(e.target.value))}
							hint="Somando os rolos daquela cor, por tipo."
						/>
						<div className="flex items-end">
							<p className="text-sm text-mid-gray">
								{precisariam === 0 ? (
									"Nenhuma cor precisaria de compra agora."
								) : (
									<>
										<strong className="font-semibold text-ink tabular-nums">
											{precisariam}
										</strong>{" "}
										{precisariam === 1 ? "cor precisaria" : "cores precisariam"} de
										compra agora.
									</>
								)}
							</p>
						</div>
					</div>
				</div>

				<div className="mt-5 flex gap-2">
					<Button
						disabled={ocupado || !coerente || !alterado}
						onClick={() =>
							rodar(
								() => salvarLimites(dados.configId, acabando, medio, limiteCompra),
								"Limites salvos",
							)
						}
					>
						Salvar limites
					</Button>
					{alterado && (
						<Button
							variant="ghost"
							disabled={ocupado}
							onClick={() => {
								setAcabando(dados.limites.acabando);
								setMedio(dados.limites.medio);
								setLimiteCompra(dados.limites.compra);
							}}
						>
							Desfazer
						</Button>
					)}
				</div>
			</Card>

			<Card
				title="Grupos de cor"
				description="A ordem aqui é a ordem da prateleira. A cor é a amostra que aparece em cada rolo."
				action={
					<Button
						variant="outline"
						onClick={() =>
							setGrupo({ nome: "", cor_hex: "#9AA0A6", cor_hex2: "", cor_hex3: "", ativo: true })
						}
					>
						<Plus /> Grupo
					</Button>
				}
			>
				<ul className="flex flex-col">
					{dados.grupos.map(g => {
						const tons = dados.tons.filter(t => t.grupo_id === g.grupo_id);
						return (
							<li
								key={g.grupo_id}
								className="flex items-start gap-3 border-b border-hairline py-2.5 last:border-0"
							>
								<span
									aria-hidden
									className="mt-0.5 size-6 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
									style={{ background: g.fundo }}
								/>
								<div className="min-w-0 flex-1">
									<p className="font-medium text-ink">{g.nome}</p>
									{tons.length === 0 ? (
										<p className="mt-0.5 text-xs text-mid-gray">sem tons</p>
									) : (
										<ul className="mt-1 flex flex-wrap gap-1.5">
											{tons.map(t => (
												<li key={t.tom_id}>
													<button
														type="button"
														disabled={ocupado}
														onClick={() =>
															setTom({
																tom_id: t.tom_id,
																grupo_id: t.grupo_id,
																nome: t.nome,
																cor_hex: t.cor_hex ?? "",
																cor_hex2: t.cor_hex2 ?? "",
																cor_hex3: t.cor_hex3 ?? "",
																...(dados.temNatureza ? { natureza: t.natureza } : {}),
																ativo: true,
															})
														}
														className="flex cursor-pointer items-center gap-1.5 rounded-full border border-hairline py-0.5 pr-2.5 pl-1 text-xs text-ink transition-colors hover:bg-canvas"
													>
														<span
															aria-hidden
															className="size-3.5 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
															style={{ background: t.fundo }}
														/>
														{t.nome}
														{t.natureza !== "LISA" && (
															<span className="text-mid-gray">
																· {rotuloDaNatureza(t.natureza, t.cores).toLowerCase()}
															</span>
														)}
													</button>
												</li>
											))}
										</ul>
									)}
								</div>
								<Button
									variant="ghost"
									size="sm"
									aria-label={`Novo tom em ${g.nome}`}
									disabled={ocupado}
									onClick={() =>
										setTom({
											grupo_id: g.grupo_id,
											nome: "",
											cor_hex: "",
											cor_hex2: "",
											cor_hex3: "",
											...(dados.temNatureza ? { natureza: "LISA" as const } : {}),
											ativo: true,
										})
									}
								>
									<Plus />
								</Button>
								<Button
									variant="ghost"
									size="sm"
									aria-label={`Editar ${g.nome}`}
									disabled={ocupado}
									onClick={() =>
										setGrupo({
											grupo_id: g.grupo_id,
											nome: g.nome,
											cor_hex: g.cor_hex,
											cor_hex2: g.cor_hex2 ?? "",
											cor_hex3: g.cor_hex3 ?? "",
											ativo: true,
										})
									}
								>
									<Pencil />
								</Button>
							</li>
						);
					})}
				</ul>
			</Card>

			{grupo && (
				<Modal
					open
					onClose={() => setGrupo(null)}
					title={grupo.grupo_id ? "Editar grupo de cor" : "Novo grupo de cor"}
					footer={
						<>
							<Button variant="outline" onClick={() => setGrupo(null)} disabled={ocupado}>
								Cancelar
							</Button>
							<Button
								disabled={ocupado || !grupo.nome.trim()}
								onClick={() =>
									rodar(async () => {
										await salvarGrupo(grupo);
										setGrupo(null);
									}, "Grupo salvo")
								}
							>
								Salvar
							</Button>
						</>
					}
				>
					<div className="flex flex-col gap-4">
						<Input
							label="Nome"
							required
							value={grupo.nome}
							onChange={e => setGrupo({ ...grupo, nome: e.target.value })}
							placeholder="Azul"
						/>
						<div className="flex items-end gap-3">
							<Input
								label="Cor da amostra"
								value={grupo.cor_hex}
								onChange={e => setGrupo({ ...grupo, cor_hex: e.target.value })}
								placeholder="#1E63C8"
								className="flex-1"
							/>
							<input
								type="color"
								aria-label="Escolher a cor"
								value={/^#[0-9A-Fa-f]{6}$/.test(grupo.cor_hex) ? grupo.cor_hex : "#9AA0A6"}
								onChange={e => setGrupo({ ...grupo, cor_hex: e.target.value })}
								className="h-10 w-14 cursor-pointer rounded-control border border-hairline bg-paper p-1"
							/>
						</div>
						<CoresExtras
							valor={grupo}
							aoMudar={v => setGrupo({ ...grupo, ...v })}
							base={grupo.cor_hex}
						/>
						<p className="text-xs text-mid-gray">
							Só entram no mesmo grupo tons da mesma cor de base. Prata e cinza são
							grupos diferentes, assim como bege e marrom, branco e transparente. Rolo
							com duas cores de base vai para Multicolor.
						</p>
					</div>
				</Modal>
			)}

			{tom && (
				<Modal
					open
					onClose={() => setTom(null)}
					title={tom.tom_id ? "Editar tom" : "Novo tom"}
					footer={
						<>
							<Button variant="outline" onClick={() => setTom(null)} disabled={ocupado}>
								Cancelar
							</Button>
							<Button
								disabled={ocupado || !tom.nome.trim() || problemaDoTom !== null}
								onClick={() =>
									rodar(async () => {
										await salvarTom(tom);
										setTom(null);
									}, "Tom salvo")
								}
							>
								Salvar
							</Button>
						</>
					}
				>
					<div className="flex flex-col gap-4">
						<Combobox
							label="Grupo"
							value={tom.grupo_id}
							onChange={v => setTom({ ...tom, grupo_id: v })}
							options={dados.grupos.map(g => ({ value: g.grupo_id, label: g.nome }))}
						/>
						<Input
							label="Nome do tom"
							required
							value={tom.nome}
							onChange={e => setTom({ ...tom, nome: e.target.value })}
							placeholder="Azul royal"
							hint="Como está escrito no rolo. Entra no fim da lista do grupo."
						/>
						{tom.natureza && (
							<EscolhaNatureza
								valor={tom.natureza}
								aoMudar={n => setTom({ ...tom, natureza: n })}
							/>
						)}
						<div>
							<div className="flex items-end gap-3">
								<Input
									label="Cor do tom"
									value={tom.cor_hex ?? ""}
									onChange={e => setTom({ ...tom, cor_hex: e.target.value })}
									placeholder={`${corDoGrupo.toUpperCase()}, a do grupo`}
									className="flex-1"
								/>
								<input
									type="color"
									aria-label="Escolher a cor do tom"
									value={corDoTom}
									onChange={e => setTom({ ...tom, cor_hex: e.target.value })}
									className="h-10 w-14 cursor-pointer rounded-control border border-hairline bg-paper p-1"
								/>
							</div>
							<p className="mt-1.5 text-xs text-mid-gray">
								{temCorPropria ? (
									<>
										Cor própria.{" "}
										<button
											type="button"
											onClick={() => setTom({ ...tom, cor_hex: "" })}
											className="cursor-pointer font-medium text-accent underline-offset-2 hover:underline"
										>
											Voltar à do grupo
										</button>
									</>
								) : (
									<>
										Usando a cor do grupo{grupoDoTom ? ` ${grupoDoTom.nome}` : ""}. O seletor
										parte dela: é só ajustar.
									</>
								)}
							</p>
							<CoresExtras
								valor={tom}
								/*
								 * Com uma segunda cor, a primeira precisa ficar gravada no tom:
								 * a amostra do rolo só cai na cor do grupo quando o tom não tem
								 * cor NENHUMA, e sem isto a prévia daqui (grupo + segunda) e a
								 * bolinha da prateleira (só a segunda) mostrariam coisas
								 * diferentes.
								 */
								aoMudar={v =>
									setTom({
										...tom,
										...v,
										...(v.cor_hex2 && !temCorPropria ? { cor_hex: corDoGrupo } : {}),
									})
								}
								base={corDoTom}
								natureza={tom.natureza}
							/>
							{problemaDoTom && (
								<p className="mt-2 text-xs text-danger-ink">{problemaDoTom}</p>
							)}
						</div>
					</div>
				</Modal>
			)}
		</div>
	);
}


/**
 * Como é a cor deste filamento — a pergunta que separa o outlet (uma cor
 * que não volta) do bicolor e do degradê (que mudam de cor de verdade).
 *
 * Quatro cartões com a frase de cada um, e não um seletor de quatro
 * palavras: "outlet" e "degradê" são justamente as palavras que se
 * confundiam, e a frase é o que esclarece.
 */
function EscolhaNatureza({
	valor,
	aoMudar,
}: {
	valor: Natureza;
	aoMudar: (n: Natureza) => void;
}) {
	return (
		<fieldset>
			<legend className="mb-1.5 text-sm font-medium text-ink">Como é esta cor?</legend>
			<div className="grid gap-2 sm:grid-cols-2">
				{NATUREZAS.map(n => {
					const marcado = valor === n;
					return (
						<label
							key={n}
							className={`flex cursor-pointer gap-2.5 rounded-nested border p-2.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
								marcado ? "border-primary bg-primary-soft" : "border-hairline hover:bg-canvas"
							}`}
						>
							<input
								type="radio"
								name="natureza-do-tom"
								value={n}
								checked={marcado}
								onChange={() => aoMudar(n)}
								className="mt-0.5 size-4 shrink-0 accent-[var(--color-primary)]"
							/>
							<span className="min-w-0">
								<span className="block text-sm font-medium text-ink">
									{ROTULO_NATUREZA[n]}
								</span>
								<span className="mt-0.5 block text-xs text-mid-gray">
									{EXPLICACAO_NATUREZA[n]}
								</span>
							</span>
						</label>
					);
				})}
			</div>
		</fieldset>
	);
}

/**
 * A segunda e a terceira cor.
 *
 * Existe porque um filamento bicolor não tem "uma cor": com a amostra vindo
 * do grupo, os multicolores apareciam como a mesma bolinha rosa e não dava
 * para distinguir um do outro na prateleira.
 *
 * O texto muda com a natureza: no bicolor e no degradê a segunda cor é a do
 * fio, e é obrigatória; na cor lisa ela só desenha um efeito na bolinha
 * (galáxia, translúcido) — o fio continua sendo de uma cor.
 *
 * A terceira só aparece depois da segunda: oferecer três campos de cara faria
 * parecer que um filamento comum precisa de três.
 */
function CoresExtras({
	valor,
	base,
	natureza,
	aoMudar,
}: {
	valor: { cor_hex2?: string | null; cor_hex3?: string | null };
	/** Cor principal, só para a prévia. */
	base: string;
	/** Sem a migration 039 não há natureza, e o texto é o de antes. */
	natureza?: Natureza;
	aoMudar: (v: { cor_hex2?: string | null; cor_hex3?: string | null }) => void;
}) {
	const c2 = valor.cor_hex2 ?? "";
	const c3 = valor.cor_hex3 ?? "";
	const fundo = fundoDoTom(natureza ?? "LISA", base || null, c2 || null, c3 || null);
	const mudaDeCor = natureza === "BICOLOR" || natureza === "DEGRADE";

	const titulo = mudaDeCor
		? "As outras cores do fio"
		: natureza
			? "Efeito na amostra (opcional)"
			: "Mais de uma cor?";
	const explicacao =
		natureza === "BICOLOR"
			? "A cor do tom é a primeira. Anote a segunda e, se for tricolor, a terceira."
			: natureza === "DEGRADE"
				? "A cor do tom é onde o rolo começa. Anote para onde ele vai."
				: natureza
					? "Só para a bolinha: galáxia, glitter ou translúcido. O fio continua sendo de uma cor."
					: "Para bicolor, degradê e arco-íris. Deixe vazio se a cor é uma só.";

	return (
		<div className="mt-3 rounded-nested border border-hairline p-3">
			<div className="flex items-center justify-between gap-3">
				<p className="text-sm font-medium text-ink">{titulo}</p>
				<span
					aria-hidden
					className="size-7 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(127_127_127/0.45)]"
					style={{ background: fundo }}
				/>
			</div>
			<p className="mt-1 text-xs text-mid-gray">{explicacao}</p>

			<div className="mt-3 flex items-end gap-3">
				<Input
					label="Segunda cor"
					value={c2}
					onChange={e => aoMudar({ cor_hex2: e.target.value })}
					placeholder="#7B4BC4"
					className="flex-1"
				/>
				<input
					type="color"
					aria-label="Escolher a segunda cor"
					value={hexValido(c2) ? c2 : "#9AA0A6"}
					onChange={e => aoMudar({ cor_hex2: e.target.value })}
					className="h-10 w-14 cursor-pointer rounded-control border border-hairline bg-paper p-1"
				/>
			</div>

			{c2 !== "" && (
				<div className="mt-3 flex items-end gap-3">
					<Input
						label="Terceira cor"
						value={c3}
						onChange={e => aoMudar({ cor_hex3: e.target.value })}
						placeholder="#1E63C8"
						className="flex-1"
					/>
					<input
						type="color"
						aria-label="Escolher a terceira cor"
						value={hexValido(c3) ? c3 : "#9AA0A6"}
						onChange={e => aoMudar({ cor_hex3: e.target.value })}
						className="h-10 w-14 cursor-pointer rounded-control border border-hairline bg-paper p-1"
					/>
				</div>
			)}
		</div>
	);
}

function hexValido(v: string | null | undefined): boolean {
	return typeof v === "string" && /^#[0-9A-Fa-f]{6}$/.test(v);
}
