import { NextResponse } from 'next/server';
import { requireApiProfile } from '@/server/api-auth';

export async function GET() {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const { data, error } = await session.supabase!.from('quotes')
    .select('id,quote_number,status,created_at,snapshot,public_token,negotiations(id,stage,customers(name),vehicles(data))')
    .order('created_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Não foi possível carregar as cotações.' }, { status: 500 });
  return NextResponse.json(data ?? []);
}
