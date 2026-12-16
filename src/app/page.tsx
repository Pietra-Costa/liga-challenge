import { redirect } from 'next/navigation';
import { getSessionProfile } from '@/server/auth';

export default async function IndexPage() {
  const { user } = await getSessionProfile();
  redirect(user ? '/inicio' : '/login');
}
