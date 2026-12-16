import { NextResponse } from 'next/server';
import { getSessionProfile } from './auth';

export async function requireApiProfile(role?: 'admin'|'seller') {
  const session = await getSessionProfile();
  if (!session.supabase) {
    return { response: NextResponse.json({ error: 'Configure o Supabase para habilitar o acesso.' }, { status: 503 }) } as const;
  }
  if (!session.user || !session.profile) {
    return { response: NextResponse.json({ error: 'Autenticação necessária.' }, { status: 401 }) } as const;
  }
  if (role === 'admin' && session.profile.role !== 'admin') {
    return { response: NextResponse.json({ error: 'Acesso restrito à administração.' }, { status: 403 }) } as const;
  }
  return { ...session, response: null } as const;
}
