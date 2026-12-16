import rawData from '../../../data/dados.json';
import type { ChallengeData, OutsideReason, PlanQuote, QuoteInput, QuoteResult } from './types';

export const challengeData = rawData as unknown as ChallengeData;

export function normalizeVehicleName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleUpperCase('pt-BR')
    .replace(/[^A-Z0-9]/g, '');
}

function roundHalfUp(numerator: number, denominator: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || numerator < 0 || denominator <= 0) {
    throw new RangeError('Valores inválidos para arredondamento monetário.');
  }
  const n = BigInt(numerator);
  const d = BigInt(denominator);
  return Number((2n * n + d) / (2n * d));
}

function error(codigo: Extract<QuoteResult, { status: 'erro' }>['codigo'], mensagem: string, campo?: string): QuoteResult {
  return { status: 'erro', codigo, mensagem, ...(campo ? { campo } : {}) };
}

function addDays(date: string, days: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== date) return null;
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

function findCategory(data: ChallengeData, tableId: string, input: QuoteInput): { id: string; minimumYear: number | null } | null {
  if (input.tipo === 'caminhao') return { id: 'caminhao', minimumYear: null };

  const candidates = input.tipo === 'moto'
    ? ['moto']
    : ['carro', 'importado', 'caminhonete_especial', 'van'];
  const list = data.listas_de_veiculos[tableId];
  if (!list) return null;

  const brand = normalizeVehicleName(input.marca);
  const model = normalizeVehicleName(input.modelo);
  const ranked: Array<{ id: string; minimumYear: number | null; exact: boolean; familyLength: number }> = [];

  for (const categoryId of candidates) {
    for (const entry of list[categoryId] ?? []) {
      if (normalizeVehicleName(entry.marca) !== brand) continue;
      const exact = entry.versoes.some((version) => normalizeVehicleName(version) === model);
      const familyLength = exact ? 0 : entry.familias
        .map(normalizeVehicleName)
        .filter((family) => family.length > 0 && model.startsWith(family))
        .reduce((longest, family) => Math.max(longest, family.length), 0);
      if (exact || familyLength > 0) ranked.push({ id: categoryId, minimumYear: entry.ano_minimo, exact, familyLength });
    }
  }

  ranked.sort((a, b) => {
    if (a.exact !== b.exact) return a.exact ? -1 : 1;
    if (a.familyLength !== b.familyLength) return b.familyLength - a.familyLength;
    const aTie = data.categorias.find((category) => category.id === a.id)?.desempate ?? Number.MAX_SAFE_INTEGER;
    const bTie = data.categorias.find((category) => category.id === b.id)?.desempate ?? Number.MAX_SAFE_INTEGER;
    return aTie - bTie;
  });

  const first = ranked[0];
  return first ? { id: first.id, minimumYear: first.minimumYear } : null;
}

export function calculateQuote(input: QuoteInput, data: ChallengeData = challengeData): QuoteResult {
  if (!input || !input.data || !input.base || !input.tipo || !input.marca?.trim() || !input.modelo?.trim()) {
    return error('entrada_invalida', 'Preencha os dados obrigatórios do veículo e da cotação.');
  }
  if (!Number.isSafeInteger(input.valor_fipe_centavos) || input.valor_fipe_centavos < 0) {
    return error('entrada_invalida', 'Informe um valor FIPE válido em centavos.', 'valor_fipe_centavos');
  }
  const validUntil = addDays(input.data, 7);
  if (!validUntil) return error('entrada_invalida', 'Informe uma data válida para a cotação.', 'data');
  if (input.cupom_pct != null && ![5, 10, 15].includes(input.cupom_pct)) {
    return error('entrada_invalida', 'O cupom deve ser de 5%, 10% ou 15%.', 'cupom_pct');
  }

  const base = data.bases.find((item) => item.id === input.base);
  if (!base) return error('base_inexistente', 'A base selecionada não existe.', 'base');

  let regionalId: string | undefined;
  if (input.uf?.trim()) {
    const uf = input.uf.trim().toLocaleUpperCase('pt-BR');
    regionalId = data.regionais.find((regional) => regional.ufs.some((item) => item.toUpperCase() === uf))?.id;
    if (!regionalId) return error('uf_sem_regional', 'Não há regional cadastrada para este estado.', 'uf');
  } else if (base.regionais.length === 1) {
    regionalId = base.regionais[0];
  } else {
    return error('uf_obrigatoria', 'Escolha o estado de circulação do veículo.', 'uf');
  }
  if (!base.regionais.includes(regionalId)) {
    return error('regional_fora_da_base', 'A base selecionada não atende a regional deste veículo.', 'base');
  }

  const activeTables = data.tabelas
    .filter((table) => table.regional === regionalId && table.vigente_de <= input.data && (!table.vigente_ate || input.data <= table.vigente_ate))
    .sort((a, b) => b.vigente_de.localeCompare(a.vigente_de));
  const table = activeTables[0];
  if (!table) return error('sem_tabela_vigente', 'Não há tabela de preços vigente para esta regional e data.');

  const matchedCategory = findCategory(data, table.id, input);
  if (!matchedCategory) {
    return {
      status: 'fora_da_tabela', regional: regionalId, tabela: table.id, categoria: null,
      motivo: 'nao_coberto', teto_centavos: null, cobre_desde: null,
      mensagem: 'Sem plano disponível para esse veículo.',
    };
  }
  const categoryId = matchedCategory.id;
  if (matchedCategory.minimumYear != null && input.ano_modelo != null && input.ano_modelo < matchedCategory.minimumYear) {
    return {
      status: 'fora_da_tabela', regional: regionalId, tabela: table.id, categoria: categoryId,
      motivo: 'ano_nao_coberto', teto_centavos: table.teto_centavos[categoryId] ?? null,
      cobre_desde: matchedCategory.minimumYear,
      mensagem: `Esta categoria cobre veículos a partir do ano ${matchedCategory.minimumYear}.`,
    };
  }

  const tiers = table.faixas.filter((tier) => tier.categoria === categoryId);
  const ceiling = table.teto_centavos[categoryId] ?? (tiers.length ? Math.max(...tiers.map((tier) => tier.fipe_ate_centavos)) : null);
  if (tiers.length === 0) {
    return {
      status: 'fora_da_tabela', regional: regionalId, tabela: table.id, categoria: categoryId,
      motivo: 'sem_faixa', teto_centavos: ceiling, cobre_desde: null,
      mensagem: 'Esta categoria ainda não possui faixas de preço configuradas.',
    };
  }
  if (ceiling != null && input.valor_fipe_centavos > ceiling) {
    return {
      status: 'fora_da_tabela', regional: regionalId, tabela: table.id, categoria: categoryId,
      motivo: 'acima_do_teto', teto_centavos: ceiling, cobre_desde: null,
      mensagem: `O valor FIPE está acima do teto de ${ceiling} centavos desta categoria.`,
    };
  }
  const tier = tiers.find((item) => input.valor_fipe_centavos >= item.fipe_de_centavos && input.valor_fipe_centavos <= item.fipe_ate_centavos);
  if (!tier) {
    return {
      status: 'fora_da_tabela', regional: regionalId, tabela: table.id, categoria: categoryId,
      motivo: 'sem_faixa' as OutsideReason, teto_centavos: ceiling, cobre_desde: null,
      mensagem: 'Não existe faixa de preço configurada para este valor FIPE.',
    };
  }

  const planRows = data.planos
    .filter((plan) => plan.regionais.includes(regionalId!) && tier.mensalidades[plan.id] != null)
    .sort((a, b) => a.ordem - b.ordem);
  if (planRows.length === 0) return error('sem_plano_na_faixa', 'Não há plano disponível nesta faixa de preço.');
  if (input.plano && !planRows.some((plan) => plan.id === input.plano)) {
    return error('plano_indisponivel', 'O plano selecionado não está disponível para esta faixa.', 'plano');
  }

  const participation = tier.participacao.tipo === 'fixa'
    ? { tipo: 'fixa' as const, bps: null, valor_centavos: tier.participacao.centavos }
    : { tipo: 'percentual' as const, bps: tier.participacao.bps, valor_centavos: roundHalfUp(input.valor_fipe_centavos * tier.participacao.bps, 10_000) };
  const addonCatalog = new Map(data.adicionais.map((addon) => [addon.id, addon]));
  const quotes: PlanQuote[] = [];

  for (const plan of planRows) {
    const composition = plan.composicao[regionalId];
    const services = (composition?.servicos ?? []).map((item) => {
      const service = data.servicos.find((entry) => entry.id === item.servico);
      return { nome: service?.nome ?? item.servico, ...(item.detalhe ? { detalhe: item.detalhe } : {}) };
    });
    const offered = composition?.adicionais ?? [];
    const requestedIds = [...new Set(input.adicionais?.[plan.id] ?? [])];
    const selectedIds = requestedIds.filter((id) => offered.some((item) => item.adicional === id));
    for (let i = 0; i < selectedIds.length; i += 1) {
      const addon = addonCatalog.get(selectedIds[i]);
      if (addon && addon.conflita_com.some((conflict) => selectedIds.includes(conflict))) {
        return error('adicionais_conflitantes', `Os adicionais selecionados para ${plan.nome} não podem ser combinados.`, 'adicionais');
      }
    }
    const addons = offered.map((item) => ({
      id: item.adicional,
      nome: addonCatalog.get(item.adicional)?.nome ?? item.adicional,
      preco_centavos: item.preco_centavos,
      marcado: selectedIds.includes(item.adicional),
    }));
    const addonsTotal = addons.reduce((total, addon) => total + (addon.marcado ? addon.preco_centavos : 0), 0);
    const monthlyOriginal = tier.mensalidades[plan.id];
    const coupon = input.cupom_pct ?? null;
    const monthlyFinal = coupon == null
      ? monthlyOriginal + addonsTotal
      : roundHalfUp((monthlyOriginal + addonsTotal) * (100 - coupon), 100);
    const adhesionOriginal = tier.adesao_centavos ?? table.adesao_padrao_centavos;
    const negotiatedAdhesion = input.adesoes?.[plan.id] ?? adhesionOriginal;
    if (!Number.isSafeInteger(negotiatedAdhesion) || negotiatedAdhesion < 0) {
      return error('entrada_invalida', 'A adesão combinada não pode ser negativa.', 'adesoes');
    }
    quotes.push({
      plano: plan.id,
      nome_plano: plan.nome,
      selecionado: input.plano === plan.id,
      servicos: services,
      qtd_servicos: services.length,
      adicionais: addons,
      adicionais_marcados: selectedIds.sort(),
      mensalidade_original_centavos: monthlyOriginal,
      adicionais_centavos: addonsTotal,
      cupom_pct: coupon,
      mensalidade_final_centavos: monthlyFinal,
      adesao_original_centavos: adhesionOriginal,
      adesao_final_centavos: negotiatedAdhesion,
    });
  }

  const selectedQuote = quotes.find((plan) => plan.selecionado);
  return {
    status: 'ok', regional: regionalId, tabela: table.id,
    faixa: [tier.fipe_de_centavos, tier.fipe_ate_centavos], categoria: categoryId,
    participacao: participation, cobra_rastreador: tier.cobra_rastreador,
    adesao_final_centavos: selectedQuote?.adesao_final_centavos ?? (tier.adesao_centavos ?? table.adesao_padrao_centavos),
    planos: quotes, valida_ate: validUntil,
  };
}
