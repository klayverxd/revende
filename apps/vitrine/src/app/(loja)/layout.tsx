import { Hanken_Grotesk, Kanit } from "next/font/google";
import { AvisoTopo } from "@/componentes/loja/aviso-topo";
import { Cabecalho } from "@/componentes/loja/cabecalho";
import { GuardaDasFormas } from "@/componentes/loja/formas-guarda";
import { ImaDasFormas } from "@/componentes/loja/ima";
import {
	AvisoCarrinho,
	BarraCarrinho,
	CarrinhoProvider,
	GavetaCarrinho,
} from "@/componentes/loja/carrinho";
import { Neve } from "@/componentes/loja/neve";
import { Pagina } from "@/componentes/loja/pagina";
import { Rodape } from "@/componentes/loja/rodape";
import { TemaNoCliente } from "@/componentes/loja/tema-cliente";
import { JANELAS, TEMAS } from "@/dados/tema";
import "../loja.css";

/**
 * A casca da loja. Fica num grupo de rota `(loja)` para não cair sobre
 * `/amostras`, que são oito identidades diferentes e não podem herdar esta.
 *
 * TIPOGRAFIA — a fonte da marca manda.
 *
 *   KANIT nos títulos, na assinatura, no nome do produto e no preço. É a
 *   fonte do logotipo da Imprimimos, e trazê-la para o site é o que faz a
 *   página e a marca falarem a mesma língua. Geométrica e levemente
 *   condensada: cabe mais nome de produto por linha no celular, e nos
 *   tamanhos grandes tem a precisão que a serifa macia não tinha.
 *
 *   Hanken Grotesk no corpo — grotesca humanista, muito legível a 16px num
 *   celular. É a disciplina da Minimalista: some, para a peça aparecer.
 *
 * SAIU A FRAUNCES. Ela era a contribuição da Orgânica na tipografia: serifa
 * variável com os eixos SOFT e WONK abertos, de propósito mole e torta. Com
 * o pedido de um ar mais premium e menos arredondado, ela virou a peça que
 * puxava para o outro lado — e, ao lado da Kanit, seria uma terceira família
 * num site que carrega no 4G. A mão do casal continua no desenho das peças e
 * nas silhuetas das capas, que é onde ela sempre esteve de verdade.
 *
 * Dois pesos, não mais: 500 nos títulos (a hierarquia aqui se faz por tamanho
 * e espaço) e 700 na assinatura e no preço, os dois lugares onde a marca
 * precisa bater o pé. Cada peso é um arquivo a mais para baixar no 4G.
 */
const display = Kanit({
	subsets: ["latin"],
	weight: ["500", "700"],
	variable: "--fonte-display",
	display: "swap",
});

const corpo = Hanken_Grotesk({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--fonte-corpo",
	display: "swap",
});

/**
 * Veste a pele da época ANTES da primeira pintura.
 *
 * O site é estático — 43 páginas geradas no build — e um tema decidido no
 * servidor congelaria a data da compilação: em dezembro o site continuaria
 * azul até alguém publicar de novo. Um `useEffect` resolveria, mas piscaria
 * azul antes de virar verde.
 *
 * Daí o script síncrono, como o do tema escuro do sistema. As janelas vêm
 * serializadas de `@/dados/tema`, para a regra do calendário viver num lugar
 * só e ser testável.
 *
 * `?tema=natal` pré-visualiza a pele fora de época, e aceita só o que é tema
 * de verdade — o resto da URL nunca vira atributo. Falha em silêncio: sem
 * JavaScript, fica o azul da marca, que é o tema do ano todo.
 *
 * O MESMO script liga o movimento, com `data-anim`. É o interruptor do
 * estado escondido dos blocos que entram ao rolar: escrito aqui, antes da
 * primeira pintura, não há pisca-pisca; e sem JavaScript ele nunca é
 * escrito, então a página aparece inteira em vez de ficar invisível
 * esperando um script que não veio.
 */
const APLICAR_TEMA = `try{
var T=${JSON.stringify(TEMAS)},J=${JSON.stringify(JANELAS)};
var p=new URLSearchParams(location.search).get("tema");
var t=T.indexOf(p)>=0?p:null;
if(!t){var d=new Date(),h=(d.getMonth()+1)*100+d.getDate();t="neutro";
for(var i=0;i<J.length;i++){var a=J[i].de,b=J[i].ate;
if(a<=b?(h>=a&&h<=b):(h>=a||h<=b)){t=J[i].tema;break}}}
var n=document.currentScript.parentElement;n.dataset.tema=t;n.dataset.anim="1"}catch(e){}`;

export default function LayoutLoja({ children }: { children: React.ReactNode }) {
	return (
		<div
			className={`loja ${display.variable} ${corpo.variable}`}
			data-tema="neutro"
			suppressHydrationWarning
		>
			<script dangerouslySetInnerHTML={{ __html: APLICAR_TEMA }} />
			<TemaNoCliente />
			<CarrinhoProvider>
				<AvisoTopo />
				<Cabecalho />
				<Pagina>{children}</Pagina>
				<Rodape />
				<ImaDasFormas />
				<GuardaDasFormas />
				<Neve />
				<BarraCarrinho />
				<GavetaCarrinho />
				<AvisoCarrinho />
			</CarrinhoProvider>
		</div>
	);
}
