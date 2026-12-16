import { createHash, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { calculateQuote, challengeData } from '@/domain/quote-engine/engine';
import type { ChallengeData, QuoteInput } from '@/domain/quote-engine/types';
import { getOperationalCatalog } from '@/server/auth';
import { requireApiProfile } from '@/server/api-auth';
import { makeProposalSnapshot } from '@/server/proposal';
import type { CustomerValues, VehicleValues } from '@/server/shared-types';

const bodySchema = z.object({
  customer: z.object({ name: z.string().min(2).max(120), phone: z.string().min(8).max(24), email: z.string().email().max(200) }),
  vehicle: z.object({
    plate: z.string().min(7).max(8), type: z.enum(['carro','moto','caminhao']), brand: z.string().min(1).max(100),
    model: z.string().min(1).max(160), version: z.string().max(160), modelYear: z.number().int().nullable(),
    fipeValueCentavos: z.number().int().nonnegative(), circulationUf: z.string().length(2), fipeOrigin: z.enum(['api','manual']),
  }),
  quote: z.object({
    base: z.string().min(1), plano: z.string().nullable(), adicionais: z.record(z.string(), z.array(z.string())),
    adesoes: z.record(z.string(), z.number().int().nonnegative()), cupom_pct: z.union([z.literal(5),z.literal(10),z.literal(15)]).nullable(),
  }),
  idempotencyKey: z.string().uuid(),
});

function localDate() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export async function POST(request: Request) {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const supabase = session.supabase!;
  const body = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Revise os dados do cliente, veículo e cotação.', details: parsed.error.flatten() }, { status: 400 });
  if (session.profile.role !== 'admin' && session.profile.base_id !== parsed.data.quote.base) {
    return NextResponse.json({ error: 'A base selecionada não está associada ao seu perfil.' }, { status: 403 });
  }
  const catalog = (await getOperationalCatalog() ?? challengeData) as ChallengeData;
  const date = localDate();
  const vehicle = parsed.data.vehicle as VehicleValues;
  const quoteInput: QuoteInput = {
    data: date, base: parsed.data.quote.base, uf: vehicle.circulationUf,
    tipo: vehicle.type, marca: vehicle.brand, modelo: vehicle.model,
    ano_modelo: vehicle.modelYear, valor_fipe_centavos: vehicle.fipeValueCentavos,
    plano: parsed.data.quote.plano, adicionais: parsed.data.quote.adicionais,
    adesoes: parsed.data.quote.adesoes, cupom_pct: parsed.data.quote.cupom_pct,
  };
  const result = calculateQuote(quoteInput, catalog);
  if (result.status === 'erro') return NextResponse.json({ error: result.mensagem, code: result.codigo, field: result.campo }, { status: 422 });

  const customer = parsed.data.customer as CustomerValues;
  const createdAt = new Date().toISOString();
  const snapshot = makeProposalSnapshot(result, customer, vehicle, quoteInput, catalog, createdAt, { id: session.user.id, name: session.profile.name });
  const token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const { data: rpcData, error } = await supabase.rpc('create_quote_bundle', {
    p_customer: customer,
    p_vehicle: vehicle,
    p_negotiation: { base_id: parsed.data.quote.base, uf: vehicle.circulationUf },
    p_snapshot: snapshot,
    p_public_token: token,
    p_token_hash: tokenHash,
    p_request_key: parsed.data.idempotencyKey,
  }).single();
  if (error) {
    return NextResponse.json({ error: error.message.includes('base_forbidden') ? 'Sua conta não pode cotar nessa base.' : 'Não foi possível salvar a cotação. Confira a configuração do banco e tente novamente.' }, { status: 500 });
  }
  const data = rpcData as { negotiation_id: string; quote_id: string; quote_number: string; snapshot: unknown; public_token: string };
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  return NextResponse.json({ negotiationId: data.negotiation_id, quoteId: data.quote_id, quoteNumber: data.quote_number, publicUrl: `${appUrl}/proposta/${data.public_token}`, snapshot: data.snapshot });
}

export async function GET() {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const { data, error } = await session.supabase!.from('negotiations')
    .select('id,stage,base_id,uf,created_at,updated_at,customers(name,phone,email),vehicles(data),quotes(id,quote_number,status,created_at,snapshot)')
    .order('updated_at', { ascending: false }).limit(100);
  if (error) return NextResponse.json({ error: 'Não foi possível carregar as negociações.' }, { status: 500 });
  return NextResponse.json(data ?? []);
}
