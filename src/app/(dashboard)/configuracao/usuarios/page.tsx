import UserManager from '@/components/user-manager';
import { getOperationalCatalog } from '@/server/auth';
import { challengeData } from '@/domain/quote-engine/engine';
import type { ChallengeData } from '@/domain/quote-engine/types';

export default async function UsersPage() {
  const catalog=(await getOperationalCatalog()??challengeData) as ChallengeData;
  return <><div className="page-heading"><div><p className="eyebrow">ADMINISTRAÇÃO</p><h1>Usuários e permissões</h1><p>Controle de acesso de administradores e vendedores.</p></div><a className="button button-outline" href="/configuracao">Voltar à configuração</a></div><UserManager bases={catalog.bases}/></>;
}
