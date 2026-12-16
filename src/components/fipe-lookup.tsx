'use client';

import { useEffect, useState } from 'react';
import type { VehicleType } from '@/domain/quote-engine/types';

type Option = { code: string; name: string };
type FipePick = { type: VehicleType; brand: string; model: string; yearLabel: string; modelYear: number|null; fipeValueCentavos: number };

function parseBrl(value: string): number|null {
  const digits = value.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const amount = Number(digits);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}

export default function FipeLookup({ type, onSelect }: { type: VehicleType; onSelect: (result: FipePick) => void }) {
  const [brands, setBrands] = useState<Option[]>([]);
  const [models, setModels] = useState<Option[]>([]);
  const [years, setYears] = useState<Option[]>([]);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset dependent fields when vehicle type changes.
    setBrands([]); setModels([]); setYears([]); setBrand(''); setModel(''); setYear(''); setError('');
    let alive = true;
    setLoading(true);
    fetch(`/api/fipe?type=${type}&step=brands`).then(async (response) => {
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      if (alive) setBrands(payload as Option[]);
    }).catch((reason: Error) => { if (alive) setError(reason.message); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [type]);

  async function load(step: 'models'|'years', values: { brand?: string; model?: string }) {
    setLoading(true); setError('');
    const query = new URLSearchParams({ type, step, ...(values.brand ? { brand: values.brand } : {}), ...(values.model ? { model: values.model } : {}) });
    try {
      const response = await fetch(`/api/fipe?${query}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      if (step === 'models') setModels(payload as Option[]); else setYears(payload as Option[]);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Falha na consulta FIPE.'); }
    finally { setLoading(false); }
  }

  async function chooseYear(code: string) {
    setYear(code); setLoading(true); setError('');
    const query = new URLSearchParams({ type, step: 'price', brand, model, year: code });
    try {
      const response = await fetch(`/api/fipe?${query}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      const value = parseBrl(payload.price ?? '');
      if (value == null) throw new Error('A FIPE não retornou um valor válido. Informe-o manualmente.');
      const yearLabel = years.find((option) => option.code === code)?.name ?? '';
      const yearMatch = yearLabel.match(/\b(19|20)\d{2}\b/);
      onSelect({ type, brand: brands.find((option) => option.code === brand)?.name ?? '', model: models.find((option) => option.code === model)?.name ?? '', yearLabel, modelYear: yearMatch ? Number(yearMatch[0]) : null, fipeValueCentavos: value });
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Falha na consulta FIPE.'); }
    finally { setLoading(false); }
  }

  return <div className="fipe-box">
    <div className="section-heading"><div><h3>Buscar valor na FIPE</h3><p>Preencha os seletores em sequência. A busca é opcional.</p></div>{loading && <span className="pill">Consultando…</span>}</div>
    <div className="form-grid">
      <label className="field"><span>Marca FIPE</span><select value={brand} disabled={loading || brands.length === 0} onChange={(event) => { setBrand(event.target.value); setModel(''); setYear(''); setModels([]); setYears([]); if (event.target.value) void load('models', { brand: event.target.value }); }}><option value="">Selecione a marca</option>{brands.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}</select></label>
      <label className="field"><span>Modelo FIPE</span><select value={model} disabled={!brand || loading} onChange={(event) => { setModel(event.target.value); setYear(''); setYears([]); if (event.target.value) void load('years', { brand, model: event.target.value }); }}><option value="">Selecione o modelo</option>{models.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}</select></label>
      <label className="field"><span>Ano / versão FIPE</span><select value={year} disabled={!model || loading} onChange={(event) => void chooseYear(event.target.value)}><option value="">Selecione o ano</option>{years.map((option) => <option key={option.code} value={option.code}>{option.name}</option>)}</select></label>
    </div>
    {error && <p className="form-error" role="status">{error}</p>}
  </div>;
}
