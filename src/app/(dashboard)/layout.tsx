import { redirect } from 'next/navigation';
import AppShell from '@/components/app-shell';
import { getSessionProfile } from '@/server/auth';

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { user, profile } = await getSessionProfile();
  if (!user || !profile) redirect('/login');
  return <AppShell profile={profile}>{children}</AppShell>;
}
