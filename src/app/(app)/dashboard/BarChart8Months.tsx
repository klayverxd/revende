"use client";

import {
	BarChart,
	Bar,
	CartesianGrid,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { fmtBRL } from "@/lib/format";

export interface MonthBar {
	mes: string;
	receita: number;
}

interface Props {
	readonly data: MonthBar[];
}

/**
 * Recharts pinta por atributo SVG e não lê classe do Tailwind, então aqui o
 * hex no código é a forma certa de usar os tokens: azul da marca na série,
 * cinzas neutros na malha e nos eixos.
 */
const COR_SERIE = "#1e56d6";
const COR_MALHA = "#e5e5e5";
const COR_EIXO = "#d4d4d4";
const COR_ROTULO = "#737373";

function fmtYAxis(v: number) {
	if (v >= 1000) {
		const k = v / 1000;
		return `R$\u00a0${Number.isInteger(k) ? k : k.toFixed(1)}k`;
	}
	return `R$\u00a0${v}`;
}

export default function BarChart8Months({ data }: Props) {
	return (
		<div className="h-72 w-full">
			<ResponsiveContainer width="100%" height="100%">
				<BarChart data={data} margin={{ left: 4, right: 8, top: 8, bottom: 0 }}>
					<CartesianGrid strokeDasharray="3 3" stroke={COR_MALHA} />
					<XAxis
						dataKey="mes"
						stroke={COR_EIXO}
						tickLine={false}
						axisLine={false}
						tick={{ fontSize: 12, fill: COR_ROTULO }}
					/>
					<YAxis
						stroke={COR_EIXO}
						tickLine={false}
						axisLine={false}
						allowDecimals={false}
						width={72}
						tick={{ fontSize: 12, fill: COR_ROTULO }}
						tickFormatter={fmtYAxis}
					/>
					<Tooltip formatter={v => [fmtBRL(Number(v ?? 0)), "Receita"]} />
					<Bar dataKey="receita" fill={COR_SERIE} radius={[6, 6, 0, 0]} />
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}
