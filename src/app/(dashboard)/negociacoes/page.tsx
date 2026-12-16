import Link from 'next/link';
import NegotiationsList from '@/components/negotiations-list';

export default function NegotiationsPage() {
  return <><div className="page-heading"><div><p className="eyebrow">RELACIONAMENTO</p><h1>Negociações</h1><p>Organize os clientes, veículos e próximos passos da venda.</p></div><Link className="button button-primary" href="/negociacoes/nova">+ Nova negociação</Link></div><NegotiationsList /></>;
}
