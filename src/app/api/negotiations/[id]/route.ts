import { NextResponse } from 'next/server';
import { requireApiProfile } from '@/server/api-auth';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireApiProfile();
  if (session.response) return session.response;

  const { id } = await context.params;
  const { data, error } = await session.supabase!
    .from('negotiations')
    .select('id,stage,base_id,uf,created_at,updated_at,customers(name,phone,email),vehicles(data),quotes(id,quote_number,status,created_at,public_token,snapshot)')
    .eq('id', id)
    .order('created_at', { referencedTable: 'quotes', ascending: false })
    .maybeSingle();

  if (error) return NextResponse.json({ error: 'Não foi possível carregar a negociação.' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Negociação não encontrada.' }, { status: 404 });
  return NextResponse.json(data);
}
