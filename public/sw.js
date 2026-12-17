/**
 * Service worker do Imprimimos.
 *
 * Existe por um motivo concreto: contar a prateleira de uma loja parceira,
 * de pé, num porão com sinal ruim. Sem ele, perder a conexão no meio da
 * contagem derruba a página e leva junto o que foi contado.
 *
 * O que ele faz:
 *
 *  - guarda o esqueleto do app e serve a última versão vista quando a rede
 *    cai, para a tela de contagem continuar de pé;
 *  - revalida em segundo plano, para o app não congelar numa versão velha.
 *  - mostra os avisos (alguém marcou você, passou um card para você) e abre
 *    o card no toque — ver o fim do arquivo.
 *
 * O QUE ELE NÃO FAZ, de propósito: não guarda nem repete requisição que
 * escreve. Uma conferência reenviada sozinha, sem ninguém olhando, lançaria
 * venda em duplicidade e cobraria o parceiro duas vezes. A contagem é
 * guardada no navegador pela própria tela, e o envio é um ato do usuário,
 * quando o sinal volta.
 */

const VERSAO = "imprimimos-v2"; // v2: ícones da marca (2026-12-16)
const ESTATICOS = `${VERSAO}-estaticos`;
const PAGINAS = `${VERSAO}-paginas`;

/** O mínimo para a aba abrir sem rede. */
const ESSENCIAIS = ["/manifest.json", "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"];

self.addEventListener("install", event => {
	event.waitUntil(
		caches
			.open(ESTATICOS)
			.then(cache => cache.addAll(ESSENCIAIS))
			.then(() => self.skipWaiting())
			.catch(() => self.skipWaiting()),
	);
});

self.addEventListener("activate", event => {
	event.waitUntil(
		caches
			.keys()
			.then(nomes =>
				Promise.all(
					nomes.filter(n => !n.startsWith(VERSAO)).map(n => caches.delete(n)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

/** Nada de autenticação, API ou Supabase passa pelo cache. */
function podeGuardar(url) {
	return (
		url.origin === self.location.origin &&
		!url.pathname.startsWith("/api/") &&
		!url.pathname.startsWith("/auth/") &&
		!url.pathname.startsWith("/r/")
	);
}

self.addEventListener("fetch", event => {
	const { request } = event;

	// Só GET. POST é Server Action: nunca é guardado nem repetido.
	if (request.method !== "GET") return;

	const url = new URL(request.url);
	if (!podeGuardar(url)) return;

	// Navegação: rede primeiro, cache como rede de segurança.
	if (request.mode === "navigate") {
		event.respondWith(
			fetch(request)
				.then(resposta => {
					const copia = resposta.clone();
					caches.open(PAGINAS).then(c => c.put(request, copia)).catch(() => {});
					return resposta;
				})
				.catch(() =>
					caches
						.match(request)
						.then(
							cacheada =>
								cacheada ??
								new Response(
									"<!doctype html><meta charset=utf-8><title>Sem conexão</title>" +
										'<body style="font-family:system-ui;padding:2rem;line-height:1.5">' +
										"<h1>Sem conexão</h1><p>Esta página ainda não foi aberta neste aparelho. " +
										"Abra-a uma vez com internet para ela ficar disponível offline.</p>",
									{ headers: { "Content-Type": "text/html; charset=utf-8" } },
								),
						),
				),
		);
		return;
	}

	// Estáticos do Next: cache primeiro — o nome do arquivo já carrega o hash.
	if (url.pathname.startsWith("/_next/static/")) {
		event.respondWith(
			caches.match(request).then(
				cacheada =>
					cacheada ??
					fetch(request).then(resposta => {
						const copia = resposta.clone();
						caches.open(ESTATICOS).then(c => c.put(request, copia)).catch(() => {});
						return resposta;
					}),
			),
		);
	}
});

/*
 * ─── Avisos (migration 038) ─────────────────────────────────────────────
 *
 * O servidor manda { id, titulo, corpo, url } quando alguém marca a pessoa
 * num comentário ou passa um card para ela. Aqui o aviso vira notificação
 * do aparelho, e o toque abre o card — na aba do sistema que já estiver
 * aberta, se houver, em vez de empilhar abas.
 */

/** Só caminho do próprio sistema: o toque nunca leva para outro site. */
function caminhoSeguro(url) {
	return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : "/hoje";
}

self.addEventListener("push", event => {
	let dados = {};
	try {
		dados = event.data ? event.data.json() : {};
	} catch {
		dados = { titulo: event.data ? event.data.text() : "" };
	}

	const mostrar = self.registration.showNotification(dados.titulo || "Imprimimos 3D", {
		body: dados.corpo || "",
		icon: "/icon-192.png",
		// Um aviso por acontecimento: dois comentários seguidos são duas notícias.
		tag: dados.id || undefined,
		data: { url: caminhoSeguro(dados.url) },
	});

	// A aba aberta atualiza o número do sininho na hora.
	const contarAbas = self.clients
		.matchAll({ type: "window", includeUncontrolled: true })
		.then(abas => abas.forEach(aba => aba.postMessage({ tipo: "aviso" })));

	event.waitUntil(Promise.all([mostrar, contarAbas]));
});

self.addEventListener("notificationclick", event => {
	event.notification.close();
	const destino = new URL(
		caminhoSeguro(event.notification.data && event.notification.data.url),
		self.location.origin,
	).href;

	event.waitUntil(
		self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(abas => {
			const aba = abas.find(a => new URL(a.url).origin === self.location.origin);
			if (aba) {
				return aba
					.navigate(destino)
					.then(nova => (nova || aba).focus())
					.catch(() => self.clients.openWindow(destino));
			}
			return self.clients.openWindow(destino);
		}),
	);
});
