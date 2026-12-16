import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateQuote, challengeData } from '@/domain/quote-engine/engine';
import type { ChallengeData } from '@/domain/quote-engine/types';
import { getOperationalCatalog } from '@/server/auth';
import { requireApiProfile } from '@/server/api-auth';

const inputSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  base: z.string().min(1), uf: z.string().length(2).nullable().optional(),
  tipo: z.enum(['carro','moto','caminhao']), marca: z.string().min(1), modelo: z.string().min(1),
  ano_modelo: z.number().int().nullable().optional(), valor_fipe_centavos: z.number().int().nonnegative(),
  plano: z.string().nullable().optional(), adicionais: z.record(z.string(), z.array(z.string())).optional(),
  adesoes: z.record(z.string(), z.number().int()).optional(), cupom_pct: z.number().int().nullable().optional(),
});

export async function POST(request: Request) {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const body = await request.json().catch(() => null);
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Revise os campos da cotação.', details: parsed.error.flatten() }, { status: 400 });
  if (session.profile.role !== 'admin' && session.profile.base_id !== parsed.data.base) {
    return NextResponse.json({ error: 'A base selecionada não está associada ao seu perfil.' }, { status: 403 });
  }
  const catalog = await getOperationalCatalog() as ChallengeData|null;
  const result = calculateQuote(parsed.data, catalog ?? challengeData);
  return NextResponse.json(result);
}
