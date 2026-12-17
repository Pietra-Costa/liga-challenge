import NegotiationDetails from '@/components/negotiation-details';

export default async function NegotiationDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <><div className="page-heading"><div><p className="eyebrow">RELACIONAMENTO</p><h1>Detalhes da negociação</h1><p>Consulte o cliente, veículo e a cotação que foi emitida.</p></div></div><NegotiationDetails id={id} /></>;
}
