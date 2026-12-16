import { describe, expect, it } from 'vitest';
import { calculateQuote, challengeData, normalizeVehicleName } from './engine';
import type { QuoteInput } from './types';

describe('quote engine conference cases', () => {
  for (const testCase of challengeData.casos_de_conferencia.casos) {
    it(`${testCase.id}: ${String(testCase.esperado.status)}`, () => {
      const result = calculateQuote(testCase.entrada);
      expect(result).toMatchObject(testCase.esperado);
    });
  }
});

describe('quote engine edge cases', () => {
  const baseInput: QuoteInput = {
    data: '2026-12-14', base: 'ligados-internos', uf: 'SP', tipo: 'carro',
    marca: 'Hyundai', modelo: 'Creta Attitude 1.6 16V Flex Aut.', ano_modelo: 2018,
    valor_fipe_centavos: 7_782_900,
  };

  it('normalizes accents and punctuation according to the pricing list rules', () => {
    expect(normalizeVehicleName('VW - VolksWagen')).toBe('VWVOLKSWAGEN');
    expect(normalizeVehicleName('Toro Freedom 2.0 16V')).toBe('TOROFREEDOM2016V');
  });

  it('uses the most recent applicable table when effective periods overlap', () => {
    const result = calculateQuote({ ...baseInput, data: '2026-09-25' });
    expect(result.status).toBe('ok');
    if (result.status === 'ok') expect(result.tabela).toBe('sudeste-2026-09-18');
  });

  it('requires UF for a base covering multiple regionals', () => {
    const result = calculateQuote({ ...baseInput, uf: null });
    expect(result).toMatchObject({ status: 'erro', codigo: 'uf_obrigatoria' });
  });

  it('rejects an invalid coupon and a negative negotiated adhesion', () => {
    expect(calculateQuote({ ...baseInput, cupom_pct: 7 })).toMatchObject({ status: 'erro', codigo: 'entrada_invalida' });
    expect(calculateQuote({ ...baseInput, adesoes: { essencial: -1 } })).toMatchObject({ status: 'erro', codigo: 'entrada_invalida' });
  });

  it('does not apply a coupon to adhesion or participation', () => {
    const full = calculateQuote({ ...baseInput, plano: 'essencial', cupom_pct: 10, adesoes: { essencial: 12_345 } });
    expect(full.status).toBe('ok');
    if (full.status === 'ok') {
      expect(full.planos[0].adesao_final_centavos).toBe(12_345);
      expect(full.adesao_final_centavos).toBe(12_345);
      expect(full.participacao.valor_centavos).toBe(544_803);
    }
  });
});
