/**
 * A bolinha que voa do botão até a sacola do topo.
 *
 * É o caminho que o item faz: o toque acontece no cartão, mas o que foi
 * escolhido mora lá em cima, e ver a bolinha chegar ensina onde está a
 * sacola. O topo é fixo (`.lj-topo` é sticky), então a sacola está sempre à
 * vista; mesmo assim, sem alvo visível não há voo.
 *
 * Feito com a Web Animations API e só `transform` e `opacity`, como toda
 * animação do site. São duas camadas: a de fora anda na horizontal em ritmo
 * constante e a de dentro sobe desacelerando, e a soma das duas é um arco,
 * sem calcular curva nenhuma. Quem pede menos movimento não vê o voo: o
 * botão e o número da sacola já dizem que entrou.
 */
const DURACAO = 460;

function visivel(e: HTMLElement): boolean {
	const r = e.getBoundingClientRect();
	return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
}

export function voarParaSacola(origem: HTMLElement) {
	if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
	const alvo = [...document.querySelectorAll<HTMLElement>("[data-sacola]")].find(visivel);
	if (!alvo || typeof origem.animate !== "function") return;

	const de = origem.getBoundingClientRect();
	const para = alvo.getBoundingClientRect();
	const dx = para.left + para.width / 2 - (de.left + de.width / 2);
	const dy = para.top + para.height / 2 - (de.top + de.height / 2);

	// Dentro do `.loja`, para a bolinha herdar a cor de compra do tema.
	const casa = origem.closest<HTMLElement>(".loja") ?? document.body;
	const fora = document.createElement("span");
	fora.className = "lj-voo";
	fora.setAttribute("aria-hidden", "true");
	fora.style.left = `${de.left + de.width / 2}px`;
	fora.style.top = `${de.top + de.height / 2}px`;
	const bola = document.createElement("span");
	bola.className = "lj-voo-bola";
	fora.appendChild(bola);
	casa.appendChild(fora);

	fora.animate([{ transform: "translateX(0)" }, { transform: `translateX(${dx}px)` }], {
		duration: DURACAO,
		easing: "linear",
	});
	const voo = bola.animate(
		[
			{ transform: "translateY(0) scale(1)", opacity: 1 },
			{ transform: `translateY(${dy}px) scale(0.5)`, opacity: 0.8 },
		],
		{ duration: DURACAO, easing: "cubic-bezier(0.2, 0.75, 0.35, 1)" },
	);

	const chegou = () => {
		fora.remove();
		alvo.animate(
			[{ transform: "scale(1)" }, { transform: "scale(1.22)" }, { transform: "scale(1)" }],
			{ duration: 320, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" },
		);
	};
	voo.onfinish = chegou;
	voo.oncancel = () => fora.remove();
}
