import { arredondar } from "@/lib/format";
import { precoPorPeca, type ResultadoCusto } from "./calcular";
import { abaixoDoPiso, precoNoCanal, type Canal, type Piso } from "./preco";
import { brl, num, pct, tempo } from "@/modules/texto/whatsapp";

/**
 * O orçamento em texto, para mandar por WhatsApp.
 *
 * Nasceu de uma conversa que já acontecia: ela pergunta quanto fica uma peça,
 * ele abre a calculadora, olha a tabela e **digita os números de novo** na
 * conversa. Digitar de novo é onde um 2 vira 3, onde o preço mandado não é o
 * preço calculado, e onde ninguém descobre até a peça já ter saído.
 *
 * Por isso o texto é montado a partir do MESMO resultado que alimenta a
 * tabela da tela: se os dois divergirem, é bug, não digitação.
 *
 * É um módulo puro de propósito — recebe números, devolve uma string. A tela
 * só copia o que sai daqui.
 */

export interface LinhaOrcamento {
	readonly markupPct: number;
	readonly preco: number;
	/** Quanto sobra por peça nesse markup. */
	readonly ganho: number;
	/** O markup que estava destacado na tabela. */
	readonly sugerido: boolean;
	readonly abaixoDoMinimo: boolean;
}

/**
 * A matéria-prima com que o preço foi fechado.
 *
 * Entra na mensagem porque a mensagem é o que SOBREVIVE ao cálculo: a
 * calculadora esquece tudo, e duas semanas depois ninguém sabe se "R$ 5,12"
 * era PLA a R$ 105/kg ou PETG a R$ 140/kg. Sem isso, o número não dá para
 * refazer nem para contestar.
 */
export interface MateriaDoOrcamento {
	readonly nome: string;
	readonly precoPorUnidade: number;
	/** A unidade de compra: kg, litro, metro, unidade. */
	readonly unidade: string;
	/**
	 * Quanto dela vai no lote, na unidade de quem pesa (g, ml).
	 *
	 * Só aparece na mensagem quando há MAIS de uma matéria-prima: com uma só,
	 * o peso do cabeçalho já é o dela. Com duas, "PLA e PETG, 200 g" não diz
	 * quanto de cada — e é isso que separa um custo do outro.
	 */
	readonly quantidade?: number;
	readonly sufixo?: string;
}

/**
 * Quanto o lote pesa, já na unidade de quem pesa (g, ml, m, un).
 *
 * Fica FORA da matéria-prima de propósito: o peso é o que o fatiador disse
 * desta impressão, e aparece mesmo quando ninguém escolheu material. Junto
 * com a quantidade e o tempo, é o que permite refazer a conta — e o que
 * responde "cabe no rolo que sobrou?" sem reabrir a calculadora.
 */
export interface PesoDoOrcamento {
	readonly quantidade: number;
	readonly sufixo: string;
}

/** O que entra na peça e não sai da impressora: argola, embalagem, tag. */
export interface ComponenteDoOrcamento {
	readonly nome: string;
	readonly quantidadePorPeca: number;
	readonly custoUnitario: number;
}

export interface Orcamento {
	readonly nome: string;
	readonly canal: string;
	readonly quantidade: number;
	readonly custoUnit: number;
	readonly horasMaquina: number;
	/** Em que impressora o tempo foi precificado, quando a tela diz. */
	readonly impressora: string | null;
	readonly minimo: Piso;
	readonly linhas: readonly LinhaOrcamento[];
	readonly peso: PesoDoOrcamento | null;
	readonly materias: readonly MateriaDoOrcamento[];
	readonly componentes: readonly ComponenteDoOrcamento[];
}

export interface EntradaOrcamento {
	readonly custo: ResultadoCusto;
	readonly canal: Canal;
	readonly markups: readonly number[];
	readonly markupSugerido: number;
	readonly piso: Piso;
	readonly quantidade: number;
	/** O que a pessoa vai reconhecer na conversa. */
	readonly nome: string;
	/** Quanto o lote pesa, do jeito que a tela mostra. */
	readonly peso?: PesoDoOrcamento | null;
	/**
	 * O nome da impressora escolhida na calculadora.
	 *
	 * Entra pela mesma razão da matéria-prima: energia e depreciação são por
	 * hora DAQUELA máquina, e o mesmo tempo custa outro valor em outra. Sem o
	 * nome, "R$ 0,86" não diz se a conta foi feita na impressora certa.
	 */
	readonly impressora?: string | null;
	/**
	 * Com que matéria-prima o preço foi fechado — uma por material, quando as
	 * placas usam materiais diferentes.
	 */
	readonly materias?: readonly MateriaDoOrcamento[];
	/** Os componentes que entraram na conta. */
	readonly componentes?: readonly ComponenteDoOrcamento[];
}

/**
 * Monta o orçamento de um canal só.
 *
 * A tabela da tela mostra todos os canais lado a lado porque ali o assunto é
 * comparar. Aqui o assunto é decidir um preço, e cinco colunas numa mensagem
 * de WhatsApp não se lê no celular.
 */
export function montarOrcamento(e: EntradaOrcamento): Orcamento {
	/**
	 * O preço vai arredondado em CENTAVOS, e não com a fração que a conta
	 * produz.
	 *
	 * Não é cosmético: quem recebe a mensagem lê "R$ 5,12" e multiplica por
	 * 11. Com o valor cheio (5,1232…) o total do lote dava R$ 56,36 e a conta
	 * de cabeça dava R$ 56,32 — quatro centavos que fazem a pessoa desconfiar
	 * da mensagem inteira. E a de cabeça é a certa: não se cobra fração de
	 * centavo por peça.
	 */
	const linhas = e.markups.map(pct => {
		const p = precoPorPeca(e.custo, pct);
		const noCanal = precoNoCanal(p.preco, e.canal);
		return {
			markupPct: pct,
			preco: arredondar(noCanal.preco, 2),
			ganho: arredondar(p.ganho, 2),
			sugerido: pct === e.markupSugerido,
			abaixoDoMinimo: abaixoDoPiso(p.preco, e.piso),
		};
	});

	return {
		nome: e.nome.trim() || "Orçamento",
		canal: e.canal.nome,
		quantidade: Math.max(1, Math.round(e.quantidade)),
		custoUnit: e.custo.unidade.total,
		horasMaquina: e.custo.horasMaquina,
		impressora: e.impressora?.trim() || null,
		minimo: e.piso,
		linhas,
		// Peso zerado é placa ainda não preenchida, não uma peça que não pesa.
		peso: e.peso && e.peso.quantidade > 0 ? e.peso : null,
		materias: materiasQueContam(e.materias ?? []),
		/*
		 * Linha em branco na tela não é componente: ela existe porque alguém
		 * clicou em "adicionar" e ainda não preencheu, e listá-la na mensagem
		 * faria a conversa discutir um item que não custa nada.
		 */
		componentes: (e.componentes ?? []).filter(
			c => c.quantidadePorPeca > 0 && c.custoUnitario > 0
		),
	};
}

/**
 * Com várias matérias-primas, a que ficou com zero é placa ainda não
 * preenchida — a mesma regra do peso — e não entra.
 *
 * Com uma só, ou quando nenhuma tem peso ainda, a lista fica como veio: o
 * material escolhido diz a que preço a conta foi feita mesmo antes de alguém
 * digitar o peso, que é o que a mensagem sempre fez.
 */
function materiasQueContam(lista: readonly MateriaDoOrcamento[]): readonly MateriaDoOrcamento[] {
	if (lista.length <= 1) return lista;
	const comPeso = lista.filter(m => m.quantidade === undefined || m.quantidade > 0);
	return comPeso.length > 0 ? comPeso : lista;
}

/* ----------------------------------------------------------- formatação --- */

/**
 * O texto pronto para colar no WhatsApp.
 *
 * `*asterisco*` é negrito lá dentro; nada de markdown além disso, porque o
 * resto aparece literal. Sem tabela, sem alinhamento por espaço: a fonte do
 * WhatsApp é proporcional e qualquer coluna montada com espaços entorta.
 *
 * O custo e o ganho entram porque esta mensagem é entre os dois donos — é com
 * eles que se decide até onde dá para baixar numa negociação. Não é a
 * mensagem que vai para o cliente.
 */
/**
 * Com que material e a que preço.
 *
 * Com um só, o quanto fica no cabeçalho, com o peso. Com vários, cada linha
 * leva o seu — é a única forma de refazer a conta: 120 g a R$ 105/kg mais
 * 80 g a R$ 140/kg não sai do peso total.
 */
function linhaMateria(m: MateriaDoOrcamento, comQuantidade: boolean): string {
	const nome = m.nome.trim() || "Matéria-prima";
	const quanto =
		comQuantidade && m.quantidade !== undefined
			? ` ${num(m.quantidade)}${m.sufixo ? ` ${m.sufixo}` : ""}`
			: "";
	return `${nome}${quanto} · ${brl(m.precoPorUnidade)}/${m.unidade}`;
}

/**
 * Os componentes, um a um — não só o total.
 *
 * O total sozinho não responde a pergunta que se faz olhando o preço: "a
 * argola está aí dentro?". Com os nomes, a conferência é de relance; sem
 * eles, é abrir a calculadora de novo.
 */
function linhaComponentes(lista: readonly ComponenteDoOrcamento[]): string {
	const itens = lista.map(c => {
		const nome = c.nome.trim() || "item";
		const vezes = c.quantidadePorPeca === 1 ? "" : `${num(c.quantidadePorPeca)}× `;
		return `${nome} ${vezes}${brl(c.custoUnitario)}`;
	});
	const total = lista.reduce(
		(soma, c) => soma + c.quantidadePorPeca * c.custoUnitario,
		0
	);
	return `Componentes: ${itens.join(" · ")} — ${brl(total)} por peça`;
}

export function mensagemWhatsApp(o: Orcamento): string {
	/*
	 * Quantidade, peso e tempo — a impressão em três números, antes do
	 * dinheiro. São eles que respondem o que vem logo depois do preço:
	 * "cabe no rolo que sobrou?" e "quando a impressora fica livre?".
	 *
	 * O "no lote" só entra quando há lote: com uma peça só não há o que
	 * confundir, e com onze há — "70 g" sozinho ao lado de "11 peças" se
	 * lê como 70 g CADA, que é dez vezes o rolo.
	 *
	 * A impressora vai colada no tempo ("4h33 na Kobra X"), porque é do tempo
	 * que ela muda o custo: energia e depreciação são por hora da máquina.
	 * Sem tempo, ela não entrou na conta, e não aparece.
	 */
	const cabecalho = [
		`*${o.nome}*`,
		[
			o.quantidade > 1 ? `${o.quantidade} peças` : "1 peça",
			o.peso
				? `${num(o.peso.quantidade)} ${o.peso.sufixo}${o.quantidade > 1 ? " no lote" : ""}`
				: null,
			o.horasMaquina > 0
				? `${tempo(o.horasMaquina)} ${o.impressora ? `na ${o.impressora}` : "de impressora"}`
				: null,
			`custo ${brl(o.custoUnit)} cada`,
		]
			.filter(Boolean)
			.join(" · "),
	];

	// As duas linhas dizem COMO o custo foi montado, então ficam coladas nele.
	const variasMaterias = o.materias.length > 1;
	for (const m of o.materias) cabecalho.push(linhaMateria(m, variasMaterias));
	if (o.componentes.length > 0) cabecalho.push(linhaComponentes(o.componentes));

	const linhas = o.linhas.map(l => {
		const marca = l.sugerido ? " ← o nosso" : l.abaixoDoMinimo ? " (abaixo do mínimo)" : "";
		return `• ${pct(l.markupPct)} — ${brl(l.preco)} (ganha ${brl(l.ganho)})${marca}`;
	});

	const rodape = [`Não fechar abaixo de ${brl(o.minimo.preco)} (${pct(o.minimo.markupPct)}).`];

	// O total do lote só aparece quando há lote: "o lote de 1 peça" é ruído.
	const sugerida = o.linhas.find(l => l.sugerido);
	if (o.quantidade > 1 && sugerida) {
		rodape.push(
			`O lote de ${o.quantidade} a ${pct(sugerida.markupPct)}: ${brl(sugerida.preco * o.quantidade)}.`,
		);
	}

	return [
		cabecalho.join("\n"),
		"",
		`*Preço por peça — ${o.canal}*`,
		linhas.join("\n"),
		"",
		rodape.join("\n"),
	].join("\n");
}
