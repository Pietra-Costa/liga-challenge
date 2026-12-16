import DashboardOverview from '@/components/dashboard-overview';
import { getSessionProfile } from '@/server/auth';

export default async function DashboardPage() {
  const { profile } = await getSessionProfile();
  return <DashboardOverview name={profile?.name ?? 'Equipe'} />;
}
