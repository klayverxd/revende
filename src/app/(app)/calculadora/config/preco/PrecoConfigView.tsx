"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
	Badge,
	Button,
	Card,
	DataTable,
	Input,
	Modal,
	BotaoCancelar,
	Select,
	useToast,
	type ColunaTabela,
} from "@/components/ui";
import { fmtBRL, fmtPct, fmtQtd, parseNum } from "@/lib/format";
import { ROTULO_ARREDONDAMENTO, rotuloTaxa, type Arredondamento } from "@/modules/custo/preco";
import {
	arquivarCanal,
	arquivarEmbalagem,
	arquivarInsumo,
	arquivarMaoDeObra,
	excluirFaixaAtacado,
	excluirFaixaCanal,
	salvarCanal,
	salvarConfigPreco,
	salvarEmbalagem,
	salvarFaixaAtacado,
	salvarFaixaCanal,
	salvarInsumo,
	salvarMaoDeObra,
} from "../preco-actions";

export interface CanalRow {
	canal_id: string;
	nome: string;
	slug: string;
	comissao_pct: number;
	taxa_fixa: number;
	arredondamento: string;
	ordem: number;
}

export interface FaixaCanalRow {
	faixa_id: string;
	canal_id: string;
	ate_valor: number | null;
	comissao_pct: number;
	taxa_fixa: number;
}

export interface FaixaAtacadoRow {
	faixa_id: string;
	a_partir_de: number;
	markup_pct: number;
}

export interface MaoDeObraRow {
	tipo_id: string;
	nome: string;
	valor_hora: number;
	ordem: number;
}

export interface InsumoRow {
	insumo_id: string;
	nome: string;
	custo_unitario: number;
	unidade: string;
}

export interface EmbalagemRow {
	embalagem_id: string;
	nome: string;
	custo: number;
	canal_id: string | null;
	padrao: boolean;
}

interface Props {
	readonly markups: {
		markup_varejo_pct: number;
		markup_atacado_pct: number;
		markup_minimo_pct: number;
	};
	readonly canais: CanalRow[];
	readonly faixasCanal: FaixaCanalRow[];
	readonly faixasAtacado: FaixaAtacadoRow[];
	readonly maoDeObra: MaoDeObraRow[];
	readonly insumos: InsumoRow[];
	readonly embalagens: EmbalagemRow[];
}

const ARREDONDAMENTOS: { value: Arredondamento; label: string }[] = (
	["nenhum", "redondo", "quebrado"] as const
).map(v => ({ value: v, label: ROTULO_ARREDONDAMENTO[v] }));

function slugificar(nome: string) {
	return nome
		.normalize("NFD")
		.replaceAll(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replaceAll(/[^a-z0-9]+/g, "-")
		.replaceAll(/^-|-$/g, "");
}

export default function PrecoConfigView({
	markups,
	canais,
	faixasCanal,
	faixasAtacado,
	maoDeObra,
	insumos,
	embalagens,
}: Props) {
	const { showToast } = useToast();

	async function executar(acao: () => Promise<unknown>, ok: string) {
		try {
			await acao();
			showToast(ok, "success");
			return true;
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Não foi possível salvar", "error");
			return false;
		}
	}

	/* ------------------------------------------------------- markups ----- */
	const [varejo, setVarejo] = useState(String(markups.markup_varejo_pct));
	const [atacado, setAtacado] = useState(String(markups.markup_atacado_pct));
	const [minimo, setMinimo] = useState(String(markups.markup_minimo_pct));
	const [salvandoMarkups, setSalvandoMarkups] = useState(false);

	async function salvarMarkups() {
		setSalvandoMarkups(true);
		await executar(
			() =>
				salvarConfigPreco({
					markup_varejo_pct: parseNum(varejo),
					markup_atacado_pct: parseNum(atacado),
					markup_minimo_pct: parseNum(minimo),
				}),
			"Markups salvos",
		);
		setSalvandoMarkups(false);
	}

	/* --------------------------------------------------------- canal ----- */
	const [canalOpen, setCanalOpen] = useState(false);
	const [canalEdit, setCanalEdit] = useState<CanalRow | null>(null);
	const [canalNome, setCanalNome] = useState("");
	const [canalComissao, setCanalComissao] = useState("0");
	const [canalTaxa, setCanalTaxa] = useState("0");
	const [canalArred, setCanalArred] = useState<Arredondamento>("nenhum");

	function abrirCanal(c?: CanalRow) {
		setCanalEdit(c ?? null);
		setCanalNome(c?.nome ?? "");
		setCanalComissao(String(c?.comissao_pct ?? 0));
		setCanalTaxa(String(c?.taxa_fixa ?? 0));
		setCanalArred((c?.arredondamento as Arredondamento) ?? "nenhum");
		setCanalOpen(true);
	}

	async function gravarCanal() {
		const ok = await executar(
			() =>
				salvarCanal({
					canal_id: canalEdit?.canal_id,
					nome: canalNome.trim(),
					slug: canalEdit?.slug ?? slugificar(canalNome),
					comissao_pct: parseNum(canalComissao),
					taxa_fixa: parseNum(canalTaxa),
					arredondamento: canalArred,
					ordem: canalEdit?.ordem ?? canais.length + 1,
				}),
			"Canal salvo",
		);
		if (ok) setCanalOpen(false);
	}

	/* --------------------------------------------------- faixa do canal -- */
	const [faixaOpen, setFaixaOpen] = useState(false);
	const [faixaCanalId, setFaixaCanalId] = useState("");
	const [faixaAte, setFaixaAte] = useState("");
	const [faixaComissao, setFaixaComissao] = useState("0");
	const [faixaTaxa, setFaixaTaxa] = useState("0");

	function abrirFaixaCanal(canalId: string) {
		setFaixaCanalId(canalId);
		setFaixaAte("");
		setFaixaComissao("0");
		setFaixaTaxa("0");
		setFaixaOpen(true);
	}

	async function gravarFaixaCanal() {
		const ok = await executar(
			() =>
				salvarFaixaCanal({
					canal_id: faixaCanalId,
					ate_valor: faixaAte.trim() ? parseNum(faixaAte) : null,
					comissao_pct: parseNum(faixaComissao),
					taxa_fixa: parseNum(faixaTaxa),
				}),
			"Faixa salva",
		);
		if (ok) setFaixaOpen(false);
	}

	/* ------------------------------------------------- faixa de atacado -- */
	const [atacadoOpen, setAtacadoOpen] = useState(false);
	const [atacadoQtd, setAtacadoQtd] = useState("10");
	const [atacadoMarkup, setAtacadoMarkup] = useState("200");

	async function gravarFaixaAtacado() {
		const ok = await executar(
			() =>
				salvarFaixaAtacado({
					a_partir_de: Math.round(parseNum(atacadoQtd)),
					markup_pct: parseNum(atacadoMarkup),
				}),
			"Faixa de atacado salva",
		);
		if (ok) setAtacadoOpen(false);
	}

	/* ---------------------------------------------------- mão de obra ---- */
	const [moOpen, setMoOpen] = useState(false);
	const [moEdit, setMoEdit] = useState<MaoDeObraRow | null>(null);
	const [moNome, setMoNome] = useState("");
	const [moValor, setMoValor] = useState("20");

	function abrirMaoDeObra(m?: MaoDeObraRow) {
		setMoEdit(m ?? null);
		setMoNome(m?.nome ?? "");
		setMoValor(String(m?.valor_hora ?? 20));
		setMoOpen(true);
	}

	async function gravarMaoDeObra() {
		const ok = await executar(
			() =>
				salvarMaoDeObra({
					tipo_id: moEdit?.tipo_id,
					nome: moNome.trim(),
					valor_hora: parseNum(moValor),
					ordem: moEdit?.ordem ?? maoDeObra.length + 1,
				}),
			"Etapa salva",
		);
		if (ok) setMoOpen(false);
	}

	/* --------------------------------------------------------- insumo ---- */
	const [insumoOpen, setInsumoOpen] = useState(false);
	const [insumoEdit, setInsumoEdit] = useState<InsumoRow | null>(null);
	const [insumoNome, setInsumoNome] = useState("");
	const [insumoCusto, setInsumoCusto] = useState("0");
	const [insumoUnidade, setInsumoUnidade] = useState("un");

	function abrirInsumo(i?: InsumoRow) {
		setInsumoEdit(i ?? null);
		setInsumoNome(i?.nome ?? "");
		setInsumoCusto(String(i?.custo_unitario ?? 0));
		setInsumoUnidade(i?.unidade ?? "un");
		setInsumoOpen(true);
	}

	async function gravarInsumo() {
		const ok = await executar(
			() =>
				salvarInsumo({
					insumo_id: insumoEdit?.insumo_id,
					nome: insumoNome.trim(),
					custo_unitario: parseNum(insumoCusto),
					unidade: insumoUnidade.trim() || "un",
				}),
			"Insumo salvo",
		);
		if (ok) setInsumoOpen(false);
	}

	/* ------------------------------------------------------ embalagem ---- */
	const [embOpen, setEmbOpen] = useState(false);
	const [embEdit, setEmbEdit] = useState<EmbalagemRow | null>(null);
	const [embNome, setEmbNome] = useState("");
	const [embCusto, setEmbCusto] = useState("0");
	const [embCanal, setEmbCanal] = useState("");
	const [embPadrao, setEmbPadrao] = useState(false);

	function abrirEmbalagem(e?: EmbalagemRow) {
		setEmbEdit(e ?? null);
		setEmbNome(e?.nome ?? "");
		setEmbCusto(String(e?.custo ?? 0));
		setEmbCanal(e?.canal_id ?? "");
		setEmbPadrao(Boolean(e?.padrao));
		setEmbOpen(true);
	}

	async function gravarEmbalagem() {
		const ok = await executar(
			() =>
				salvarEmbalagem({
					embalagem_id: embEdit?.embalagem_id,
					nome: embNome.trim(),
					custo: parseNum(embCusto),
					canal_id: embCanal || null,
					padrao: embPadrao,
				}),
			"Embalagem salva",
		);
		if (ok) setEmbOpen(false);
	}

	/* ------------------------------------------------------- colunas ----- */
	const colunasCanal: ColunaTabela<CanalRow>[] = [
		{
			id: "nome",
			cabecalho: "Canal",
			ordenarPor: c => c.nome,
			celula: c => <span className="font-medium text-ink">{c.nome}</span>,
		},
		{
			id: "taxa",
			cabecalho: "Taxa",
			alinhamento: "direita",
			ordenarPor: c => c.comissao_pct,
			celula: c => rotuloTaxa(c.comissao_pct / 100, c.taxa_fixa),
		},
		{
			id: "faixas",
			cabecalho: "Faixas por preço",
			soDesktop: true,
			celula: c => {
				const minhas = faixasCanal.filter(f => f.canal_id === c.canal_id);
				if (minhas.length === 0)
					return <span className="text-mid-gray">taxa única</span>;
				return (
					<ul className="flex flex-col gap-0.5">
						{minhas
							.slice()
							.sort((a, b) => (a.ate_valor ?? Infinity) - (b.ate_valor ?? Infinity))
							.map(f => (
								<li key={f.faixa_id} className="flex items-center gap-2 text-xs">
									<span className="text-ink/75">
										{f.ate_valor === null ? "acima" : `até ${fmtBRL(f.ate_valor)}`} ·{" "}
										{rotuloTaxa(f.comissao_pct / 100, f.taxa_fixa)}
									</span>
									<button
										type="button"
										aria-label="Remover faixa"
										onClick={() =>
											executar(() => excluirFaixaCanal(f.faixa_id), "Faixa removida")
										}
										className="cursor-pointer text-mid-gray transition-colors hover:text-warning"
									>
										<Trash2 className="size-3.5" aria-hidden />
									</button>
								</li>
							))}
					</ul>
				);
			},
		},
		{
			id: "arredondamento",
			cabecalho: "Arredondar",
			soDesktop: true,
			celula: c => (
				<Badge variant="neutral">
					{ROTULO_ARREDONDAMENTO[(c.arredondamento as Arredondamento) ?? "nenhum"]}
				</Badge>
			),
		},
		{
			id: "acoes",
			cabecalho: <span className="sr-only">Ações</span>,
			alinhamento: "direita",
			celula: c => (
				<div className="inline-flex gap-1">
					<Button size="sm" variant="ghost" onClick={() => abrirCanal(c)}>
						Editar
					</Button>
					<Button size="sm" variant="outline" onClick={() => abrirFaixaCanal(c.canal_id)}>
						+ faixa
					</Button>
					<Button
						size="sm"
						variant="ghost"
						onClick={() => executar(() => arquivarCanal(c.canal_id), "Canal arquivado")}
					>
						Arquivar
					</Button>
				</div>
			),
		},
	];

	const colunasAtacado: ColunaTabela<FaixaAtacadoRow>[] = [
		{
			id: "qtd",
			cabecalho: "A partir de",
			ordenarPor: f => f.a_partir_de,
			celula: f => (
				<span className="font-medium text-ink">{fmtQtd(f.a_partir_de)} peças</span>
			),
		},
		{
			id: "markup",
			cabecalho: "Lucro sobre o custo",
			alinhamento: "direita",
			ordenarPor: f => f.markup_pct,
			celula: f => fmtPct(f.markup_pct / 100),
		},
		{
			id: "acoes",
			cabecalho: <span className="sr-only">Ações</span>,
			alinhamento: "direita",
			celula: f => (
				<Button
					size="sm"
					variant="ghost"
					onClick={() => executar(() => excluirFaixaAtacado(f.faixa_id), "Faixa removida")}
				>
					Remover
				</Button>
			),
		},
	];

	const colunasMaoDeObra: ColunaTabela<MaoDeObraRow>[] = [
		{
			id: "nome",
			cabecalho: "Etapa",
			ordenarPor: m => m.nome,
			celula: m => <span className="font-medium text-ink">{m.nome}</span>,
		},
		{
			id: "valor",
			cabecalho: "Valor da hora",
			alinhamento: "direita",
			ordenarPor: m => m.valor_hora,
			celula: m => fmtBRL(m.valor_hora),
		},
		{
			id: "acoes",
			cabecalho: <span className="sr-only">Ações</span>,
			alinhamento: "direita",
			celula: m => (
				<div className="inline-flex gap-1">
					<Button size="sm" variant="ghost" onClick={() => abrirMaoDeObra(m)}>
						Editar
					</Button>
					<Button
						size="sm"
						variant="ghost"
						onClick={() => executar(() => arquivarMaoDeObra(m.tipo_id), "Etapa removida")}
					>
						Remover
					</Button>
				</div>
			),
		},
	];

	const colunasInsumo: ColunaTabela<InsumoRow>[] = [
		{
			id: "nome",
			cabecalho: "Insumo",
			ordenarPor: i => i.nome,
			celula: i => <span className="font-medium text-ink">{i.nome}</span>,
		},
		{
			id: "custo",
			cabecalho: "Custo por unidade",
			alinhamento: "direita",
			ordenarPor: i => i.custo_unitario,
			celula: i => `${fmtBRL(i.custo_unitario)} / ${i.unidade}`,
		},
		{
			id: "acoes",
			cabecalho: <span className="sr-only">Ações</span>,
			alinhamento: "direita",
			celula: i => (
				<div className="inline-flex gap-1">
					<Button size="sm" variant="ghost" onClick={() => abrirInsumo(i)}>
						Editar
					</Button>
					<Button
						size="sm"
						variant="ghost"
						onClick={() => executar(() => arquivarInsumo(i.insumo_id), "Insumo removido")}
					>
						Remover
					</Button>
				</div>
			),
		},
	];

	const colunasEmbalagem: ColunaTabela<EmbalagemRow>[] = [
		{
			id: "nome",
			cabecalho: "Embalagem",
			ordenarPor: e => e.nome,
			celula: e => (
				<span className="flex items-center gap-2">
					<span className="font-medium text-ink">{e.nome}</span>
					{e.padrao && <Badge variant="success">padrão</Badge>}
				</span>
			),
		},
		{
			id: "custo",
			cabecalho: "Custo por peça",
			alinhamento: "direita",
			ordenarPor: e => e.custo,
			celula: e => fmtBRL(e.custo),
		},
		{
			id: "canal",
			cabecalho: "Canal",
			soDesktop: true,
			celula: e =>
				canais.find(c => c.canal_id === e.canal_id)?.nome ?? (
					<span className="text-mid-gray">qualquer</span>
				),
		},
		{
			id: "acoes",
			cabecalho: <span className="sr-only">Ações</span>,
			alinhamento: "direita",
			celula: e => (
				<div className="inline-flex gap-1">
					<Button size="sm" variant="ghost" onClick={() => abrirEmbalagem(e)}>
						Editar
					</Button>
					<Button
						size="sm"
						variant="ghost"
						onClick={() =>
							executar(() => arquivarEmbalagem(e.embalagem_id), "Embalagem removida")
						}
					>
						Remover
					</Button>
				</div>
			),
		},
	];

	return (
		<div className="flex flex-col gap-6">
			{/* ── Markups e piso ──────────────────────────────────────────── */}
			<Card
				title="Lucro padrão e preço mínimo"
				description="“Lucro” é markup sobre o custo: 300% quer dizer preço = custo × 4, que é 75% de margem sobre o preço."
			>
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Input
						label="Varejo"
						type="number"
						suffix="%"
						hint="A linha destacada na calculadora."
						value={varejo}
						onChange={e => setVarejo(e.target.value)}
					/>
					<Input
						label="Atacado"
						type="number"
						suffix="%"
						hint="Vale quando nenhuma faixa de quantidade se aplica."
						value={atacado}
						onChange={e => setAtacado(e.target.value)}
					/>
					<Input
						label="Preço mínimo"
						type="number"
						suffix="%"
						hint="O chão. Abaixo disto a calculadora avisa."
						value={minimo}
						onChange={e => setMinimo(e.target.value)}
					/>
				</div>
				<Button className="mt-4" loading={salvandoMarkups} onClick={salvarMarkups}>
					Salvar
				</Button>
			</Card>

			{/* ── Canais ──────────────────────────────────────────────────── */}
			<Card
				title="Canais de venda"
				description="Comissão, taxa fixa e como o preço fecha em cada canal. Faixas por preço são para quem cobra diferente conforme o valor do anúncio, como a Shopee."
				action={
					<Button variant="outline" size="sm" onClick={() => abrirCanal()}>
						<Plus aria-hidden />
						Novo canal
					</Button>
				}
			>
				<DataTable
					titulo="Canais de venda"
					colunas={colunasCanal}
					linhas={canais}
					chave={c => c.canal_id}
					vazio="Nenhum canal cadastrado. A calculadora usa os de fábrica."
				/>
			</Card>

			{/* ── Atacado ─────────────────────────────────────────────────── */}
			<Card
				title="Faixas de atacado"
				description="Quanto lucro cobrar conforme a quantidade. Vale a maior faixa que couber; abaixo de todas, é varejo."
				action={
					<Button variant="outline" size="sm" onClick={() => setAtacadoOpen(true)}>
						<Plus aria-hidden />
						Nova faixa
					</Button>
				}
			>
				<DataTable
					titulo="Faixas de atacado"
					colunas={colunasAtacado}
					linhas={faixasAtacado}
					chave={f => f.faixa_id}
					vazio="Sem faixas: toda quantidade sai no lucro de varejo."
				/>
			</Card>

			{/* ── Mão de obra ─────────────────────────────────────────────── */}
			<Card
				title="Mão de obra"
				description="As etapas manuais e o valor da hora de cada uma: tirar suporte, lixar, pintar, montar, embalar."
				action={
					<Button variant="outline" size="sm" onClick={() => abrirMaoDeObra()}>
						<Plus aria-hidden />
						Nova etapa
					</Button>
				}
			>
				<DataTable
					titulo="Etapas de mão de obra"
					colunas={colunasMaoDeObra}
					linhas={maoDeObra}
					chave={m => m.tipo_id}
					vazio="Nenhuma etapa cadastrada."
				/>
			</Card>

			{/* ── Insumos ─────────────────────────────────────────────────── */}
			<Card
				title="Insumos"
				description="O que entra na peça e não é impresso. Substitui o “custo extra” genérico: aqui o valor é por unidade e entra na margem."
				action={
					<Button variant="outline" size="sm" onClick={() => abrirInsumo()}>
						<Plus aria-hidden />
						Novo insumo
					</Button>
				}
			>
				<DataTable
					titulo="Insumos"
					colunas={colunasInsumo}
					linhas={insumos}
					chave={i => i.insumo_id}
					vazio="Nenhum insumo cadastrado."
				/>
			</Card>

			{/* ── Embalagem ───────────────────────────────────────────────── */}
			<Card
				title="Embalagem"
				description="Por peça, e varia com o canal: o que vai para o correio não é o que vai para a prateleira da loja parceira."
				action={
					<Button variant="outline" size="sm" onClick={() => abrirEmbalagem()}>
						<Plus aria-hidden />
						Nova embalagem
					</Button>
				}
			>
				<DataTable
					titulo="Embalagens"
					colunas={colunasEmbalagem}
					linhas={embalagens}
					chave={e => e.embalagem_id}
					vazio="Nenhuma embalagem cadastrada."
				/>
			</Card>

			{/* ── Modais ──────────────────────────────────────────────────── */}
			<Modal
				open={canalOpen}
				onClose={() => setCanalOpen(false)}
				title={canalEdit ? "Editar canal" : "Novo canal"}
				footer={
					<>
						<BotaoCancelar onClick={() => setCanalOpen(false)} />
						<Button onClick={gravarCanal}>Salvar</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<Input
						label="Nome"
						value={canalNome}
						onChange={e => setCanalNome(e.target.value)}
					/>
					<div className="grid grid-cols-2 gap-4">
						<Input
							label="Comissão"
							type="number"
							step="0.1"
							suffix="%"
							value={canalComissao}
							onChange={e => setCanalComissao(e.target.value)}
						/>
						<Input
							label="Taxa fixa por item"
							type="number"
							step="0.01"
							suffix="R$"
							value={canalTaxa}
							onChange={e => setCanalTaxa(e.target.value)}
						/>
					</div>
					<Select
						label="Como fechar o preço"
						value={canalArred}
						onChange={e => setCanalArred(e.target.value as Arredondamento)}
						options={ARREDONDAMENTOS}
						hint="Inteiro para feira e consignado; ,90 para site e marketplace."
					/>
				</div>
			</Modal>

			<Modal
				open={faixaOpen}
				onClose={() => setFaixaOpen(false)}
				title="Nova faixa do canal"
				footer={
					<>
						<BotaoCancelar onClick={() => setFaixaOpen(false)} />
						<Button onClick={gravarFaixaCanal}>Salvar</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<Input
						label="Vale até o preço de"
						type="number"
						step="0.01"
						suffix="R$"
						hint="Deixe vazio para a faixa aberta, “daqui para cima”."
						value={faixaAte}
						onChange={e => setFaixaAte(e.target.value)}
					/>
					<div className="grid grid-cols-2 gap-4">
						<Input
							label="Comissão"
							type="number"
							step="0.1"
							suffix="%"
							value={faixaComissao}
							onChange={e => setFaixaComissao(e.target.value)}
						/>
						<Input
							label="Taxa fixa"
							type="number"
							step="0.01"
							suffix="R$"
							value={faixaTaxa}
							onChange={e => setFaixaTaxa(e.target.value)}
						/>
					</div>
				</div>
			</Modal>

			<Modal
				open={atacadoOpen}
				onClose={() => setAtacadoOpen(false)}
				title="Nova faixa de atacado"
				footer={
					<>
						<BotaoCancelar onClick={() => setAtacadoOpen(false)} />
						<Button onClick={gravarFaixaAtacado}>Salvar</Button>
					</>
				}
			>
				<div className="grid grid-cols-2 gap-4">
					<Input
						label="A partir de"
						type="number"
						suffix="peças"
						value={atacadoQtd}
						onChange={e => setAtacadoQtd(e.target.value)}
					/>
					<Input
						label="Lucro sobre o custo"
						type="number"
						suffix="%"
						value={atacadoMarkup}
						onChange={e => setAtacadoMarkup(e.target.value)}
					/>
				</div>
			</Modal>

			<Modal
				open={moOpen}
				onClose={() => setMoOpen(false)}
				title={moEdit ? "Editar etapa" : "Nova etapa"}
				footer={
					<>
						<BotaoCancelar onClick={() => setMoOpen(false)} />
						<Button onClick={gravarMaoDeObra}>Salvar</Button>
					</>
				}
			>
				<div className="grid grid-cols-2 gap-4">
					<Input label="Nome" value={moNome} onChange={e => setMoNome(e.target.value)} />
					<Input
						label="Valor da hora"
						type="number"
						step="0.5"
						suffix="R$/h"
						value={moValor}
						onChange={e => setMoValor(e.target.value)}
					/>
				</div>
			</Modal>

			<Modal
				open={insumoOpen}
				onClose={() => setInsumoOpen(false)}
				title={insumoEdit ? "Editar insumo" : "Novo insumo"}
				footer={
					<>
						<BotaoCancelar onClick={() => setInsumoOpen(false)} />
						<Button onClick={gravarInsumo}>Salvar</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<Input
						label="Nome"
						value={insumoNome}
						onChange={e => setInsumoNome(e.target.value)}
					/>
					<div className="grid grid-cols-2 gap-4">
						<Input
							label="Custo por unidade"
							type="number"
							step="0.01"
							suffix="R$"
							value={insumoCusto}
							onChange={e => setInsumoCusto(e.target.value)}
						/>
						<Input
							label="Unidade"
							value={insumoUnidade}
							onChange={e => setInsumoUnidade(e.target.value)}
						/>
					</div>
				</div>
			</Modal>

			<Modal
				open={embOpen}
				onClose={() => setEmbOpen(false)}
				title={embEdit ? "Editar embalagem" : "Nova embalagem"}
				footer={
					<>
						<BotaoCancelar onClick={() => setEmbOpen(false)} />
						<Button onClick={gravarEmbalagem}>Salvar</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<Input label="Nome" value={embNome} onChange={e => setEmbNome(e.target.value)} />
					<div className="grid grid-cols-2 gap-4">
						<Input
							label="Custo por peça"
							type="number"
							step="0.01"
							suffix="R$"
							value={embCusto}
							onChange={e => setEmbCusto(e.target.value)}
						/>
						<Select
							label="Canal"
							value={embCanal}
							onChange={e => setEmbCanal(e.target.value)}
							options={[
								{ value: "", label: "Qualquer canal" },
								...canais.map(c => ({ value: c.canal_id, label: c.nome })),
							]}
						/>
					</div>
					<label className="flex items-center gap-2 text-sm text-ink">
						<input
							type="checkbox"
							checked={embPadrao}
							onChange={e => setEmbPadrao(e.target.checked)}
							className="size-4 accent-primary"
						/>
						A calculadora abre com esta escolhida
					</label>
				</div>
			</Modal>
		</div>
	);
}
