import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
	consultaDeMencao,
	dividirMencoes,
	extrairMencoes,
	filtrarPessoas,
	inserirMencao,
	nomeDaPessoa,
	type Pessoa,
} from "@/modules/aviso/mencao";
import {
	avisoDeMencao,
	avisoDeResponsavel,
	destinatarios,
	quandoFoi,
	trechoDoComentario,
	urlDoCard,
} from "@/modules/aviso/aviso";
import {
	chaveParaBytes,
	ehIOS,
	nomeDoAparelho,
	situacaoDoAparelho,
	type FatosDoAparelho,
} from "@/modules/aviso/aparelho";

const KLAYVER: Pessoa = { id: "u-klayver", nome: "klayver" };
const ANA: Pessoa = { id: "u-ana", nome: "ana" };
const ANA_PAULA: Pessoa = { id: "u-ana-paula", nome: "ana.paula" };
const JULIANA: Pessoa = { id: "u-juliana", nome: "juliana" };
const EQUIPE = [KLAYVER, ANA, ANA_PAULA, JULIANA];

describe("o nome da pessoa", () => {
	test("é o começo do e-mail, como no campo de responsável", () => {
		assert.equal(nomeDaPessoa("klayver@exemplo.com"), "klayver");
	});

	test("sem e-mail, ainda tem nome", () => {
		assert.equal(nomeDaPessoa(null), "alguém");
		assert.equal(nomeDaPessoa("  "), "alguém");
	});
});

describe("enquanto se digita o @", () => {
	test("o que vem depois do @ é a consulta", () => {
		assert.equal(consultaDeMencao("olha isso @kla"), "kla");
		assert.equal(consultaDeMencao("@"), "");
		assert.equal(consultaDeMencao("(@ana"), "ana");
	});

	/** Abrir a lista no meio de um endereço atrapalharia quem escreve. */
	test("@ de e-mail não é marcação", () => {
		assert.equal(consultaDeMencao("manda para ana@gm"), null);
	});

	test("depois de um espaço a marcação acabou", () => {
		assert.equal(consultaDeMencao("@ana olha"), null);
		assert.equal(consultaDeMencao("sem arroba"), null);
	});

	test("quem começa com o digitado vem antes de quem só contém", () => {
		assert.deepEqual(
			filtrarPessoas(EQUIPE, "an").map(p => p.nome),
			["ana", "ana.paula", "juliana"]
		);
	});

	test("sem caixa e sem acento", () => {
		const comAcento: Pessoa = { id: "u-joao", nome: "joão" };
		assert.deepEqual(filtrarPessoas([comAcento], "JOAO"), [comAcento]);
	});

	test("consulta vazia lista a equipe, até o limite", () => {
		assert.equal(filtrarPessoas(EQUIPE, "").length, 4);
		assert.equal(filtrarPessoas(EQUIPE, "", 2).length, 2);
	});

	test("escolher troca o @ digitado pelo nome, com espaço depois", () => {
		const r = inserirMencao("olha @kla", 9, "klayver");
		assert.equal(r.texto, "olha @klayver ");
		assert.equal(r.cursor, r.texto.length);
	});

	test("no meio do texto, o resto da palavra sai junto e o espaço não dobra", () => {
		const texto = "olha @kla isso";
		const r = inserirMencao(texto, 9, "klayver");
		assert.equal(r.texto, "olha @klayver isso");
		assert.equal(r.texto.slice(r.cursor), "isso");

		const meio = inserirMencao("@klayer fim", 4, "klayver");
		assert.equal(meio.texto, "@klayver fim");
	});

	test("fora de uma marcação, nada muda", () => {
		assert.deepEqual(inserirMencao("sem arroba", 4, "ana"), {
			texto: "sem arroba",
			cursor: 4,
		});
	});
});

describe("quem foi marcado", () => {
	test("acha as pessoas do texto, sem repetir, na ordem", () => {
		assert.deepEqual(
			extrairMencoes("@juliana e @klayver, e de novo @juliana", EQUIPE),
			["u-juliana", "u-klayver"]
		);
	});

	test("nome mais comprido primeiro: @ana.paula não avisa a Ana", () => {
		assert.deepEqual(extrairMencoes("fala com @ana.paula", EQUIPE), ["u-ana-paula"]);
	});

	test("ponto final depois do nome é pontuação", () => {
		assert.deepEqual(extrairMencoes("pergunta para a @ana.", EQUIPE), ["u-ana"]);
		assert.deepEqual(extrairMencoes("@ana, @klayver!", EQUIPE), ["u-ana", "u-klayver"]);
	});

	test("nome que continua não é a pessoa", () => {
		assert.deepEqual(extrairMencoes("@anabela chegou", EQUIPE), []);
		assert.deepEqual(extrairMencoes("@ana.silva chegou", EQUIPE), []);
	});

	test("e-mail no texto não marca ninguém", () => {
		assert.deepEqual(extrairMencoes("escreve para klayver@ana.com", EQUIPE), []);
	});

	test("@ de quem não é da equipe continua texto", () => {
		assert.deepEqual(extrairMencoes("até @sábado", EQUIPE), []);
		assert.deepEqual(dividirMencoes("até @sábado", EQUIPE), [
			{ tipo: "texto", valor: "até @sábado" },
		]);
	});

	test("sem caixa: @Klayver é o klayver", () => {
		assert.deepEqual(extrairMencoes("@Klayver", EQUIPE), ["u-klayver"]);
	});

	test("divide o texto em pedaços para destacar a marcação", () => {
		assert.deepEqual(dividirMencoes("oi @ana, tudo?", EQUIPE), [
			{ tipo: "texto", valor: "oi " },
			{ tipo: "mencao", valor: "@ana", ids: ["u-ana"] },
			{ tipo: "texto", valor: ", tudo?" },
		]);
	});

	test("texto vazio não vira pedaço", () => {
		assert.deepEqual(dividirMencoes("", EQUIPE), []);
	});
});

describe("quem recebe o aviso", () => {
	test("nunca quem fez a ação", () => {
		assert.deepEqual(
			destinatarios({ autorId: "u-ana", candidatos: ["u-ana", "u-klayver"], pessoas: EQUIPE }),
			["u-klayver"]
		);
	});

	test("só quem é do workspace, sem repetir e sem vazio", () => {
		assert.deepEqual(
			destinatarios({
				autorId: "u-ana",
				candidatos: ["u-estranho", "u-klayver", null, "u-klayver", undefined],
				pessoas: EQUIPE,
			}),
			["u-klayver"]
		);
	});
});

describe("o texto do aviso", () => {
	const CARD = { pedidoId: "p-1", numero: "PED-2026-0042", titulo: "Lembrancinhas de batizado" };

	test("menção diz quem, em que card, e o começo do comentário", () => {
		const a = avisoDeMencao({ autor: "klayver", card: CARD, texto: "@ana a placa **descolou**" });
		assert.equal(a.titulo, "klayver marcou você em PED-2026-0042");
		assert.equal(a.corpo, "Lembrancinhas de batizado: “@ana a placa descolou”");
		assert.equal(a.url, "/producao/p-1");
	});

	test("card sem título fica só com a citação", () => {
		const a = avisoDeMencao({ autor: "ana", card: { ...CARD, titulo: "  " }, texto: "olha" });
		assert.equal(a.corpo, "“olha”");
	});

	test("responsável diz quem passou e qual card", () => {
		const a = avisoDeResponsavel({ autor: "ana", card: CARD });
		assert.equal(a.titulo, "ana passou um card para você");
		assert.equal(a.corpo, "PED-2026-0042 · Lembrancinhas de batizado");
		assert.equal(avisoDeResponsavel({ autor: "ana", card: { ...CARD, titulo: null } }).corpo, "PED-2026-0042");
	});

	test("o link é sempre um caminho do próprio sistema", () => {
		assert.ok(urlDoCard("abc").startsWith("/") && !urlDoCard("abc").startsWith("//"));
	});
});

describe("o começo do comentário", () => {
	test("tira o Markdown que a notificação mostraria cru", () => {
		assert.equal(
			trechoDoComentario("# Atenção\n- **urgente**: ver [o arquivo](https://x.com)\n- [x] feito"),
			"Atenção urgente: ver o arquivo feito"
		);
	});

	test("bloco de código some", () => {
		assert.equal(trechoDoComentario("antes ```\nG28\n``` depois"), "antes depois");
	});

	test("corta numa palavra inteira, com reticências", () => {
		const t = trechoDoComentario("a ".repeat(10) + "palavracomprida ".repeat(10), 40);
		assert.ok(t.endsWith("…"), t);
		assert.ok(t.length <= 41, t);
		assert.ok(!t.includes("palavracompr…"), t);
	});

	test("texto curto fica inteiro", () => {
		assert.equal(trechoDoComentario("  curto  "), "curto");
	});
});

describe("o aparelho", () => {
	const PRONTO: FatosDoAparelho = {
		temChave: true,
		temServiceWorker: true,
		temPush: true,
		temNotificacao: true,
		ehIOS: false,
		instalado: false,
		registrado: true,
		permissao: "default",
		inscrito: false,
	};

	test("pronto para ligar, e ligado depois de aceitar", () => {
		assert.equal(situacaoDoAparelho(PRONTO), "desligado");
		assert.equal(
			situacaoDoAparelho({ ...PRONTO, permissao: "granted", inscrito: true }),
			"ligado"
		);
	});

	test("permitido mas sem inscrição ainda está desligado", () => {
		assert.equal(situacaoDoAparelho({ ...PRONTO, permissao: "granted" }), "desligado");
	});

	/** Fora da Tela de Início o push nem existe no iPhone — mas dá para conseguir. */
	test("iPhone numa aba do Safari pede para instalar, não diz que não dá", () => {
		assert.equal(
			situacaoDoAparelho({ ...PRONTO, ehIOS: true, temPush: false }),
			"instalar-no-iphone"
		);
		assert.equal(situacaoDoAparelho({ ...PRONTO, ehIOS: true, instalado: true }), "desligado");
	});

	test("recusado fica recusado", () => {
		assert.equal(situacaoDoAparelho({ ...PRONTO, permissao: "denied" }), "bloqueado");
	});

	test("sem service worker registrado, é o ambiente de desenvolvimento", () => {
		assert.equal(situacaoDoAparelho({ ...PRONTO, registrado: false }), "so-no-site-publicado");
	});

	test("sem a chave do site, nenhum aparelho recebe — nem vale instalar", () => {
		assert.equal(
			situacaoDoAparelho({ ...PRONTO, temChave: false, ehIOS: true }),
			"sem-chave"
		);
	});

	test("navegador sem push", () => {
		assert.equal(situacaoDoAparelho({ ...PRONTO, temPush: false }), "sem-suporte");
	});

	test("iPad com iPadOS se apresenta como Mac", () => {
		const ipad = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15";
		assert.equal(ehIOS(ipad, 5), true);
		assert.equal(ehIOS(ipad, 0), false);
		assert.equal(ehIOS("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X)"), true);
	});

	test("nome do aparelho para reconhecer depois", () => {
		assert.equal(
			nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36"),
			"Chrome no Windows"
		);
		assert.equal(
			nomeDoAparelho("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0"),
			"Edge no Windows"
		);
		assert.equal(
			nomeDoAparelho("Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1"),
			"Safari no iPhone"
		);
		assert.equal(
			nomeDoAparelho("Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36"),
			"Chrome no Android"
		);
		assert.equal(nomeDoAparelho(""), "Navegador");
	});

	test("a chave VAPID vira os bytes que o navegador pede", () => {
		assert.deepEqual([...chaveParaBytes("AQID_-8")], [1, 2, 3, 255, 239]);
	});
});

describe("há quanto tempo", () => {
	const AGORA = new Date("2026-12-10T15:00:00Z");
	const antes = (min: number) => new Date(AGORA.getTime() - min * 60_000).toISOString();

	test("do jeito que se fala", () => {
		assert.equal(quandoFoi(antes(0), AGORA), "agora");
		assert.equal(quandoFoi(antes(5), AGORA), "há 5 min");
		assert.equal(quandoFoi(antes(59), AGORA), "há 59 min");
		assert.equal(quandoFoi(antes(60 * 3), AGORA), "há 3 h");
		assert.equal(quandoFoi(antes(60 * 24 + 10), AGORA), "ontem");
		assert.equal(quandoFoi(antes(60 * 24 * 4), AGORA), "há 4 dias");
	});

	test("depois de uma semana, a data", () => {
		assert.match(quandoFoi(antes(60 * 24 * 10), AGORA), /^\d{2}\/\d{2}$/);
	});

	test("data inválida não vira texto quebrado", () => {
		assert.equal(quandoFoi("não é data", AGORA), "");
	});
});
