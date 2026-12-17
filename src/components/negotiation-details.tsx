'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import Loader from '@/components/ui/loader';

type Snapshot = {
  status?: 'ok'|'fora_da_tabela'; customer?: { name?: string; phone?: string; email?: string };
  vehicle?: { plate?: string; brand?: string; model?: string; modelYear?: number|null; circulationUf?: string; fipeValueCentavos?: number };
  selectedPlanId?: string|null; plans?: Array<{ id: string; name: string; selected: boolean; monthlyFinalCentavos: number; adhesionFinalCentavos: number }>;
  participation?: { valueCentavos: number }|null; validUntil?: string|null; reasonMessage?: string;
};
type Quote = { id: string; quote_number: string|null; status: string; created_at: string; public_token: string; snapshot: Snapshot };
type Negotiation = { id: string; stage: string; base_id: string; uf: string; created_at: string; updated_at: string; customers: { name?: string; phone?: string; email?: string }|null; vehicles: { data?: { plate?: string; brand?: string; model?: string; modelYear?: number|null; circulationUf?: string; fipeValueCentavos?: number } }|null; quotes: Quote[] };

const stages: Record<string, string> = { novo_lead: 'Novo lead', cotacao: 'Cotação', em_negociacao: 'Em negociação', venda: 'Venda', perdida: 'Perdida' };
const money = (value?: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((value ?? 0) / 100);
const date = (value?: string|null) => value ? new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR') : '—';

export default function NegotiationDetails({ id }: { id: string }) {
  const [data, setData] = useState<Negotiation|null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const response = await fetch(`/api/negotiations/${id}`);
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      setData(payload as Negotiation);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível carregar a negociação.'); }
  }, [id]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  if (error) return <p className="notice notice-error" role="alert">{error}</p>;
  if (!data) return <Loader label="Abrindo negociação" />;

  const quote = data.quotes[0];
  const snapshot = quote?.snapshot;
  const selectedPlan = snapshot?.plans?.find((plan) => plan.selected) ?? snapshot?.plans?.find((plan) => plan.id === snapshot?.selectedPlanId);
  const vehicle = snapshot?.vehicle ?? data.vehicles?.data;
  const customer = snapshot?.customer ?? data.customers;

  return <section className="stack negotiation-details">
    <div className="heading-actions"><Link className="button button-ghost" href="/pipeline">← Voltar ao funil</Link>{quote?.public_token && <a className="button button-outline" href={`/proposta/${quote.public_token}`} target="_blank" rel="noreferrer">Abrir proposta ↗</a>}</div>
    <section className="card card-pad">
      <div className="section-heading"><div><p className="eyebrow">NEGOCIAÇÃO</p><h2>{customer?.name ?? 'Cliente'}</h2><p>Criada em {date(data.created_at)} · atualizada em {date(data.updated_at)}</p></div><span className="pill">{stages[data.stage] ?? data.stage}</span></div>
      <div className="detail-grid">
        <div><span>Celular</span><strong>{customer?.phone ?? '—'}</strong></div><div><span>E-mail</span><strong>{customer?.email ?? '—'}</strong></div>
        <div><span>Veículo</span><strong>{vehicle?.brand} {vehicle?.model}</strong></div><div><span>Placa</span><strong>{vehicle?.plate ?? '—'}</strong></div>
        <div><span>Ano / UF</span><strong>{vehicle?.modelYear ?? '—'} · {vehicle?.circulationUf ?? data.uf}</strong></div><div><span>FIPE</span><strong>{money(vehicle?.fipeValueCentavos)}</strong></div>
      </div>
    </section>
    {!quote ? <section className="notice notice-warn">Esta negociação ainda não tem cotação emitida.</section> : <section className="card card-pad">
      <div className="section-heading"><div><p className="eyebrow">COTAÇÃO</p><h2>{quote.quote_number ?? 'Em processamento'}</h2><p>Retrato imutável gerado em {date(quote.created_at)}.</p></div>{snapshot?.status === 'fora_da_tabela' ? <span className="pill pill-warn">Fora da tabela</span> : <span className="pill">Válida até {date(snapshot?.validUntil)}</span>}</div>
      {snapshot?.status === 'fora_da_tabela' ? <p className="notice notice-warn">{snapshot.reasonMessage ?? 'Veículo fora da tabela.'}</p> : <div className="detail-grid quote-detail-grid"><div><span>Plano escolhido</span><strong>{selectedPlan?.name ?? 'Nenhum plano escolhido'}</strong></div><div><span>Mensalidade</span><strong>{selectedPlan ? `${money(selectedPlan.monthlyFinalCentavos)} / mês` : '—'}</strong></div><div><span>Adesão</span><strong>{selectedPlan ? money(selectedPlan.adhesionFinalCentavos) : '—'}</strong></div><div><span>Participação</span><strong>{money(snapshot?.participation?.valueCentavos)}</strong></div></div>}
    </section>}
  </section>;
}
