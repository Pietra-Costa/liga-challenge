'use client';

import Loader from '@/components/ui/loader';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type Row = { id: string; stage: string; created_at: string; customers?: { name?: string; phone?: string }|null; vehicles?: { data?: { brand?: string; model?: string; plate?: string } }|null; quotes?: Array<{ quote_number: string|null; status: string }> };
const stages: Record<string,string> = { novo_lead:'Novo lead', cotacao:'Cotação', em_negociacao:'Em negociação', venda:'Venda', perdida:'Perdida' };
export default function NegotiationsList() {
  const [rows,setRows] = useState<Row[]>([]); const [error,setError]=useState(''); const [loading,setLoading]=useState(true);
  useEffect(()=>{ fetch('/api/negotiations').then(async(response)=>{const payload=await response.json();if(!response.ok)throw new Error(payload.error);setRows(payload);}).catch((reason)=>setError(reason instanceof Error?reason.message:'Falha ao carregar.')).finally(()=>setLoading(false)); },[]);
  return <section className="card card-pad"><div className="section-heading"><div><h2>Todas as negociações</h2><p>Os registros ficam associados ao vendedor responsável.</p></div><span className="pill">{rows.length} registros</span></div>{error&&<p className="notice notice-error" role="alert">{error}</p>}{loading?<Loader label="Carregando seus dados" compact/>:rows.length===0?<div className="empty-panel"><h3>Nenhuma negociação ainda</h3><p>Comece criando um cliente e adicionando os dados do veículo.</p><Link className="button button-secondary" href="/negociacoes/nova">Criar primeira negociação</Link></div>:<div className="table-wrap"><table><thead><tr><th>Cliente</th><th>Veículo</th><th>Etapa</th><th>Cotação</th><th>Contato</th></tr></thead><tbody>{rows.map((row)=><tr key={row.id}><td><strong>{row.customers?.name}</strong><br/><small className="muted">{new Date(row.created_at).toLocaleDateString('pt-BR')}</small></td><td>{row.vehicles?.data?.brand} {row.vehicles?.data?.model}<br/><small className="muted">{row.vehicles?.data?.plate}</small></td><td><span className="pill">{stages[row.stage]??row.stage}</span></td><td>{row.quotes?.[0]?.quote_number??'—'}</td><td>{row.customers?.phone}</td></tr>)}</tbody></table></div>}</section>;
}
