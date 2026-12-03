/**
 * Componentes do sistema, na identidade do template Oficina
 * (`.claude/skills/design-sistema/SKILL.md`).
 *
 * A calculadora é a implementação de referência: quando esta pasta e a skill
 * divergirem num detalhe concreto, siga a calculadora e registre a divergência
 * em `docs/design-decisoes.md`.
 */
export { default as AnimatedNumber } from "./AnimatedNumber";
export { default as Badge } from "./Badge";
export { default as BulkActionBar } from "./BulkActionBar";
export { default as Button } from "./Button";
export { buttonClasses, type ButtonSize, type ButtonVariant } from "./button-classes";
export { default as Card } from "./Card";
export { default as Chip } from "./Chip";
export { default as Combobox, type ComboboxOption } from "./Combobox";
export { default as DataTable, type ColunaTabela } from "./DataTable";
export { default as EditorMarkdown } from "./EditorMarkdown";
export { default as EmptyState } from "./EmptyState";
export { default as FotoUpload } from "./FotoUpload";
export { default as Input } from "./Input";
export { default as Markdown } from "./Markdown";
export { default as MigrationPendente } from "./MigrationPendente";
export { default as Modal, BotaoCancelar } from "./Modal";
export { default as PageHeading } from "./PageHeading";
export { default as RowActionsMenu } from "./RowActionsMenu";
export type { RowAction } from "./RowActionsMenu";
export { default as SearchableSelect } from "./SearchableSelect";
export type { SearchableSelectOption } from "./SearchableSelect";
export { default as SegmentedControl } from "./SegmentedControl";
export { default as Select, type SelectOption } from "./Select";
export { default as Stat } from "./Stat";
export { default as TabsNav, type AbaNav } from "./TabsNav";
export { ToastProvider, useToast } from "./Toast";
export { default as VisualizadorImagem, type ImagemVisualizavel } from "./VisualizadorImagem";
