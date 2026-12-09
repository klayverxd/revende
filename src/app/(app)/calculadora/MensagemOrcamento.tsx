"use client";

import { useMemo, useState } from "react";
import { Copy, MessageCircle, Send } from "lucide-react";
import { BotaoCancelar, Button, Input, Modal, Select, useToast } from "@/components/ui";
import { mensagemWhatsApp, montarOrcamento, type ResultadoCusto } from "@/modules/custo";
import type {
	ComponenteDoOrcamento,
	MateriaDoOrcamento,
	PesoDoOrcamento,
} from "@/modules/custo/orcamento";
import type { Canal, Piso } from "@/modules/custo/preco";

/**
 * "Quanto fica essa peça?" — a resposta, pronta para colar no WhatsApp.
 *
 * A conversa já acontecia: ela pergunta, ele abre a calculadora, olha a tabela
 * e **digita os números de novo** na conversa. Digitar de novo é onde um 2
 * vira 3, onde o preço mandado não é o preço calculado, e onde ninguém
 * descobre até a peça já ter saído.
 *
 * A tabela da tela mostra todos os canais porque ali o assunto é comparar.
 * Aqui é um canal só — cinco colunas numa mensagem de WhatsApp não se lê no
 * celular, e quem pede orçamento quer decidir um preço, não comparar praças.
 *
 * O texto vem inteiro de `@/modules/custo/orcamento`, que é puro e tem teste
 * provando que o valor da mensagem é o valor que a tabela calculou.
 */

interface Props {
	readonly custo: ResultadoCusto;
	readonly canais: readonly Canal[];
	readonly markups: readonly number[];
	readonly markupSugerido: number;
	readonly piso: Piso;
	readonly quantidade: number;
	/** O nome já digitado em "salvar no catálogo", quando houver. */
	readonly nomeSugerido?: string;
	/**
	 * Com que matérias-primas e com que componentes o preço foi fechado.
	 *
	 * Vão para a mensagem porque ela é o que SOBREVIVE ao cálculo: a
	 * calculadora esquece tudo, e duas semanas depois ninguém sabe se o
	 * "R$ 5,12" combinado era PLA ou PETG, nem se a argola estava dentro.
	 */
	readonly peso?: PesoDoOrcamento | null;
	/** Uma por material — mais de uma quando as placas usam materiais diferentes. */
	readonly materias?: readonly MateriaDoOrcamento[];
	readonly componentes?: readonly ComponenteDoOrcamento[];
	/** O nome da impressora escolhida: o tempo custa por hora dela. */
	readonly impressora?: string | null;
}

/** `wa.me` sem número abre o WhatsApp e deixa escolher a conversa. */
const WHATS = "https://wa.me/?text=";

export default function MensagemOrcamento({
	custo,
	canais,
	markups,
	markupSugerido,
	piso,
	quantidade,
	nomeSugerido = "",
	peso = null,
	materias,
	componentes,
	impressora = null,
}: Props) {
	const { showToast } = useToast();
	const [aberto, setAberto] = useState(false);
	const [nome, setNome] = useState("");
	const [canalId, setCanalId] = useState("");

	/**
	 * O padrão é a venda direta pelo SLUG, não pela posição: "o primeiro da
	 * lista" quebra na primeira vez que alguém reordena o cadastro de canais.
	 */
	const canal =
		canais.find(c => c.id === canalId) ??
		canais.find(c => c.slug === "direto") ??
		canais[0];

	const texto = useMemo(() => {
		if (!canal) return "";
		return mensagemWhatsApp(
			montarOrcamento({
				custo,
				canal,
				markups,
				markupSugerido,
				piso,
				quantidade,
				nome: nome.trim() || nomeSugerido,
				peso,
				materias,
				componentes,
				impressora,
			}),
		);
	}, [
		canal,
		custo,
		markups,
		markupSugerido,
		piso,
		quantidade,
		nome,
		nomeSugerido,
		peso,
		materias,
		componentes,
		impressora,
	]);

	function abrir() {
		setNome(n => n || nomeSugerido);
		setAberto(true);
	}

	async function copiar() {
		try {
			await navigator.clipboard.writeText(texto);
			showToast("Mensagem copiada", "success");
		} catch {
			// Área de transferência negada (sem HTTPS, ou permissão do
			// navegador): o texto está na tela e dá para selecionar à mão.
			showToast("Não foi possível copiar — selecione o texto abaixo", "error");
		}
	}

	if (!canal) return null;

	return (
		<>
			{/*
			 * Só o ícone: o botão mora no cabeçalho do card, ao lado do seletor de
			 * "por peça / o lote", e com o rótulo escrito a linha quebrava no
			 * celular. `aria-label` e `title` carregam o nome — um para quem lê
			 * com leitor de tela, outro para quem passa o mouse.
			 */}
			<Button
				variant="outline"
				size="sm"
				onClick={abrir}
				aria-label="Mandar no WhatsApp"
				title="Mandar no WhatsApp"
				className="w-8 px-0"
			>
				<MessageCircle aria-hidden />
			</Button>

			<Modal
				open={aberto}
				onClose={() => setAberto(false)}
				title="Orçamento para mandar"
				footer={
					<>
						<BotaoCancelar onClick={() => setAberto(false)} />
						<a
							className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-control border border-hairline px-4 text-sm font-medium text-ink transition-colors hover:bg-canvas"
							href={`${WHATS}${encodeURIComponent(texto)}`}
							target="_blank"
							rel="noopener noreferrer"
						>
							<Send aria-hidden className="size-4" />
							Abrir o WhatsApp
						</a>
						<Button onClick={copiar}>
							<Copy aria-hidden />
							Copiar
						</Button>
					</>
				}
			>
				<div className="flex flex-col gap-4">
					<div className="grid gap-3 sm:grid-cols-2">
						<Input
							label="O que é a peça"
							placeholder="Ex.: topo de bolo Homem-Aranha"
							hint="É o título da mensagem"
							value={nome}
							onChange={e => setNome(e.target.value)}
						/>
						<Select
							label="Canal"
							value={canal.id}
							onChange={e => setCanalId(e.target.value)}
							options={canais.map(c => ({ value: c.id, label: c.nome }))}
						/>
					</div>

					{/*
					 * O texto exato que vai ser colado, e não uma amostra
					 * bonita dele: o que se vê aqui é o que chega lá.
					 */}
					<div>
						<p className="mb-1.5 text-xs font-medium text-mid-gray">A mensagem</p>
						<pre className="max-h-72 overflow-auto rounded-nested border border-hairline bg-canvas px-4 py-3 font-sans text-sm leading-relaxed whitespace-pre-wrap text-ink">
							{texto}
						</pre>
					</div>

					<p className="text-xs text-mid-gray">
						A mensagem leva custo e ganho por peça: é entre vocês dois, para decidir
						até onde dá para baixar. Não é o texto que vai para o cliente.
					</p>
				</div>
			</Modal>
		</>
	);
}
