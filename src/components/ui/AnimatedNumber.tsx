"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

interface AnimatedNumberProps {
	value: number;
	/** Precisa ser estável (função de módulo, não arrow criada no render). */
	format: (value: number) => string;
	className?: string;
}

/**
 * Número que corre até o valor novo quando muda — o custo da calculadora
 * acompanhando o que se digita. Com movimento reduzido, troca na hora.
 */
export default function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
	const atual = useMotionValue(value);
	const texto = useTransform(atual, format);
	const reduzir = useReducedMotion();

	useEffect(() => {
		if (reduzir) {
			atual.set(value);
			return;
		}
		const controle = animate(atual, value, { duration: 0.25, ease: [0.16, 1, 0.3, 1] });
		return () => controle.stop();
	}, [value, reduzir, atual]);

	return <motion.span className={className}>{texto}</motion.span>;
}
