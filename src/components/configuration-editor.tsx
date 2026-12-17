'use client';

import Loader from '@/components/ui/loader';

import { useEffect, useState } from 'react';

const sections=[['regionais','Regionais'],['bases','Bases'],['categorias','Categorias'],['servicos','Serviços'],['adicionais','Adicionais'],['planos','Planos'],['tabelas','Tabelas de preço']] as const;
type Section=(typeof sections)[number][0];
type Catalog=Record<string,Array<Record<string,unknown>>>&Record<string,unknown>;
export default function ConfigurationEditor() {
  const [catalog,setCatalog]=useState<Catalog|null>(null); const [version,setVersion]=useState<string|null>(null); const [persisted,setPersisted]=useState(false); const [section,setSection]=useState<Section>('regionais'); const [selectedId,setSelectedId]=useState(''); const [json,setJson]=useState(''); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [message,setMessage]=useState(''); const [isNew,setIsNew]=useState(false);
  async function load(silent=false) {
    if(!silent){setLoading(true);setMessage('');}
    try { const response=await fetch('/api/configuration');const payload=await response.json();if(!response.ok)throw new Error(payload.error);setCatalog(payload.catalog);setVersion(payload.version);setPersisted(payload.persisted); }
    catch(reason){setMessage(reason instanceof Error?reason.message:'Não foi possível carregar as configurações.');}
    finally{if(!silent)setLoading(false);}
  }
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Load remote configuration on mount.
  useEffect(()=>{void load();const refresh=()=>{if(document.visibilityState==='visible')void load(true);};const timer=window.setInterval(refresh,30_000);window.addEventListener('focus',refresh);return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);};},[]);
  const rows=(catalog?.[section] as Array<Record<string,unknown>>|undefined)??[];
  function editRow(row:Record<string,unknown>) {setSelectedId(String(row.id));setJson(JSON.stringify(row,null,2));setIsNew(false);setMessage('');}
  function createRow() {const id=window.prompt('Novo identificador estável (sem espaços):');if(!id)return;setSelectedId(id.trim());setJson(JSON.stringify({id:id.trim(),nome:''},null,2));setIsNew(true);setMessage('Complete todos os campos exigidos antes de salvar.');}
  async function save() {
    let value:unknown;
    try{value=JSON.parse(json);}catch{setMessage('O conteúdo não é um JSON válido.');return;}
    setSaving(true);setMessage('');
    try{const response=await fetch('/api/configuration',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({collection:section,id:selectedId,value,version,action:'save'})});const payload=await response.json();if(!response.ok)throw new Error(payload.error);setMessage('Configuração salva. Novas cotações usarão os dados atualizados; propostas antigas não mudam.');setIsNew(false);await load();}
    catch(reason){setMessage(reason instanceof Error?reason.message:'Não foi possível salvar a configuração.');}
    finally{setSaving(false);}
  }
  async function remove() {
    if(!selectedId||!window.confirm(`Remover ${selectedId} da seção ${section}?`))return;
    setSaving(true);setMessage('');
    try{const response=await fetch('/api/configuration',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({collection:section,id:selectedId,version,action:'delete'})});const payload=await response.json();if(!response.ok)throw new Error(payload.error);setSelectedId('');setJson('');setMessage('Registro removido.');await load();}
    catch(reason){setMessage(reason instanceof Error?reason.message:'Não foi possível remover.');}
    finally{setSaving(false);}
  }
  return <div className="settings-layout"><aside className="card settings-nav"><p className="eyebrow">CATÁLOGO OPERACIONAL</p>{sections.map(([id,label])=><button key={id} className={`settings-tab${section===id?' settings-tab-active':''}`} onClick={()=>{setSection(id);setSelectedId('');setJson('');setIsNew(false);setMessage('');}}>{label}<span>{((catalog?.[id] as unknown[])??[]).length}</span></button>)}<a className="settings-tab" href="/configuracao/usuarios">Usuários e permissões →</a></aside>
    <section className="card card-pad settings-editor"><div className="section-heading"><div><h2>{sections.find(([id])=>id===section)?.[1]}</h2><p>Edite os registros operacionais. As alterações valem para novas cotações.</p></div><span className="sync-indicator"><i/> Atualização automática</span></div>
      {!persisted&&<p className="notice notice-warn">O catálogo ainda não foi importado no banco. Execute <code>npm run seed</code> depois de configurar o Supabase.</p>}
      {message&&<p className={message.includes('não')||message.includes('Não')||message.includes('inválido')?'notice notice-error':'notice'} role="status">{message}</p>}
      {loading?<Loader label="Carregando seus dados" compact/>:<div className="settings-workspace"><div className="settings-records"><button className="button button-primary button-small" disabled={!persisted} onClick={createRow}>+ Novo registro</button>{rows.map((row)=><button key={String(row.id)} className={`record-button${String(row.id)===selectedId?' record-selected':''}`} onClick={()=>editRow(row)}><strong>{String(row.nome??row.name??row.id)}</strong><small>{String(row.id)}</small></button>)}</div>
        <div className="settings-form">{selectedId?<><div className="section-heading"><div><h3>{isNew?'Novo registro':selectedId}</h3><p>O identificador informado deve permanecer igual ao da seção.</p></div>{!isNew&&<button className="button button-danger button-small" disabled={saving||!persisted} onClick={()=>void remove()}>Remover</button>}</div><label className="field"><span>Dados do registro (JSON)</span><textarea className="json-editor" spellCheck={false} value={json} onChange={(event)=>setJson(event.target.value)} disabled={!persisted}/></label><div className="form-actions"><button className="button button-primary" disabled={saving||!persisted} onClick={()=>void save()}>{saving?'Salvando…':'Salvar alterações'}</button><span className="muted">Validação relacional ocorre antes de salvar.</span></div></>:<div className="empty-panel"><h3>Selecione um registro</h3><p>Use a lista para editar os dados ou crie um novo registro. A lista de veículos permanece importada.</p></div>}</div>
      </div>}
    </section>
  </div>;
}
