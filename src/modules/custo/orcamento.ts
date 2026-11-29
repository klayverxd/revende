import { arredondar } from "@/lib/format";
import { precoPorPeca, type ResultadoCusto } from "./calcular";
import { abaixoDoPiso, precoNoCanal, type Canal, type Piso } from "./preco";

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

export interface Orcamento {
	readonly nome: string;
	readonly canal: string;
	readonly quantidade: number;
	readonly custoUnit: number;
	readonly horasMaquina: number;
	readonly minimo: Piso;
	readonly linhas: readonly LinhaOrcamento[];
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
		minimo: e.piso,
		linhas,
	};
}

/* ----------------------------------------------------------- formatação --- */

/**
 * Dinheiro e números são formatados AQUI, não em `@/lib/format`.
 *
 * Parece duplicação e não é: `fmtBRL` existe para a tela, e um dia pode ganhar
 * um espaço fino, um cifrão alinhado ou qualquer coisa que faça sentido em
 * HTML. Esta string vai para dentro do WhatsApp, onde caractere invisível
 * vira quadradinho no celular de alguém. São dois destinos diferentes, e
 * amarrar um ao outro faria a mensagem quebrar por um ajuste de layout.
 */
function brl(v: number): string {
	const n = Math.abs(v).toFixed(2).replace(".", ",");
	const [inteiro, centavos] = n.split(",");
	const comPonto = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	return `${v < 0 ? "-" : ""}R$ ${comPonto},${centavos}`;
}

function pct(v: number): string {
	const arredondado = Math.round(v * 10) / 10;
	return `${String(arredondado).replace(".", ",")}%`;
}

function tempo(horas: number): string {
	const total = Math.round(horas * 60);
	const h = Math.floor(total / 60);
	const m = total % 60;
	if (h === 0) return `${m}min`;
	return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, "0")}`;
}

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
export function mensagemWhatsApp(o: Orcamento): string {
	const cabecalho = [
		`*${o.nome}*`,
		[
			o.quantidade > 1 ? `${o.quantidade} peças` : "1 peça",
			o.horasMaquina > 0 ? `${tempo(o.horasMaquina)} de impressora` : null,
			`custo ${brl(o.custoUnit)} cada`,
		]
			.filter(Boolean)
			.join(" · "),
	];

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
