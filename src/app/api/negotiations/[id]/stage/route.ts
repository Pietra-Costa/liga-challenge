import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiProfile } from '@/server/api-auth';

const schema = z.object({ stage: z.enum(['novo_lead','cotacao','em_negociacao','venda','perdida']) });

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Etapa inválida.' }, { status: 400 });
  const { data, error } = await session.supabase!.from('negotiations').update({ stage: parsed.data.stage, updated_at: new Date().toISOString() }).eq('id', id).select('id,stage').maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'Não foi possível atualizar a negociação.' }, { status: error ? 500 : 404 });
  return NextResponse.json(data);
}
