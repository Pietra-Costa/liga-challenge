'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import Loader from '@/components/ui/loader';

type Stage = 'novo_lead'|'cotacao'|'em_negociacao'|'venda'|'perdida';
type Row = { id:string; stage:Stage; customers?:{name?:string;phone?:string}|null; vehicles?:{data?:{brand?:string;model?:string;plate?:string}}|null; quotes?:Array<{quote_number:string|null;status:string}>; updated_at:string };
const columns: Array<{id:Stage;label:string}> = [{id:'novo_lead',label:'Novo lead'},{id:'cotacao',label:'Cotação'},{id:'em_negociacao',label:'Em negociação'},{id:'venda',label:'Venda'},{id:'perdida',label:'Perdida'}];

export default function PipelineBoard() {
  const [rows,setRows]=useState<Row[]>([]); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState<string|null>(null); const [error,setError]=useState('');
  const [dragged,setDragged]=useState<string|null>(null);
  const load=useCallback(async()=>{setLoading(true);try{const response=await fetch('/api/negotiations');const payload=await response.json();if(!response.ok)throw new Error(payload.error);setRows(payload);}catch(reason){setError(reason instanceof Error?reason.message:'Não foi possível carregar o funil.');}finally{setLoading(false);}},[]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch the initial pipeline once mounted.
  useEffect(()=>{void load();},[load]);
  async function move(id:string,stage:Stage){
    const row=rows.find(item=>item.id===id); if(!row||row.stage===stage)return;
    setError(''); setRows(current=>current.map(item=>item.id===id?{...item,stage}:item)); setSaving(id);
    try{const response=await fetch(`/api/negotiations/${id}/stage`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({stage})});const payload=await response.json();if(!response.ok)throw new Error(payload.error);setRows(current=>current.map(item=>item.id===id?{...item,stage:payload.stage}:item));}
    catch(reason){setRows(current=>current.map(item=>item.id===id?{...item,stage:row.stage}:item));setError(reason instanceof Error?reason.message:'Não foi possível mover o cartão.');}
    finally{setSaving(null);}
  }
  return <>
    {error && <p className="notice notice-error" role="alert">{error}</p>}
    {loading ? <Loader label="Preparando seu funil" /> : <div className="pipeline-board">
      {columns.map(column => <section className="pipeline-column" key={column.id} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); const id = event.dataTransfer.getData('text/plain') || dragged; if (id) void move(id, column.id); setDragged(null); }}>
        <header><h2>{column.label}</h2><span className="pill">{rows.filter(row => row.stage === column.id).length}</span></header>
        <div className="pipeline-cards">{rows.filter(row => row.stage === column.id).map(row => <article className={`pipeline-card${saving === row.id ? ' pipeline-card-saving' : ''}`} key={row.id} draggable onDragStart={event => { setDragged(row.id); event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('text/plain', row.id); }} onDragEnd={() => setDragged(null)}>
          <strong>{row.customers?.name || 'Cliente'}</strong><p>{row.vehicles?.data?.brand} {row.vehicles?.data?.model}</p><small>{row.customers?.phone}</small>
          {row.quotes?.[0]?.quote_number && <p className="pipeline-quote">{row.quotes[0].quote_number}</p>}
          <Link className="text-button pipeline-detail-link" draggable={false} href={`/negociacoes/${row.id}`}>Ver detalhes →</Link>
          <label className="field"><span className="sr-only">Mover negociação de {row.customers?.name}</span><select aria-label={`Etapa da negociação de ${row.customers?.name}`} value={row.stage} disabled={saving === row.id} onChange={event => void move(row.id, event.target.value as Stage)}>{columns.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        </article>)}</div>
      </section>)}
    </div>}
    {!loading && rows.length === 0 && <div className="empty-panel"><h3>O funil está pronto para receber oportunidades</h3><p>Registre uma nova negociação para acompanhá-la aqui.</p><Link className="button button-secondary" href="/negociacoes/nova">Criar negociação</Link></div>}
  </>;
}
