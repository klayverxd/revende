"use client";

import { useEffect } from "react";

/**
 * Registra o service worker.
 *
 * Só em produção: em desenvolvimento ele serviria do cache o bundle da
 * compilação anterior, e a tela pararia de refletir o que foi editado — o
 * tipo de bug que se persegue por uma hora achando que o código está errado.
 *
 * Falha em silêncio de propósito. Navegador sem suporte, aba anônima ou site
 * em HTTP perdem o offline e nada mais; derrubar o app por causa disso seria
 * trocar um recurso extra por uma tela em branco.
 */
export default function ServiceWorker() {
	useEffect(() => {
		if (process.env.NODE_ENV !== "production") return;
		if (!("serviceWorker" in navigator)) return;

		const registrar = () => {
			navigator.serviceWorker.register("/sw.js").catch(() => {
				/* sem offline, e só */
			});
		};

		// Depois do load: registrar durante o carregamento disputa banda com
		// a própria página.
		if (document.readyState === "complete") registrar();
		else {
			globalThis.addEventListener("load", registrar);
			return () => globalThis.removeEventListener("load", registrar);
		}
	}, []);

	return null;
}
