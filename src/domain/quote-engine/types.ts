export type VehicleType = 'carro' | 'moto' | 'caminhao';

export type QuoteInput = {
  data: string;
  base: string;
  uf?: string | null;
  tipo: VehicleType;
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number;
  plano?: string | null;
  adicionais?: Readonly<Record<string, readonly string[]>>;
  adesoes?: Readonly<Record<string, number>>;
  cupom_pct?: number | null;
};

export type QuoteErrorCode =
  | 'entrada_invalida'
  | 'base_inexistente'
  | 'uf_obrigatoria'
  | 'uf_sem_regional'
  | 'regional_fora_da_base'
  | 'sem_tabela_vigente'
  | 'sem_plano_na_faixa'
  | 'plano_indisponivel'
  | 'adicionais_conflitantes';

export type QuoteError = {
  status: 'erro';
  codigo: QuoteErrorCode;
  mensagem: string;
  campo?: string;
};

export type OutsideReason = 'nao_coberto' | 'ano_nao_coberto' | 'sem_faixa' | 'acima_do_teto';

export type PlanQuote = {
  plano: string;
  nome_plano: string;
  selecionado: boolean;
  servicos: Array<{ nome: string; detalhe?: string }>;
  qtd_servicos: number;
  adicionais: Array<{ id: string; nome: string; preco_centavos: number; marcado: boolean }>;
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: number | null;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
};

export type QuoteOutside = {
  status: 'fora_da_tabela';
  regional: string;
  tabela: string;
  categoria: string | null;
  motivo: OutsideReason;
  teto_centavos: number | null;
  cobre_desde: number | null;
  mensagem: string;
};

export type QuoteOk = {
  status: 'ok';
  regional: string;
  tabela: string;
  faixa: [number, number];
  categoria: string;
  participacao: { tipo: 'fixa' | 'percentual'; bps: number | null; valor_centavos: number };
  cobra_rastreador: boolean;
  adesao_final_centavos: number;
  planos: PlanQuote[];
  valida_ate: string;
};

export type QuoteResult = QuoteError | QuoteOutside | QuoteOk;

export type ChallengeData = {
  regionais: Array<{ id: string; nome: string; ufs: string[] }>;
  bases: Array<{ id: string; nome: string; publico?: string; regionais: string[] }>;
  categorias: Array<{ id: string; nome: string; tipo_veiculo: VehicleType; desempate: number }>;
  servicos: Array<{ id: string; nome: string; tipo?: string }>;
  adicionais: Array<{ id: string; nome: string; preco_centavos: number; conflita_com: string[] }>;
  planos: Array<{
    id: string; nome: string; descricao?: string; tipo_veiculo: VehicleType; ordem: number;
    regionais: string[];
    composicao: Record<string, {
      servicos: Array<{ servico: string; detalhe?: string }>;
      adicionais: Array<{ adicional: string; preco_centavos: number }>;
    }>;
  }>;
  tabelas: Array<{
    id: string; regional: string; nome: string; vigente_de: string; vigente_ate: string | null;
    adesao_padrao_centavos: number; lista_de_veiculos: string;
    teto_centavos: Record<string, number>;
    faixas: Array<{
      categoria: string; fipe_de_centavos: number; fipe_ate_centavos: number;
      adesao_centavos: number | null;
      participacao: { tipo: 'fixa'; centavos: number } | { tipo: 'percentual'; bps: number };
      cobra_rastreador: boolean; mensalidades: Record<string, number>;
    }>;
  }>;
  listas_de_veiculos: Record<string, Record<string, Array<{
    marca: string; ano_minimo: number | null; familias: string[]; versoes: string[];
  }>>>;
  casos_de_conferencia: { casos: Array<{ id: string; entrada: QuoteInput; esperado: Record<string, unknown> }> };
};
