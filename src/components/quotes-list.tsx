'use client';

import Loader from '@/components/ui/loader';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type QuoteRow = { id: string; quote_number: string; status: string; created_at: string; public_token: string; snapshot: { customer?: { name?: string }; vehicle?: { brand?: string; model?: string }; validUntil?: string|null; reasonMessage?: string; plans?: Array<{selected?:boolean;monthlyFinalCentavos?:number}> }; negotiations?: { stage?: string }|null };
const money = (value: number) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value/100);
export default function QuotesList() {
  const [rows,setRows]=useState<QuoteRow[]>([]); const [loading,setLoading]=useState(true); const [error,setError]=useState('');
  useEffect(()=>{fetch('/api/quotes').then(async(response)=>{const payload=await response.json();if(!response.ok)throw new Error(payload.error);setRows(payload);}).catch((reason)=>setError(reason instanceof Error?reason.message:'Falha ao carregar cotações.')).finally(()=>setLoading(false));},[]);
  return <section className="card card-pad"><div className="section-heading"><div><h2>Propostas emitidas</h2><p>Os valores exibidos permanecem como foram salvos.</p></div><span className="pill">{rows.length} cotações</span></div>{error&&<p className="notice notice-error" role="alert">{error}</p>}{loading?<Loader label="Carregando seus dados" compact/>:!rows.length?<div className="empty-panel"><h3>Nenhuma cotação emitida</h3><p>As propostas salvas aparecerão aqui.</p><Link className="button button-secondary" href="/negociacoes/nova">Nova negociação</Link></div>:<div className="table-wrap"><table><thead><tr><th>Número</th><th>Cliente</th><th>Veículo</th><th>Condição</th><th>Validade</th><th>Ações</th></tr></thead><tbody>{rows.map((row)=><tr key={row.id}><td><strong>{row.quote_number}</strong><br/><small className="muted">{new Date(row.created_at).toLocaleDateString('pt-BR')}</small></td><td>{row.snapshot.customer?.name}</td><td>{row.snapshot.vehicle?.brand} {row.snapshot.vehicle?.model}</td><td>{row.status==='ok'?<span className="money">{money(row.snapshot.plans?.find((plan)=>plan.selected)?.monthlyFinalCentavos??0)} / mês</span>:<span className="pill pill-warn">Fora da tabela</span>}</td><td>{row.snapshot.validUntil?new Date(`${row.snapshot.validUntil}T12:00:00`).toLocaleDateString('pt-BR'):'—'}</td><td><div className="row-actions"><a className="table-link" href={`/proposta/${row.public_token}`} target="_blank" rel="noreferrer">Abrir proposta ↗</a><button className="text-button" onClick={()=>void navigator.clipboard.writeText(`${window.location.origin}/proposta/${row.public_token}`)}>Copiar link</button></div></td></tr>)}</tbody></table></div>}</section>;
}
