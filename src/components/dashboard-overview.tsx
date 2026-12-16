'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type NegotiationRow = { id: string; stage: string; created_at: string; customers?: { name?: string }|null; quotes?: Array<{ quote_number: string|null; status: string }> };
const stageLabel: Record<string,string> = { novo_lead: 'Novo lead', cotacao: 'Cotação', em_negociacao: 'Em negociação', venda: 'Venda', perdida: 'Perdida' };

export default function DashboardOverview({ name }: { name: string }) {
  const [rows, setRows] = useState<NegotiationRow[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { fetch('/api/negotiations').then(async (response) => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error); setRows(payload); }).catch((reason) => setError(reason instanceof Error ? reason.message : 'Falha ao carregar o painel.')); }, []);
  const open = rows.filter((row) => !['venda','perdida'].includes(row.stage)).length;
  const sent = rows.filter((row) => row.quotes?.some((quote) => quote.status === 'ok')).length;
  const sales = rows.filter((row) => row.stage === 'venda').length;
  return <>
    <div className="page-heading"><div><p className="eyebrow">QUARTA-FEIRA · 16 DE DEZEMBRO</p><h1>Olá, {name.split(' ')[0]}</h1><p>Acompanhe suas negociações e continue de onde parou.</p></div><div className="heading-actions"><Link className="button button-primary" href="/negociacoes/nova">+ Nova negociação</Link></div></div>
    <div className="grid stats-grid"><article className="card stat-card"><span className="stat-label">Negociações abertas</span><strong>{open}</strong><span className="muted">Em andamento</span></article><article className="card stat-card"><span className="stat-label">Propostas cotadas</span><strong>{sent}</strong><span className="muted">Com planos disponíveis</span></article><article className="card stat-card"><span className="stat-label">Vendas</span><strong>{sales}</strong><span className="muted">Etapa concluída</span></article></div>
    <section className="card card-pad"><div className="section-heading"><div><h2>Negociações recentes</h2><p>Atualizado conforme o seu funil.</p></div><Link className="table-link" href="/negociacoes">Ver todas →</Link></div>
      {error && <p className="notice notice-error" role="alert">{error}</p>}
      {!rows.length && !error ? <div className="empty-panel"><img src="/brand/logos/logo-symbol.svg" alt="" /><h3>Seu funil começa com uma conversa</h3><p>Cadastre um cliente e consulte os planos indicados para o veículo.</p><Link className="button button-secondary" href="/negociacoes/nova">Criar negociação</Link></div> : <div className="table-wrap"><table><thead><tr><th>Cliente</th><th>Etapa</th><th>Proposta</th><th>Atualizada</th></tr></thead><tbody>{rows.slice(0,6).map((row) => <tr key={row.id}><td>{row.customers?.name ?? 'Cliente'}</td><td><span className="pill">{stageLabel[row.stage] ?? row.stage}</span></td><td>{row.quotes?.[0]?.quote_number ?? '—'}</td><td>{new Date(row.created_at).toLocaleDateString('pt-BR')}</td></tr>)}</tbody></table></div>}
    </section>
  </>;
}
