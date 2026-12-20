/**
 * GERADO AUTOMATICAMENTE — não edite à mão.
 *
 * Fonte: supabase/migrations/*.sql, aplicadas num Postgres limpo.
 * Regenerar:  npm run db:types
 * Verificar:  npm run db:types:check   (usado no CI)
 *
 * 44 migrations · 59 tabelas · 7 enums
 */

export type Json =
	| string
	| number
	| boolean
	| null
	| { [key: string]: Json | undefined }
	| Json[];

export type Database = {
	public: {
		Tables: {
			acerto: {
				Row: {
					acerto_id: string;
					revendedor_id: string;
					envio_id: string | null;
					modelo_acerto: Database["public"]["Enums"]["modelo_acerto_enum"];
					comissao_calculada: number | null;
					valor_liquido: number | null;
					valor_a_receber: number | null;
					valor_repassado: number | null;
					status: Database["public"]["Enums"]["acerto_status_enum"];
					data_recebimento: string | null;
					observacao: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					data_conferencia: string | null;
					criado_por: string | null;
					conferencia_id: string | null;
					saldo_anterior: number;
					quem_recebe: string | null;
					valor_bruto: number | null;
				};
				Insert: {
					acerto_id?: string;
					revendedor_id: string;
					envio_id?: string | null;
					modelo_acerto: Database["public"]["Enums"]["modelo_acerto_enum"];
					comissao_calculada?: number | null;
					valor_liquido?: number | null;
					valor_a_receber?: number | null;
					valor_repassado?: number | null;
					status?: Database["public"]["Enums"]["acerto_status_enum"];
					data_recebimento?: string | null;
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					data_conferencia?: string | null;
					criado_por?: string | null;
					conferencia_id?: string | null;
					saldo_anterior?: number;
					quem_recebe?: string | null;
					valor_bruto?: number | null;
				};
				Update: {
					acerto_id?: string;
					revendedor_id?: string;
					envio_id?: string | null;
					modelo_acerto?: Database["public"]["Enums"]["modelo_acerto_enum"];
					comissao_calculada?: number | null;
					valor_liquido?: number | null;
					valor_a_receber?: number | null;
					valor_repassado?: number | null;
					status?: Database["public"]["Enums"]["acerto_status_enum"];
					data_recebimento?: string | null;
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					data_conferencia?: string | null;
					criado_por?: string | null;
					conferencia_id?: string | null;
					saldo_anterior?: number;
					quem_recebe?: string | null;
					valor_bruto?: number | null;
				};
				Relationships: [
					{
						foreignKeyName: "acerto_conferencia_id_fkey";
						columns: ["conferencia_id"];
						isOneToOne: false;
						referencedRelation: "conferencia";
						referencedColumns: ["conferencia_id"];
					},
					{
						foreignKeyName: "acerto_envio_id_fkey";
						columns: ["envio_id"];
						isOneToOne: false;
						referencedRelation: "envio";
						referencedColumns: ["envio_id"];
					},
					{
						foreignKeyName: "acerto_revendedor_id_fkey";
						columns: ["revendedor_id"];
						isOneToOne: false;
						referencedRelation: "revendedor";
						referencedColumns: ["revendedor_id"];
					},
				];
			};
			calculo_custo: {
				Row: {
					calculo_id: string;
					equipamento_id: string | null;
					tempo_impressao_min: number;
					materias_primas: Json;
					pct_falhas: number;
					custo_energia: number | null;
					custo_materias_primas: number | null;
					custo_depreciacao: number | null;
					custo_falhas: number | null;
					custo_total: number | null;
					quantidade: number;
					custo_unitario: number | null;
					salvo_em_modelo_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					custo_extra: number | null;
					num_placas: number | null;
					custo_extra_id: string | null;
					criado_por: string | null;
					custo_mao_de_obra: number | null;
					custo_insumos: number | null;
					custo_embalagem: number | null;
					custo_modelagem: number | null;
				};
				Insert: {
					calculo_id?: string;
					equipamento_id?: string | null;
					tempo_impressao_min: number;
					materias_primas?: Json;
					pct_falhas?: number;
					custo_energia?: number | null;
					custo_materias_primas?: number | null;
					custo_depreciacao?: number | null;
					custo_falhas?: number | null;
					custo_total?: number | null;
					quantidade?: number;
					custo_unitario?: number | null;
					salvo_em_modelo_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					custo_extra?: number | null;
					num_placas?: number | null;
					custo_extra_id?: string | null;
					criado_por?: string | null;
					custo_mao_de_obra?: number | null;
					custo_insumos?: number | null;
					custo_embalagem?: number | null;
					custo_modelagem?: number | null;
				};
				Update: {
					calculo_id?: string;
					equipamento_id?: string | null;
					tempo_impressao_min?: number;
					materias_primas?: Json;
					pct_falhas?: number;
					custo_energia?: number | null;
					custo_materias_primas?: number | null;
					custo_depreciacao?: number | null;
					custo_falhas?: number | null;
					custo_total?: number | null;
					quantidade?: number;
					custo_unitario?: number | null;
					salvo_em_modelo_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					custo_extra?: number | null;
					num_placas?: number | null;
					custo_extra_id?: string | null;
					criado_por?: string | null;
					custo_mao_de_obra?: number | null;
					custo_insumos?: number | null;
					custo_embalagem?: number | null;
					custo_modelagem?: number | null;
				};
				Relationships: [
					{
						foreignKeyName: "calculo_custo_equipamento_id_fkey";
						columns: ["equipamento_id"];
						isOneToOne: false;
						referencedRelation: "config_equipamento";
						referencedColumns: ["equipamento_id"];
					},
					{
						foreignKeyName: "calculo_custo_salvo_em_modelo_id_fkey";
						columns: ["salvo_em_modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			cliente: {
				Row: {
					cliente_id: string;
					user_id: string;
					nome: string;
					telefone: string | null;
					email: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					cliente_id?: string;
					user_id?: string;
					nome: string;
					telefone?: string | null;
					email?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					cliente_id?: string;
					user_id?: string;
					nome?: string;
					telefone?: string | null;
					email?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			conferencia: {
				Row: {
					conferencia_id: string;
					revendedor_id: string;
					data: string;
					tipo: string;
					status: string;
					observacao: string | null;
					pix_recebido: number | null;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					conferencia_id?: string;
					revendedor_id: string;
					data?: string;
					tipo?: string;
					status?: string;
					observacao?: string | null;
					pix_recebido?: number | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					conferencia_id?: string;
					revendedor_id?: string;
					data?: string;
					tipo?: string;
					status?: string;
					observacao?: string | null;
					pix_recebido?: number | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "conferencia_revendedor_id_fkey";
						columns: ["revendedor_id"];
						isOneToOne: false;
						referencedRelation: "revendedor";
						referencedColumns: ["revendedor_id"];
					},
				];
			};
			conferencia_foto: {
				Row: {
					foto_id: string;
					conferencia_id: string;
					url: string | null;
					caminho: string;
					descricao: string | null;
					ordem: number;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					foto_id?: string;
					conferencia_id: string;
					url?: string | null;
					caminho: string;
					descricao?: string | null;
					ordem?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					foto_id?: string;
					conferencia_id?: string;
					url?: string | null;
					caminho?: string;
					descricao?: string | null;
					ordem?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "conferencia_foto_conferencia_id_fkey";
						columns: ["conferencia_id"];
						isOneToOne: false;
						referencedRelation: "conferencia";
						referencedColumns: ["conferencia_id"];
					},
				];
			};
			conferencia_item: {
				Row: {
					conferencia_item_id: string;
					conferencia_id: string;
					modelo_id: string;
					saldo_esperado: number;
					qtd_contada: number;
					qtd_perda: number;
					motivo_perda: string | null;
					qtd_vendida: number;
					preco_unitario: number | null;
					comissao_pct: number | null;
					comissao_fixa: number | null;
					valor_total: number | null;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					conferencia_item_id?: string;
					conferencia_id: string;
					modelo_id: string;
					saldo_esperado?: number;
					qtd_contada?: number;
					qtd_perda?: number;
					motivo_perda?: string | null;
					qtd_vendida?: number;
					preco_unitario?: number | null;
					comissao_pct?: number | null;
					comissao_fixa?: number | null;
					valor_total?: number | null;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					conferencia_item_id?: string;
					conferencia_id?: string;
					modelo_id?: string;
					saldo_esperado?: number;
					qtd_contada?: number;
					qtd_perda?: number;
					motivo_perda?: string | null;
					qtd_vendida?: number;
					preco_unitario?: number | null;
					comissao_pct?: number | null;
					comissao_fixa?: number | null;
					valor_total?: number | null;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "conferencia_item_conferencia_id_fkey";
						columns: ["conferencia_id"];
						isOneToOne: false;
						referencedRelation: "conferencia";
						referencedColumns: ["conferencia_id"];
					},
					{
						foreignKeyName: "conferencia_item_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			config_canal: {
				Row: {
					canal_id: string;
					nome: string;
					slug: string;
					comissao_pct: number;
					taxa_fixa: number;
					arredondamento: string;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					canal_id?: string;
					nome: string;
					slug: string;
					comissao_pct?: number;
					taxa_fixa?: number;
					arredondamento?: string;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					canal_id?: string;
					nome?: string;
					slug?: string;
					comissao_pct?: number;
					taxa_fixa?: number;
					arredondamento?: string;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			config_canal_faixa: {
				Row: {
					faixa_id: string;
					canal_id: string;
					ate_valor: number | null;
					comissao_pct: number;
					taxa_fixa: number;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					faixa_id?: string;
					canal_id: string;
					ate_valor?: number | null;
					comissao_pct?: number;
					taxa_fixa?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					faixa_id?: string;
					canal_id?: string;
					ate_valor?: number | null;
					comissao_pct?: number;
					taxa_fixa?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "config_canal_faixa_canal_id_fkey";
						columns: ["canal_id"];
						isOneToOne: false;
						referencedRelation: "config_canal";
						referencedColumns: ["canal_id"];
					},
				];
			};
			config_custo_extra: {
				Row: {
					custo_extra_id: string;
					nome: string;
					valor: number;
					ativo: boolean;
					user_id: string | null;
					created_at: string;
					updated_at: string;
					deleted_at: string | null;
				};
				Insert: {
					custo_extra_id?: string;
					nome: string;
					valor: number;
					ativo?: boolean;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					custo_extra_id?: string;
					nome?: string;
					valor?: number;
					ativo?: boolean;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [];
			};
			config_embalagem: {
				Row: {
					embalagem_id: string;
					nome: string;
					custo: number;
					canal_id: string | null;
					padrao: boolean;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					embalagem_id?: string;
					nome: string;
					custo?: number;
					canal_id?: string | null;
					padrao?: boolean;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					embalagem_id?: string;
					nome?: string;
					custo?: number;
					canal_id?: string | null;
					padrao?: boolean;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "config_embalagem_canal_id_fkey";
						columns: ["canal_id"];
						isOneToOne: false;
						referencedRelation: "config_canal";
						referencedColumns: ["canal_id"];
					},
				];
			};
			config_energia: {
				Row: {
					id: string;
					preco_kwh: number;
					atualizado_em: string;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					pct_falhas: number;
				};
				Insert: {
					id?: string;
					preco_kwh: number;
					atualizado_em?: string;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					pct_falhas?: number;
				};
				Update: {
					id?: string;
					preco_kwh?: number;
					atualizado_em?: string;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					pct_falhas?: number;
				};
				Relationships: [];
			};
			config_equipamento: {
				Row: {
					equipamento_id: string;
					nome: string;
					potencia_watts: number;
					depreciacao_hora: number;
					ativa: boolean;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					valor_maquina: number | null;
					tempo_meses: number | null;
					horas_por_dia: number | null;
					dias_por_mes: number | null;
					padrao: boolean;
				};
				Insert: {
					equipamento_id?: string;
					nome: string;
					potencia_watts: number;
					depreciacao_hora?: number;
					ativa?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					valor_maquina?: number | null;
					tempo_meses?: number | null;
					horas_por_dia?: number | null;
					dias_por_mes?: number | null;
					padrao?: boolean;
				};
				Update: {
					equipamento_id?: string;
					nome?: string;
					potencia_watts?: number;
					depreciacao_hora?: number;
					ativa?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					valor_maquina?: number | null;
					tempo_meses?: number | null;
					horas_por_dia?: number | null;
					dias_por_mes?: number | null;
					padrao?: boolean;
				};
				Relationships: [];
			};
			config_faixa_atacado: {
				Row: {
					faixa_id: string;
					a_partir_de: number;
					markup_pct: number;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					faixa_id?: string;
					a_partir_de: number;
					markup_pct: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					faixa_id?: string;
					a_partir_de?: number;
					markup_pct?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			config_insumo: {
				Row: {
					insumo_id: string;
					nome: string;
					custo_unitario: number;
					unidade: string;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					insumo_id?: string;
					nome: string;
					custo_unitario?: number;
					unidade?: string;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					insumo_id?: string;
					nome?: string;
					custo_unitario?: number;
					unidade?: string;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			config_mao_de_obra: {
				Row: {
					tipo_id: string;
					nome: string;
					valor_hora: number;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					tipo_id?: string;
					nome: string;
					valor_hora?: number;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					tipo_id?: string;
					nome?: string;
					valor_hora?: number;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			config_materia_prima: {
				Row: {
					materia_prima_id: string;
					nome: string;
					preco_por_unidade: number;
					unidade_medida: string;
					ativo: boolean;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					padrao: boolean;
				};
				Insert: {
					materia_prima_id?: string;
					nome: string;
					preco_por_unidade: number;
					unidade_medida: string;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					padrao?: boolean;
				};
				Update: {
					materia_prima_id?: string;
					nome?: string;
					preco_por_unidade?: number;
					unidade_medida?: string;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					padrao?: boolean;
				};
				Relationships: [];
			};
			config_pix: {
				Row: {
					config_id: string;
					chave: string;
					nome_beneficiario: string;
					cidade: string;
					ativo: boolean;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					config_id?: string;
					chave: string;
					nome_beneficiario: string;
					cidade?: string;
					ativo?: boolean;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					config_id?: string;
					chave?: string;
					nome_beneficiario?: string;
					cidade?: string;
					ativo?: boolean;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			config_preco: {
				Row: {
					config_id: string;
					markup_varejo_pct: number;
					markup_atacado_pct: number;
					markup_minimo_pct: number;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					config_id?: string;
					markup_varejo_pct?: number;
					markup_atacado_pct?: number;
					markup_minimo_pct?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					config_id?: string;
					markup_varejo_pct?: number;
					markup_atacado_pct?: number;
					markup_minimo_pct?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			envio: {
				Row: {
					envio_id: string;
					revendedor_id: string;
					data_envio: string;
					status: Database["public"]["Enums"]["envio_status_enum"];
					observacao: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					criado_por: string | null;
				};
				Insert: {
					envio_id?: string;
					revendedor_id: string;
					data_envio?: string;
					status?: Database["public"]["Enums"]["envio_status_enum"];
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Update: {
					envio_id?: string;
					revendedor_id?: string;
					data_envio?: string;
					status?: Database["public"]["Enums"]["envio_status_enum"];
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "envio_revendedor_id_fkey";
						columns: ["revendedor_id"];
						isOneToOne: false;
						referencedRelation: "revendedor";
						referencedColumns: ["revendedor_id"];
					},
				];
			};
			envio_draft: {
				Row: {
					id: string;
					user_id: string;
					draft_json: Json;
					updated_at: string;
				};
				Insert: {
					id?: string;
					user_id: string;
					draft_json?: Json;
					updated_at?: string;
				};
				Update: {
					id?: string;
					user_id?: string;
					draft_json?: Json;
					updated_at?: string;
				};
				Relationships: [];
			};
			envio_item: {
				Row: {
					envio_item_id: string;
					envio_id: string;
					modelo_id: string;
					modelo_acerto: Database["public"]["Enums"]["modelo_acerto_enum"];
					qtd_enviada: number;
					preco_unitario: number | null;
					preco_2mais: number | null;
					valor_minimo_unit: number | null;
					preco_origem: Database["public"]["Enums"]["preco_origem_enum"];
					qtd_vendida: number | null;
					qtd_devolvida: number | null;
					valor_total_venda: number | null;
					valor_a_receber: number | null;
					preco_cliente: number | null;
					modo_valor: Database["public"]["Enums"]["modo_valor_enum"];
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					criado_por: string | null;
				};
				Insert: {
					envio_item_id?: string;
					envio_id: string;
					modelo_id: string;
					modelo_acerto: Database["public"]["Enums"]["modelo_acerto_enum"];
					qtd_enviada: number;
					preco_unitario?: number | null;
					preco_2mais?: number | null;
					valor_minimo_unit?: number | null;
					preco_origem: Database["public"]["Enums"]["preco_origem_enum"];
					qtd_vendida?: number | null;
					qtd_devolvida?: number | null;
					valor_total_venda?: number | null;
					valor_a_receber?: number | null;
					preco_cliente?: number | null;
					modo_valor?: Database["public"]["Enums"]["modo_valor_enum"];
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Update: {
					envio_item_id?: string;
					envio_id?: string;
					modelo_id?: string;
					modelo_acerto?: Database["public"]["Enums"]["modelo_acerto_enum"];
					qtd_enviada?: number;
					preco_unitario?: number | null;
					preco_2mais?: number | null;
					valor_minimo_unit?: number | null;
					preco_origem?: Database["public"]["Enums"]["preco_origem_enum"];
					qtd_vendida?: number | null;
					qtd_devolvida?: number | null;
					valor_total_venda?: number | null;
					valor_a_receber?: number | null;
					preco_cliente?: number | null;
					modo_valor?: Database["public"]["Enums"]["modo_valor_enum"];
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "envio_item_envio_id_fkey";
						columns: ["envio_id"];
						isOneToOne: false;
						referencedRelation: "envio";
						referencedColumns: ["envio_id"];
					},
					{
						foreignKeyName: "envio_item_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			etiqueta: {
				Row: {
					etiqueta_id: string;
					nome: string;
					cor: string;
					ordem: number;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					etiqueta_id?: string;
					nome: string;
					cor?: string;
					ordem?: number;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					etiqueta_id?: string;
					nome?: string;
					cor?: string;
					ordem?: number;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			filamento_compra: {
				Row: {
					compra_id: string;
					data_compra: string | null;
					tipo_id: string;
					tom_id: string | null;
					marca_id: string;
					rolos: number;
					gramas_por_rolo: number;
					loja: string | null;
					previsao: string | null;
					status: string;
					valor_pago: number | null;
					recebida_em: string | null;
					observacao: string | null;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					outlet: boolean;
				};
				Insert: {
					compra_id?: string;
					data_compra?: string | null;
					tipo_id: string;
					tom_id?: string | null;
					marca_id: string;
					rolos?: number;
					gramas_por_rolo?: number;
					loja?: string | null;
					previsao?: string | null;
					status?: string;
					valor_pago?: number | null;
					recebida_em?: string | null;
					observacao?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					outlet?: boolean;
				};
				Update: {
					compra_id?: string;
					data_compra?: string | null;
					tipo_id?: string;
					tom_id?: string | null;
					marca_id?: string;
					rolos?: number;
					gramas_por_rolo?: number;
					loja?: string | null;
					previsao?: string | null;
					status?: string;
					valor_pago?: number | null;
					recebida_em?: string | null;
					observacao?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					outlet?: boolean;
				};
				Relationships: [
					{
						foreignKeyName: "filamento_compra_marca_id_fkey";
						columns: ["marca_id"];
						isOneToOne: false;
						referencedRelation: "filamento_marca";
						referencedColumns: ["marca_id"];
					},
					{
						foreignKeyName: "filamento_compra_tipo_id_fkey";
						columns: ["tipo_id"];
						isOneToOne: false;
						referencedRelation: "filamento_tipo";
						referencedColumns: ["tipo_id"];
					},
					{
						foreignKeyName: "filamento_compra_tom_id_fkey";
						columns: ["tom_id"];
						isOneToOne: false;
						referencedRelation: "filamento_tom";
						referencedColumns: ["tom_id"];
					},
				];
			};
			filamento_config: {
				Row: {
					config_id: string;
					limite_acabando: number;
					limite_medio: number;
					limite_compra: number;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					config_id?: string;
					limite_acabando?: number;
					limite_medio?: number;
					limite_compra?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					config_id?: string;
					limite_acabando?: number;
					limite_medio?: number;
					limite_compra?: number;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			filamento_grupo_cor: {
				Row: {
					grupo_id: string;
					nome: string;
					cor_hex: string;
					cor_hex2: string | null;
					cor_hex3: string | null;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					grupo_id?: string;
					nome: string;
					cor_hex?: string;
					cor_hex2?: string | null;
					cor_hex3?: string | null;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					grupo_id?: string;
					nome?: string;
					cor_hex?: string;
					cor_hex2?: string | null;
					cor_hex3?: string | null;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			filamento_marca: {
				Row: {
					marca_id: string;
					nome: string;
					peso_carretel_g: number | null;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					marca_id?: string;
					nome: string;
					peso_carretel_g?: number | null;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					marca_id?: string;
					nome?: string;
					peso_carretel_g?: number | null;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			filamento_pesagem: {
				Row: {
					pesagem_id: string;
					rolo_id: string;
					gramas: number;
					origem: string;
					user_id: string | null;
					criado_por: string | null;
					created_at: string;
				};
				Insert: {
					pesagem_id?: string;
					rolo_id: string;
					gramas: number;
					origem?: string;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
				};
				Update: {
					pesagem_id?: string;
					rolo_id?: string;
					gramas?: number;
					origem?: string;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "filamento_pesagem_rolo_id_fkey";
						columns: ["rolo_id"];
						isOneToOne: false;
						referencedRelation: "filamento_rolo";
						referencedColumns: ["rolo_id"];
					},
				];
			};
			filamento_rolo: {
				Row: {
					rolo_id: string;
					numero: number;
					tipo_id: string;
					tom_id: string;
					marca_id: string;
					gramas: number;
					status: string;
					data_entrada: string;
					data_fim: string | null;
					observacao: string | null;
					compra_id: string | null;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					rolo_id?: string;
					numero: number;
					tipo_id: string;
					tom_id: string;
					marca_id: string;
					gramas?: number;
					status?: string;
					data_entrada?: string;
					data_fim?: string | null;
					observacao?: string | null;
					compra_id?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					rolo_id?: string;
					numero?: number;
					tipo_id?: string;
					tom_id?: string;
					marca_id?: string;
					gramas?: number;
					status?: string;
					data_entrada?: string;
					data_fim?: string | null;
					observacao?: string | null;
					compra_id?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "filamento_rolo_compra_id_fkey";
						columns: ["compra_id"];
						isOneToOne: false;
						referencedRelation: "filamento_compra";
						referencedColumns: ["compra_id"];
					},
					{
						foreignKeyName: "filamento_rolo_marca_id_fkey";
						columns: ["marca_id"];
						isOneToOne: false;
						referencedRelation: "filamento_marca";
						referencedColumns: ["marca_id"];
					},
					{
						foreignKeyName: "filamento_rolo_tipo_id_fkey";
						columns: ["tipo_id"];
						isOneToOne: false;
						referencedRelation: "filamento_tipo";
						referencedColumns: ["tipo_id"];
					},
					{
						foreignKeyName: "filamento_rolo_tom_id_fkey";
						columns: ["tom_id"];
						isOneToOne: false;
						referencedRelation: "filamento_tom";
						referencedColumns: ["tom_id"];
					},
				];
			};
			filamento_tipo: {
				Row: {
					tipo_id: string;
					nome: string;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					tipo_id?: string;
					nome: string;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					tipo_id?: string;
					nome?: string;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			filamento_tom: {
				Row: {
					tom_id: string;
					grupo_id: string;
					nome: string;
					cor_hex: string | null;
					cor_hex2: string | null;
					cor_hex3: string | null;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					natureza: string;
				};
				Insert: {
					tom_id?: string;
					grupo_id: string;
					nome: string;
					cor_hex?: string | null;
					cor_hex2?: string | null;
					cor_hex3?: string | null;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					natureza?: string;
				};
				Update: {
					tom_id?: string;
					grupo_id?: string;
					nome?: string;
					cor_hex?: string | null;
					cor_hex2?: string | null;
					cor_hex3?: string | null;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					natureza?: string;
				};
				Relationships: [
					{
						foreignKeyName: "filamento_tom_grupo_id_fkey";
						columns: ["grupo_id"];
						isOneToOne: false;
						referencedRelation: "filamento_grupo_cor";
						referencedColumns: ["grupo_id"];
					},
				];
			};
			loja_movimento: {
				Row: {
					movimento_id: string;
					revendedor_id: string;
					modelo_id: string;
					tipo: string;
					delta: number;
					data: string;
					preco_unitario: number | null;
					comissao_pct: number | null;
					comissao_fixa: number | null;
					motivo: string | null;
					conferencia_id: string | null;
					envio_id: string | null;
					observacao: string | null;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					movimento_id?: string;
					revendedor_id: string;
					modelo_id: string;
					tipo: string;
					delta: number;
					data?: string;
					preco_unitario?: number | null;
					comissao_pct?: number | null;
					comissao_fixa?: number | null;
					motivo?: string | null;
					conferencia_id?: string | null;
					envio_id?: string | null;
					observacao?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					movimento_id?: string;
					revendedor_id?: string;
					modelo_id?: string;
					tipo?: string;
					delta?: number;
					data?: string;
					preco_unitario?: number | null;
					comissao_pct?: number | null;
					comissao_fixa?: number | null;
					motivo?: string | null;
					conferencia_id?: string | null;
					envio_id?: string | null;
					observacao?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "loja_movimento_conferencia_id_fkey";
						columns: ["conferencia_id"];
						isOneToOne: false;
						referencedRelation: "conferencia";
						referencedColumns: ["conferencia_id"];
					},
					{
						foreignKeyName: "loja_movimento_envio_id_fkey";
						columns: ["envio_id"];
						isOneToOne: false;
						referencedRelation: "envio";
						referencedColumns: ["envio_id"];
					},
					{
						foreignKeyName: "loja_movimento_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "loja_movimento_revendedor_id_fkey";
						columns: ["revendedor_id"];
						isOneToOne: false;
						referencedRelation: "revendedor";
						referencedColumns: ["revendedor_id"];
					},
				];
			};
			marca_arquivo: {
				Row: {
					arquivo_id: string;
					formato: string;
					url: string;
					caminho: string;
					descricao: string | null;
					largura: number | null;
					altura: number | null;
					user_id: string | null;
					criado_por: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					arquivo_id?: string;
					formato: string;
					url: string;
					caminho: string;
					descricao?: string | null;
					largura?: number | null;
					altura?: number | null;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					arquivo_id?: string;
					formato?: string;
					url?: string;
					caminho?: string;
					descricao?: string | null;
					largura?: number | null;
					altura?: number | null;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			marca_config: {
				Row: {
					config_id: string;
					nome: string;
					nome_curto: string;
					lema: string;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					config_id?: string;
					nome?: string;
					nome_curto?: string;
					lema?: string;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					config_id?: string;
					nome?: string;
					nome_curto?: string;
					lema?: string;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			membro_equipe: {
				Row: {
					id: string;
					dono_id: string;
					membro_id: string | null;
					email_convidado: string;
					created_at: string;
				};
				Insert: {
					id?: string;
					dono_id?: string;
					membro_id?: string | null;
					email_convidado: string;
					created_at?: string;
				};
				Update: {
					id?: string;
					dono_id?: string;
					membro_id?: string | null;
					email_convidado?: string;
					created_at?: string;
				};
				Relationships: [];
			};
			modelo: {
				Row: {
					modelo_id: string;
					codigo: string | null;
					nome: string;
					descricao: string | null;
					custo_producao: number | null;
					estoque_minimo: number;
					ativo: boolean;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					foto_url: string | null;
					is_coringa: boolean;
					categoria_id: string | null;
					vitrine_visivel: boolean;
					disponibilidade: string;
					slug: string | null;
					descricao_site: string | null;
					prazo_producao: string | null;
					medidas: string | null;
					personalizavel: boolean;
					destaque: boolean;
					atacado: boolean;
					forma: string | null;
				};
				Insert: {
					modelo_id?: string;
					codigo?: string | null;
					nome: string;
					descricao?: string | null;
					custo_producao?: number | null;
					estoque_minimo?: number;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					foto_url?: string | null;
					is_coringa?: boolean;
					categoria_id?: string | null;
					vitrine_visivel?: boolean;
					disponibilidade?: string;
					slug?: string | null;
					descricao_site?: string | null;
					prazo_producao?: string | null;
					medidas?: string | null;
					personalizavel?: boolean;
					destaque?: boolean;
					atacado?: boolean;
					forma?: string | null;
				};
				Update: {
					modelo_id?: string;
					codigo?: string | null;
					nome?: string;
					descricao?: string | null;
					custo_producao?: number | null;
					estoque_minimo?: number;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					foto_url?: string | null;
					is_coringa?: boolean;
					categoria_id?: string | null;
					vitrine_visivel?: boolean;
					disponibilidade?: string;
					slug?: string | null;
					descricao_site?: string | null;
					prazo_producao?: string | null;
					medidas?: string | null;
					personalizavel?: boolean;
					destaque?: boolean;
					atacado?: boolean;
					forma?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "modelo_categoria_id_fkey";
						columns: ["categoria_id"];
						isOneToOne: false;
						referencedRelation: "vitrine_categoria";
						referencedColumns: ["categoria_id"];
					},
				];
			};
			modelo_foto: {
				Row: {
					foto_id: string;
					modelo_id: string;
					url: string;
					caminho: string | null;
					ordem: number;
					user_id: string | null;
					criado_por: string | null;
					created_at: string;
					updated_at: string;
					deleted_at: string | null;
				};
				Insert: {
					foto_id?: string;
					modelo_id: string;
					url: string;
					caminho?: string | null;
					ordem?: number;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Update: {
					foto_id?: string;
					modelo_id?: string;
					url?: string;
					caminho?: string | null;
					ordem?: number;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
					updated_at?: string;
					deleted_at?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "modelo_foto_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			modelo_preco: {
				Row: {
					preco_id: string;
					modelo_id: string;
					rotulo: string;
					quantidade_minima: number;
					preco: number;
					eh_promocao: boolean;
					ativo: boolean;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
				};
				Insert: {
					preco_id?: string;
					modelo_id: string;
					rotulo: string;
					quantidade_minima?: number;
					preco: number;
					eh_promocao?: boolean;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
				};
				Update: {
					preco_id?: string;
					modelo_id?: string;
					rotulo?: string;
					quantidade_minima?: number;
					preco?: number;
					eh_promocao?: boolean;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "modelo_preco_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			modelo_tag: {
				Row: {
					modelo_id: string;
					tag_id: string;
					user_id: string | null;
					created_at: string;
				};
				Insert: {
					modelo_id: string;
					tag_id: string;
					user_id?: string | null;
					created_at?: string;
				};
				Update: {
					modelo_id?: string;
					tag_id?: string;
					user_id?: string | null;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "modelo_tag_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "modelo_tag_tag_id_fkey";
						columns: ["tag_id"];
						isOneToOne: false;
						referencedRelation: "vitrine_tag";
						referencedColumns: ["tag_id"];
					},
				];
			};
			notificacao: {
				Row: {
					notificacao_id: string;
					destinatario_id: string;
					tipo: string;
					pedido_id: string | null;
					comentario_id: string | null;
					titulo: string;
					corpo: string | null;
					url: string;
					lida_em: string | null;
					user_id: string | null;
					criado_por: string | null;
					created_at: string;
				};
				Insert: {
					notificacao_id?: string;
					destinatario_id: string;
					tipo: string;
					pedido_id?: string | null;
					comentario_id?: string | null;
					titulo: string;
					corpo?: string | null;
					url: string;
					lida_em?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
				};
				Update: {
					notificacao_id?: string;
					destinatario_id?: string;
					tipo?: string;
					pedido_id?: string | null;
					comentario_id?: string | null;
					titulo?: string;
					corpo?: string | null;
					url?: string;
					lida_em?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "notificacao_comentario_id_fkey";
						columns: ["comentario_id"];
						isOneToOne: false;
						referencedRelation: "pedido_comentario";
						referencedColumns: ["comentario_id"];
					},
					{
						foreignKeyName: "notificacao_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			pedido: {
				Row: {
					pedido_id: string;
					numero_pedido: string;
					data_pedido: string;
					canal: string;
					status: string;
					prioridade: string;
					cliente_nome: string | null;
					cliente_telefone: string | null;
					cliente_email: string | null;
					cliente_referencia: string | null;
					data_prazo: string | null;
					forma_pagamento: string | null;
					status_pagamento: string;
					valor_sinal: number | null;
					desconto_valor: number | null;
					data_inicio_producao: string | null;
					data_conclusao_producao: string | null;
					data_entrega: string | null;
					observacao: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					taxa_marketplace_pct: number | null;
					custo_envio: number | null;
					outros_encargos: number | null;
					cliente_id: string | null;
					criado_por: string | null;
					titulo: string | null;
					descricao_md: string | null;
					responsavel_id: string | null;
					capa_url: string | null;
					prazo_concluido: boolean;
					ordem_esteira: number | null;
				};
				Insert: {
					pedido_id?: string;
					numero_pedido: string;
					data_pedido?: string;
					canal: string;
					status?: string;
					prioridade?: string;
					cliente_nome?: string | null;
					cliente_telefone?: string | null;
					cliente_email?: string | null;
					cliente_referencia?: string | null;
					data_prazo?: string | null;
					forma_pagamento?: string | null;
					status_pagamento?: string;
					valor_sinal?: number | null;
					desconto_valor?: number | null;
					data_inicio_producao?: string | null;
					data_conclusao_producao?: string | null;
					data_entrega?: string | null;
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					taxa_marketplace_pct?: number | null;
					custo_envio?: number | null;
					outros_encargos?: number | null;
					cliente_id?: string | null;
					criado_por?: string | null;
					titulo?: string | null;
					descricao_md?: string | null;
					responsavel_id?: string | null;
					capa_url?: string | null;
					prazo_concluido?: boolean;
					ordem_esteira?: number | null;
				};
				Update: {
					pedido_id?: string;
					numero_pedido?: string;
					data_pedido?: string;
					canal?: string;
					status?: string;
					prioridade?: string;
					cliente_nome?: string | null;
					cliente_telefone?: string | null;
					cliente_email?: string | null;
					cliente_referencia?: string | null;
					data_prazo?: string | null;
					forma_pagamento?: string | null;
					status_pagamento?: string;
					valor_sinal?: number | null;
					desconto_valor?: number | null;
					data_inicio_producao?: string | null;
					data_conclusao_producao?: string | null;
					data_entrega?: string | null;
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					taxa_marketplace_pct?: number | null;
					custo_envio?: number | null;
					outros_encargos?: number | null;
					cliente_id?: string | null;
					criado_por?: string | null;
					titulo?: string | null;
					descricao_md?: string | null;
					responsavel_id?: string | null;
					capa_url?: string | null;
					prazo_concluido?: boolean;
					ordem_esteira?: number | null;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_cliente_id_fkey";
						columns: ["cliente_id"];
						isOneToOne: false;
						referencedRelation: "cliente";
						referencedColumns: ["cliente_id"];
					},
				];
			};
			pedido_anexo: {
				Row: {
					anexo_id: string;
					pedido_id: string;
					url: string;
					nome: string;
					tipo: string | null;
					tamanho_bytes: number | null;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					caminho: string | null;
					eh_capa: boolean;
				};
				Insert: {
					anexo_id?: string;
					pedido_id: string;
					url: string;
					nome: string;
					tipo?: string | null;
					tamanho_bytes?: number | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					caminho?: string | null;
					eh_capa?: boolean;
				};
				Update: {
					anexo_id?: string;
					pedido_id?: string;
					url?: string;
					nome?: string;
					tipo?: string | null;
					tamanho_bytes?: number | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					caminho?: string | null;
					eh_capa?: boolean;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_anexo_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			pedido_atividade: {
				Row: {
					atividade_id: string;
					pedido_id: string;
					acao: string;
					campo: string | null;
					de: string | null;
					para: string | null;
					alvo: string | null;
					user_id: string | null;
					criado_por: string | null;
					created_at: string;
				};
				Insert: {
					atividade_id?: string;
					pedido_id: string;
					acao: string;
					campo?: string | null;
					de?: string | null;
					para?: string | null;
					alvo?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
				};
				Update: {
					atividade_id?: string;
					pedido_id?: string;
					acao?: string;
					campo?: string | null;
					de?: string | null;
					para?: string | null;
					alvo?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_atividade_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			pedido_checklist: {
				Row: {
					checklist_id: string;
					pedido_id: string;
					titulo: string;
					ordem: number;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					checklist_id?: string;
					pedido_id: string;
					titulo: string;
					ordem?: number;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					checklist_id?: string;
					pedido_id?: string;
					titulo?: string;
					ordem?: number;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_checklist_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			pedido_checklist_item: {
				Row: {
					item_id: string;
					checklist_id: string;
					texto: string;
					concluido: boolean;
					concluido_em: string | null;
					ordem: number;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					item_id?: string;
					checklist_id: string;
					texto: string;
					concluido?: boolean;
					concluido_em?: string | null;
					ordem?: number;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					item_id?: string;
					checklist_id?: string;
					texto?: string;
					concluido?: boolean;
					concluido_em?: string | null;
					ordem?: number;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_checklist_item_checklist_id_fkey";
						columns: ["checklist_id"];
						isOneToOne: false;
						referencedRelation: "pedido_checklist";
						referencedColumns: ["checklist_id"];
					},
				];
			};
			pedido_comentario: {
				Row: {
					comentario_id: string;
					pedido_id: string;
					texto_md: string;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					mencoes: string[];
				};
				Insert: {
					comentario_id?: string;
					pedido_id: string;
					texto_md: string;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					mencoes?: string[];
				};
				Update: {
					comentario_id?: string;
					pedido_id?: string;
					texto_md?: string;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					mencoes?: string[];
				};
				Relationships: [
					{
						foreignKeyName: "pedido_comentario_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			pedido_etiqueta: {
				Row: {
					pedido_id: string;
					etiqueta_id: string;
					user_id: string | null;
					created_at: string;
				};
				Insert: {
					pedido_id: string;
					etiqueta_id: string;
					user_id?: string | null;
					created_at?: string;
				};
				Update: {
					pedido_id?: string;
					etiqueta_id?: string;
					user_id?: string | null;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_etiqueta_etiqueta_id_fkey";
						columns: ["etiqueta_id"];
						isOneToOne: false;
						referencedRelation: "etiqueta";
						referencedColumns: ["etiqueta_id"];
					},
					{
						foreignKeyName: "pedido_etiqueta_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			pedido_item: {
				Row: {
					item_id: string;
					pedido_id: string;
					tipo: string;
					modelo_id: string | null;
					descricao_custom: string | null;
					tempo_impressao_min: number | null;
					peso_g: number | null;
					num_placas: number | null;
					quantidade: number;
					preco_venda_unit: number | null;
					custo_unit: number | null;
					observacao: string | null;
					produto_codigo_snapshot: string | null;
					produto_nome_snapshot: string | null;
					custo_unit_snapshot: number | null;
					equipamento_id: string | null;
					materia_prima_id: string | null;
					created_at: string;
					user_id: string | null;
					updated_at: string;
					deleted_at: string | null;
					criado_por: string | null;
					calculo_id: string | null;
				};
				Insert: {
					item_id?: string;
					pedido_id: string;
					tipo: string;
					modelo_id?: string | null;
					descricao_custom?: string | null;
					tempo_impressao_min?: number | null;
					peso_g?: number | null;
					num_placas?: number | null;
					quantidade?: number;
					preco_venda_unit?: number | null;
					custo_unit?: number | null;
					observacao?: string | null;
					produto_codigo_snapshot?: string | null;
					produto_nome_snapshot?: string | null;
					custo_unit_snapshot?: number | null;
					equipamento_id?: string | null;
					materia_prima_id?: string | null;
					created_at?: string;
					user_id?: string | null;
					updated_at?: string;
					deleted_at?: string | null;
					criado_por?: string | null;
					calculo_id?: string | null;
				};
				Update: {
					item_id?: string;
					pedido_id?: string;
					tipo?: string;
					modelo_id?: string | null;
					descricao_custom?: string | null;
					tempo_impressao_min?: number | null;
					peso_g?: number | null;
					num_placas?: number | null;
					quantidade?: number;
					preco_venda_unit?: number | null;
					custo_unit?: number | null;
					observacao?: string | null;
					produto_codigo_snapshot?: string | null;
					produto_nome_snapshot?: string | null;
					custo_unit_snapshot?: number | null;
					equipamento_id?: string | null;
					materia_prima_id?: string | null;
					created_at?: string;
					user_id?: string | null;
					updated_at?: string;
					deleted_at?: string | null;
					criado_por?: string | null;
					calculo_id?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "pedido_item_calculo_id_fkey";
						columns: ["calculo_id"];
						isOneToOne: false;
						referencedRelation: "calculo_custo";
						referencedColumns: ["calculo_id"];
					},
					{
						foreignKeyName: "pedido_item_equipamento_id_fkey";
						columns: ["equipamento_id"];
						isOneToOne: false;
						referencedRelation: "config_equipamento";
						referencedColumns: ["equipamento_id"];
					},
					{
						foreignKeyName: "pedido_item_materia_prima_id_fkey";
						columns: ["materia_prima_id"];
						isOneToOne: false;
						referencedRelation: "config_materia_prima";
						referencedColumns: ["materia_prima_id"];
					},
					{
						foreignKeyName: "pedido_item_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "pedido_item_pedido_id_fkey";
						columns: ["pedido_id"];
						isOneToOne: false;
						referencedRelation: "pedido";
						referencedColumns: ["pedido_id"];
					},
				];
			};
			preco_vigencia: {
				Row: {
					vigencia_id: string;
					modelo_id: string;
					revendedor_id: string | null;
					preco: number;
					vigente_de: string;
					observacao: string | null;
					user_id: string | null;
					criado_por: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					vigencia_id?: string;
					modelo_id: string;
					revendedor_id?: string | null;
					preco: number;
					vigente_de?: string;
					observacao?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					vigencia_id?: string;
					modelo_id?: string;
					revendedor_id?: string | null;
					preco?: number;
					vigente_de?: string;
					observacao?: string | null;
					user_id?: string | null;
					criado_por?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "preco_vigencia_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "preco_vigencia_revendedor_id_fkey";
						columns: ["revendedor_id"];
						isOneToOne: false;
						referencedRelation: "revendedor";
						referencedColumns: ["revendedor_id"];
					},
				];
			};
			producao: {
				Row: {
					producao_id: string;
					modelo_id: string;
					quantidade: number;
					custo_unitario: number | null;
					data_producao: string;
					observacao: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					criado_por: string | null;
				};
				Insert: {
					producao_id?: string;
					modelo_id: string;
					quantidade: number;
					custo_unitario?: number | null;
					data_producao?: string;
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Update: {
					producao_id?: string;
					modelo_id?: string;
					quantidade?: number;
					custo_unitario?: number | null;
					data_producao?: string;
					observacao?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "producao_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			push_inscricao: {
				Row: {
					inscricao_id: string;
					usuario_id: string;
					endpoint: string;
					p256dh: string;
					auth: string;
					aparelho: string | null;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					inscricao_id?: string;
					usuario_id?: string;
					endpoint: string;
					p256dh: string;
					auth: string;
					aparelho?: string | null;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					inscricao_id?: string;
					usuario_id?: string;
					endpoint?: string;
					p256dh?: string;
					auth?: string;
					aparelho?: string | null;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			revendedor: {
				Row: {
					revendedor_id: string;
					nome: string;
					telefone: string | null;
					email: string | null;
					endereco: string | null;
					modelo_acerto: Database["public"]["Enums"]["modelo_acerto_enum"];
					comissao_fixa: number;
					comissao_pct: number;
					ativo: boolean;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					valor_minimo_padrao: number | null;
					user_id: string | null;
					extrato_token: string;
					extrato_ativo: boolean;
					quem_recebe: string;
					frequencia_visita_dias: number | null;
					proxima_visita: string | null;
					regra_preco_sem_contagem: string;
				};
				Insert: {
					revendedor_id?: string;
					nome: string;
					telefone?: string | null;
					email?: string | null;
					endereco?: string | null;
					modelo_acerto?: Database["public"]["Enums"]["modelo_acerto_enum"];
					comissao_fixa?: number;
					comissao_pct?: number;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					valor_minimo_padrao?: number | null;
					user_id?: string | null;
					extrato_token?: string;
					extrato_ativo?: boolean;
					quem_recebe?: string;
					frequencia_visita_dias?: number | null;
					proxima_visita?: string | null;
					regra_preco_sem_contagem?: string;
				};
				Update: {
					revendedor_id?: string;
					nome?: string;
					telefone?: string | null;
					email?: string | null;
					endereco?: string | null;
					modelo_acerto?: Database["public"]["Enums"]["modelo_acerto_enum"];
					comissao_fixa?: number;
					comissao_pct?: number;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					valor_minimo_padrao?: number | null;
					user_id?: string | null;
					extrato_token?: string;
					extrato_ativo?: boolean;
					quem_recebe?: string;
					frequencia_visita_dias?: number | null;
					proxima_visita?: string | null;
					regra_preco_sem_contagem?: string;
				};
				Relationships: [];
			};
			revendedor_modelo_preco: {
				Row: {
					rev_preco_id: string;
					revendedor_id: string;
					modelo_id: string;
					rotulo: string;
					quantidade_minima: number;
					preco: number | null;
					valor_minimo: number | null;
					eh_promocao: boolean;
					ativo: boolean;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
				};
				Insert: {
					rev_preco_id?: string;
					revendedor_id: string;
					modelo_id: string;
					rotulo: string;
					quantidade_minima?: number;
					preco?: number | null;
					valor_minimo?: number | null;
					eh_promocao?: boolean;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
				};
				Update: {
					rev_preco_id?: string;
					revendedor_id?: string;
					modelo_id?: string;
					rotulo?: string;
					quantidade_minima?: number;
					preco?: number | null;
					valor_minimo?: number | null;
					eh_promocao?: boolean;
					ativo?: boolean;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "revendedor_modelo_preco_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "revendedor_modelo_preco_revendedor_id_fkey";
						columns: ["revendedor_id"];
						isOneToOne: false;
						referencedRelation: "revendedor";
						referencedColumns: ["revendedor_id"];
					},
				];
			};
			venda_direta: {
				Row: {
					venda_id: string;
					data_venda: string;
					canal: Database["public"]["Enums"]["canal_venda_enum"];
					forma_pagamento: Database["public"]["Enums"]["forma_pagamento_enum"];
					desconto: number;
					valor_total: number;
					observacao: string | null;
					cliente_nome: string | null;
					cliente_contato: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					criado_por: string | null;
				};
				Insert: {
					venda_id?: string;
					data_venda?: string;
					canal: Database["public"]["Enums"]["canal_venda_enum"];
					forma_pagamento: Database["public"]["Enums"]["forma_pagamento_enum"];
					desconto?: number;
					valor_total: number;
					observacao?: string | null;
					cliente_nome?: string | null;
					cliente_contato?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Update: {
					venda_id?: string;
					data_venda?: string;
					canal?: Database["public"]["Enums"]["canal_venda_enum"];
					forma_pagamento?: Database["public"]["Enums"]["forma_pagamento_enum"];
					desconto?: number;
					valor_total?: number;
					observacao?: string | null;
					cliente_nome?: string | null;
					cliente_contato?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					criado_por?: string | null;
				};
				Relationships: [];
			};
			venda_direta_item: {
				Row: {
					item_id: string;
					venda_id: string;
					modelo_id: string | null;
					quantidade: number;
					preco_unitario: number;
					preco_origem: Database["public"]["Enums"]["preco_origem_enum"];
					subtotal: number;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					user_id: string | null;
					descricao_livre: string | null;
					criado_por: string | null;
				};
				Insert: {
					item_id?: string;
					venda_id: string;
					modelo_id?: string | null;
					quantidade: number;
					preco_unitario: number;
					preco_origem: Database["public"]["Enums"]["preco_origem_enum"];
					subtotal: number;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					descricao_livre?: string | null;
					criado_por?: string | null;
				};
				Update: {
					item_id?: string;
					venda_id?: string;
					modelo_id?: string | null;
					quantidade?: number;
					preco_unitario?: number;
					preco_origem?: Database["public"]["Enums"]["preco_origem_enum"];
					subtotal?: number;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					user_id?: string | null;
					descricao_livre?: string | null;
					criado_por?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "venda_direta_item_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "venda_direta_item_venda_id_fkey";
						columns: ["venda_id"];
						isOneToOne: false;
						referencedRelation: "venda_direta";
						referencedColumns: ["venda_id"];
					},
				];
			};
			vitrine_categoria: {
				Row: {
					categoria_id: string;
					nome: string;
					slug: string;
					resumo: string | null;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
					capa_modelo_id: string | null;
				};
				Insert: {
					categoria_id?: string;
					nome: string;
					slug: string;
					resumo?: string | null;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					capa_modelo_id?: string | null;
				};
				Update: {
					categoria_id?: string;
					nome?: string;
					slug?: string;
					resumo?: string | null;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
					capa_modelo_id?: string | null;
				};
				Relationships: [
					{
						foreignKeyName: "vitrine_categoria_capa_modelo_id_fkey";
						columns: ["capa_modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
				];
			};
			vitrine_config: {
				Row: {
					config_id: string;
					loja_slug: string;
					whatsapp: string | null;
					instagram: string | null;
					publicado: boolean;
					user_id: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					config_id?: string;
					loja_slug: string;
					whatsapp?: string | null;
					instagram?: string | null;
					publicado?: boolean;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					config_id?: string;
					loja_slug?: string;
					whatsapp?: string | null;
					instagram?: string | null;
					publicado?: boolean;
					user_id?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
			vitrine_secao: {
				Row: {
					secao_id: string;
					titulo: string;
					subtitulo: string | null;
					chamada: string;
					tema: string;
					ordem: number;
					ativo: boolean;
					filtro_categoria_id: string | null;
					filtro_tag_id: string | null;
					filtro_disponibilidade: string | null;
					filtro_personalizavel: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					secao_id?: string;
					titulo: string;
					subtitulo?: string | null;
					chamada?: string;
					tema?: string;
					ordem?: number;
					ativo?: boolean;
					filtro_categoria_id?: string | null;
					filtro_tag_id?: string | null;
					filtro_disponibilidade?: string | null;
					filtro_personalizavel?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					secao_id?: string;
					titulo?: string;
					subtitulo?: string | null;
					chamada?: string;
					tema?: string;
					ordem?: number;
					ativo?: boolean;
					filtro_categoria_id?: string | null;
					filtro_tag_id?: string | null;
					filtro_disponibilidade?: string | null;
					filtro_personalizavel?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "vitrine_secao_filtro_categoria_id_fkey";
						columns: ["filtro_categoria_id"];
						isOneToOne: false;
						referencedRelation: "vitrine_categoria";
						referencedColumns: ["categoria_id"];
					},
					{
						foreignKeyName: "vitrine_secao_filtro_tag_id_fkey";
						columns: ["filtro_tag_id"];
						isOneToOne: false;
						referencedRelation: "vitrine_tag";
						referencedColumns: ["tag_id"];
					},
				];
			};
			vitrine_secao_item: {
				Row: {
					secao_id: string;
					modelo_id: string;
					ordem: number;
					user_id: string | null;
					created_at: string;
				};
				Insert: {
					secao_id: string;
					modelo_id: string;
					ordem?: number;
					user_id?: string | null;
					created_at?: string;
				};
				Update: {
					secao_id?: string;
					modelo_id?: string;
					ordem?: number;
					user_id?: string | null;
					created_at?: string;
				};
				Relationships: [
					{
						foreignKeyName: "vitrine_secao_item_modelo_id_fkey";
						columns: ["modelo_id"];
						isOneToOne: false;
						referencedRelation: "modelo";
						referencedColumns: ["modelo_id"];
					},
					{
						foreignKeyName: "vitrine_secao_item_secao_id_fkey";
						columns: ["secao_id"];
						isOneToOne: false;
						referencedRelation: "vitrine_secao";
						referencedColumns: ["secao_id"];
					},
				];
			};
			vitrine_tag: {
				Row: {
					tag_id: string;
					nome: string;
					slug: string;
					tipo: string;
					ordem: number;
					ativo: boolean;
					user_id: string | null;
					deleted_at: string | null;
					created_at: string;
					updated_at: string;
				};
				Insert: {
					tag_id?: string;
					nome: string;
					slug: string;
					tipo?: string;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Update: {
					tag_id?: string;
					nome?: string;
					slug?: string;
					tipo?: string;
					ordem?: number;
					ativo?: boolean;
					user_id?: string | null;
					deleted_at?: string | null;
					created_at?: string;
					updated_at?: string;
				};
				Relationships: [];
			};
		};
		Views: Record<string, never>;
		Functions: Record<string, never>;
		Enums: {
			acerto_status_enum: "PENDENTE" | "RECEBIDO";
			canal_venda_enum: "PRESENCIAL" | "WHATSAPP" | "FEIRA" | "EVENTO" | "INSTAGRAM" | "OUTRO";
			envio_status_enum: "ABERTO" | "CONFERIDO" | "ENCERRADO";
			forma_pagamento_enum: "PIX" | "DINHEIRO" | "CARTAO" | "OUTRO";
			modelo_acerto_enum: "COMISSAO" | "VALOR_MINIMO";
			modo_valor_enum: "CALCULADO" | "MANUAL";
			preco_origem_enum: "MODELO" | "REVENDEDOR" | "MANUAL";
		};
		CompositeTypes: Record<string, never>;
	};
};

/** Atalho para a linha de uma tabela: `Row<"pedido">`. */
export type Row<T extends keyof Database["public"]["Tables"]> =
	Database["public"]["Tables"][T]["Row"];

/** Atalho para o payload de insert: `Insert<"pedido">`. */
export type Insert<T extends keyof Database["public"]["Tables"]> =
	Database["public"]["Tables"][T]["Insert"];

/** Atalho para um enum: `Enum<"modelo_acerto_enum">`. */
export type Enum<T extends keyof Database["public"]["Enums"]> =
	Database["public"]["Enums"][T];
