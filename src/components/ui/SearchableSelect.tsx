"use client";

import Combobox, { type ComboboxOption } from "./Combobox";

export type SearchableSelectOption = ComboboxOption;

interface SearchableSelectProps {
	label?: string;
	required?: boolean;
	error?: string;
	placeholder?: string;
	searchPlaceholder?: string;
	options: SearchableSelectOption[];
	value: string;
	onChange: (value: string) => void;
	dropUp?: boolean;
}

/**
 * Nome antigo do `Combobox`, mantido porque dezenas de telas importam por ele.
 * Migre os usos para `Combobox` quando tocar em cada tela; aqui não há mais
 * nada além do repasse.
 */
export default function SearchableSelect(props: Readonly<SearchableSelectProps>) {
	return <Combobox {...props} />;
}
