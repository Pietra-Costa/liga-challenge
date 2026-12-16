import type { ChallengeData, QuoteInput, QuoteOk, QuoteOutside, QuoteResult } from '@/domain/quote-engine/types';
import type { CustomerValues, VehicleValues } from '@/server/shared-types';

export function makeProposalSnapshot(
  result: QuoteResult,
  customer: CustomerValues,
  vehicle: VehicleValues,
  input: QuoteInput,
  data: ChallengeData,
  createdAt: string,
  createdBy: { id: string; name: string },
) {
  const regionalName = data.regionais.find((regional) => regional.id === ('regional' in result ? result.regional : ''))?.nome ?? '';
  const table = data.tabelas.find((item) => item.id === ('tabela' in result ? result.tabela : ''));
  const vehicleSnapshot = {
    plate: vehicle.plate.toUpperCase().replace(/[^A-Z0-9]/g, ''),
    type: vehicle.type,
    brand: vehicle.brand,
    model: vehicle.model,
    version: vehicle.version,
    modelYear: vehicle.modelYear,
    circulationUf: vehicle.circulationUf.toUpperCase(),
    fipeValueCentavos: vehicle.fipeValueCentavos,
  };

  if (result.status === 'erro') throw new Error('Não é possível emitir uma cotação com erro de entrada.');
  if (result.status === 'fora_da_tabela') {
    const outside = result as QuoteOutside;
    return {
      schemaVersion: 1, createdAt, createdBy, validUntil: null, status: 'fora_da_tabela' as const,
      customer, vehicle: vehicleSnapshot, regionalId: outside.regional, regionalName,
      tableId: outside.tabela, tableName: table?.nome ?? outside.tabela,
      categoryId: outside.categoria, reason: outside.motivo, reasonMessage: outside.mensagem,
      ceilingCentavos: outside.teto_centavos, coveredFromYear: outside.cobre_desde,
      fipeValueCentavos: vehicle.fipeValueCentavos, selectedPlanId: null, plans: [],
      participation: null, trackerRequired: null,
    };
  }

  const ok = result as QuoteOk;
  const selected = ok.planos.find((plan) => plan.selecionado);
  return {
    schemaVersion: 1, createdAt, createdBy, validUntil: ok.valida_ate, status: 'ok' as const,
    customer, vehicle: vehicleSnapshot,
    regionalId: ok.regional, regionalName,
    tableId: ok.tabela, tableName: table?.nome ?? ok.tabela,
    categoryId: ok.categoria, categoryName: data.categorias.find((category) => category.id === ok.categoria)?.nome ?? ok.categoria,
    tier: { fipeFromCentavos: ok.faixa[0], fipeToCentavos: ok.faixa[1] },
    fipeValueCentavos: vehicle.fipeValueCentavos,
    participation: { kind: ok.participacao.tipo === 'fixa' ? 'fixed' as const : 'percent' as const, bps: ok.participacao.bps, valueCentavos: ok.participacao.valor_centavos },
    trackerRequired: ok.cobra_rastreador,
    adhesionOriginalCentavos: selected?.adesao_original_centavos ?? ok.planos[0]?.adesao_original_centavos ?? 0,
    adhesionFinalCentavos: ok.adesao_final_centavos,
    selectedPlanId: input.plano ?? null,
    couponPercent: input.cupom_pct ?? null,
    plans: ok.planos.map((plan) => ({
      id: plan.plano,
      name: data.planos.find((item) => item.id === plan.plano)?.nome ?? plan.plano,
      selected: plan.selecionado,
      services: plan.servicos,
      addons: plan.adicionais.map((addon) => ({ id: addon.id, name: addon.nome, priceCentavos: addon.preco_centavos, selected: addon.marcado })),
      monthlyOriginalCentavos: plan.mensalidade_original_centavos,
      addonsCentavos: plan.adicionais_centavos,
      couponPercent: plan.cupom_pct,
      monthlyFinalCentavos: plan.mensalidade_final_centavos,
      adhesionOriginalCentavos: plan.adesao_original_centavos,
      adhesionFinalCentavos: plan.adesao_final_centavos,
    })),
  };
}
