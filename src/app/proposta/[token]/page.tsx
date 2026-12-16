import Link from 'next/link';
import ProposalView from '@/components/proposal-view';
import { getPublicProposalSnapshot } from '@/server/public-proposal';

export const dynamic = 'force-dynamic';

export default async function ProposalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const proposal = await getPublicProposalSnapshot(token);
  if (!proposal) return <main className="public-error"><img src="/brand/logos/logo-primary.svg" alt="Zelo"/><h1>Não encontramos essa proposta</h1><p>Confira se o link está completo ou peça ao vendedor para compartilhar novamente.</p><Link className="button button-primary" href="/login">Área do vendedor</Link></main>;
  return <ProposalView quoteNumber={proposal.quoteNumber} snapshot={proposal.snapshot} />;
}
