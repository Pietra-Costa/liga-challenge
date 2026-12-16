import NegotiationFlow from '@/components/negotiation-flow';
import { challengeData } from '@/domain/quote-engine/engine';
import { getOperationalCatalog, getSessionProfile } from '@/server/auth';
import type { ChallengeData } from '@/domain/quote-engine/types';

export default async function NewNegotiationPage() {
  const { profile } = await getSessionProfile();
  const catalog = (await getOperationalCatalog() ?? challengeData) as ChallengeData;
  const bases = catalog.bases.map((base) => ({ id: base.id, name: base.nome, regionalIds: base.regionais }));
  return <><div className="page-heading"><div><p className="eyebrow">NOVA OPORTUNIDADE</p><h1>Nova negociação</h1><p>Cadastre cliente e veículo para consultar os valores válidos e emitir uma proposta.</p></div><span className="step-indicator">1 / 1</span></div><NegotiationFlow bases={bases} defaultBaseId={profile?.base_id ?? null} canChooseBase={profile?.role === 'admin' || !profile?.base_id} /></>;
}
