import { NextResponse } from 'next/server';
import { getPublicProposalSnapshot } from '@/server/public-proposal';

export async function GET(_request: Request, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  if (!/^[a-f0-9]{64}$/.test(token)) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return NextResponse.json({ error: 'A consulta pública ainda não está configurada.' }, { status: 503 });
  const proposal = await getPublicProposalSnapshot(token);
  if (!proposal) return NextResponse.json({ error: 'Proposta não encontrada.' }, { status: 404 });
  return NextResponse.json(proposal, { headers: { 'Cache-Control': 'private, no-store' } });
}
