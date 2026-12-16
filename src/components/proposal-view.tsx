'use client';

import type { CSSProperties } from 'react';

type Proposal = {
  schemaVersion: number; createdAt: string; validUntil: string|null; status: 'ok'|'fora_da_tabela';
  customer: { name: string; phone: string; email: string };
  vehicle: { plate: string; type: string; brand: string; model: string; modelYear: number|null; circulationUf: string; fipeValueCentavos: number };
  regionalName: string; tableName: string; categoryName?: string|null; reason?: string; reasonMessage?: string;
  ceilingCentavos?: number|null; coveredFromYear?: number|null; fipeValueCentavos: number;
  selectedPlanId?: string|null; couponPercent?: number|null; participation?: { kind: string; bps: number|null; valueCentavos: number }|null;
  trackerRequired?: boolean|null;
  plans: Array<{ id: string; name: string; selected: boolean; services: Array<{ nome: string; detalhe?: string }>;
    addons: Array<{ id: string; name: string; priceCentavos: number; selected: boolean }>;
    monthlyOriginalCentavos: number; addonsCentavos: number; couponPercent: number|null; monthlyFinalCentavos: number;
    adhesionOriginalCentavos: number; adhesionFinalCentavos: number }>;
};
const money = (value: number) => new Intl.NumberFormat('pt-BR', { style:'currency', currency:'BRL' }).format(value/100);
const date = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR');

export default function ProposalView({ quoteNumber, snapshot }: { quoteNumber: string; snapshot: Record<string, unknown> }) {
  const proposal = snapshot as unknown as Proposal;
  const selectedPlan = proposal.plans.find((plan) => plan.selected);
  const shownPlans = selectedPlan ? [selectedPlan] : proposal.plans;
  const expired = proposal.validUntil ? proposal.validUntil < new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date()) : false;
  const message = encodeURIComponent(`Olá, ${proposal.customer.name}! Tenho uma dúvida sobre a proposta ${quoteNumber} da Zelo.`);
  const cssVars = { '--proposal-count': shownPlans.length } as CSSProperties;
  return <main className="proposal-page" style={cssVars}>
    <header className="proposal-hero"><img src="/brand/logos/logo-light.svg" alt="Zelo — Proteção veicular com quem te move"/><p>Proposta de proteção veicular</p><span className="proposal-number">Nº {quoteNumber}</span></header>
    <div className="proposal-body">
      <div className="page-heading"><div><p className="eyebrow">{expired ? 'PROPOSTA EXPIRADA' : 'PROPOSTA PERSONALIZADA'}</p><h1>Olá, {proposal.customer.name.split(' ')[0]}.</h1><p>Preparamos as condições para acompanhar você no caminho.</p></div><div className="proposal-actions heading-actions"><button className="button button-outline" onClick={() => window.print()}>Imprimir proposta</button><a className="button button-primary" href={`https://wa.me/?text=${message}`} target="_blank" rel="noreferrer">Compartilhar proposta</a></div></div>
      {expired && <p className="notice notice-warn">Esta cotação venceu em {proposal.validUntil ? date(proposal.validUntil) : ''}. Peça uma nova simulação para consultar as condições atuais.</p>}
      {proposal.status === 'fora_da_tabela' ? <section className="card card-pad outside-proposal"><span className="pill pill-warn">Veículo fora da tabela</span><h2>Não há plano disponível para este veículo nesta cotação.</h2><p>{proposal.reasonMessage}</p>{proposal.ceilingCentavos != null && <p>Teto da categoria: <strong>{money(proposal.ceilingCentavos)}</strong></p>}{proposal.coveredFromYear != null && <p>A cobertura de veículos desta categoria começa no ano {proposal.coveredFromYear}.</p>}<p className="muted">A negociação foi registrada para que a equipe possa acompanhar o caso.</p></section> : <>
        <section className="customer-vehicle-grid"><article className="card card-pad"><p className="eyebrow">VEÍCULO</p><h2>{proposal.vehicle.brand} {proposal.vehicle.model}</h2><p>{proposal.vehicle.plate} · {proposal.vehicle.modelYear ?? 'Ano não informado'} · {proposal.vehicle.circulationUf}</p><div className="summary-line"><span>Valor FIPE</span><strong className="money">{money(proposal.fipeValueCentavos)}</strong></div><small className="muted">Regional {proposal.regionalName} · {proposal.tableName}</small></article><article className="card card-pad"><p className="eyebrow">CONDIÇÕES</p><h2>Clareza em cada escolha</h2><p>Participação em caso de evento: <strong>{proposal.participation ? money(proposal.participation.valueCentavos) : 'consulte o vendedor'}{proposal.participation?.kind === 'percent' ? ` (${(proposal.participation.bps ?? 0)/100}% da FIPE)` : ''}</strong></p><p>{proposal.trackerRequired ? 'Esta categoria exige rastreador.' : 'Não há cobrança de rastreador nesta faixa.'}</p>{proposal.couponPercent && <p>Cupom aplicado às mensalidades: {proposal.couponPercent}%.</p>}</article></section>
        <div className="proposal-plan-grid">{shownPlans.map((plan) => <section className={`proposal-plan${plan.selected?' proposal-selected':''}`} key={plan.id}><p className="proposal-plan-label">PLANO ZELO {plan.name.toUpperCase()}</p><h2>{plan.name}</h2><p className="muted-light">{plan.selected ? 'Plano escolhido' : 'Opção disponível'}</p><p className="proposal-price-label">Mensalidade</p><div className="plan-price">{money(plan.monthlyFinalCentavos)}<small> / mês</small></div><div className="summary-line"><span>Adesão</span><strong>{money(plan.adhesionFinalCentavos)}</strong></div>{plan.adhesionFinalCentavos !== plan.adhesionOriginalCentavos && <small>Adesão original: {money(plan.adhesionOriginalCentavos)}</small>}<div className="summary-line"><span>Adicionais</span><strong>{money(plan.addonsCentavos)} / mês</strong></div>{plan.couponPercent && <div className="summary-line"><span>Desconto mensal</span><strong>{plan.couponPercent}%</strong></div>}</section>)}</div>
        {shownPlans.map((plan) => <section className="card card-pad proposal-services-card" key={`${plan.id}-services`}><div className="section-heading"><div><p className="eyebrow">O QUE ACOMPANHA SUA ESCOLHA</p><h2>Serviços incluídos no {plan.name}</h2></div></div><ul className="proposal-services">{plan.services.map((service,index)=><li key={`${service.nome}-${index}`}>{service.nome}{service.detalhe ? ` — ${service.detalhe}` : ''}</li>)}</ul>{plan.addons.some((addon)=>addon.selected)&&<div className="selected-addons"><h3>Adicionais contratados</h3>{plan.addons.filter((addon)=>addon.selected).map((addon)=><div className="summary-line" key={addon.id}><span>{addon.name}</span><strong>{money(addon.priceCentavos)} / mês</strong></div>)}</div>}</section>)}
      </>}
      <footer className="proposal-footer"><span>Emitida em {date(proposal.createdAt.slice(0,10))} · Válida até {proposal.validUntil ? date(proposal.validUntil) : '—'}</span><p>Esta proposta apresenta condições de uma associação fictícia de proteção veicular. A participação e os serviços seguem as regras da tabela e do regulamento aplicável.</p><p>Com cuidado, Zelo.</p></footer>
    </div>
  </main>;
}
