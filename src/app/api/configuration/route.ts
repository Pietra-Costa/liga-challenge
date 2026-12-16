import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOperationalCatalog } from '@/server/auth';
import { requireApiProfile } from '@/server/api-auth';
import { challengeData } from '@/domain/quote-engine/engine';
import type { ChallengeData } from '@/domain/quote-engine/types';

const collectionSchema = z.enum(['regionais','bases','categorias','servicos','adicionais','planos','tabelas']);
const updateSchema = z.object({ collection: collectionSchema, id: z.string().min(1), value: z.unknown(), version: z.string().optional(), action: z.enum(['save','delete']).default('save') });

export async function GET() {
  const session = await requireApiProfile('admin');
  if (session.response) return session.response;
  const { data: record } = await session.supabase!.from('app_catalog').select('data,version').eq('id',1).maybeSingle();
  return NextResponse.json({ catalog: record?.data ?? challengeData, version: record?.version ?? null, persisted: Boolean(record) });
}

function validateCatalog(value: Record<string, unknown>) {
  const catalog = value as unknown as ChallengeData;
  for (const collection of ['regionais','bases','categorias','servicos','adicionais','planos','tabelas'] as const) {
    if (!Array.isArray(catalog[collection])) return `A seção ${collection} precisa ser uma lista.`;
    const ids = catalog[collection].map((item) => item?.id);
    if (ids.some((id) => typeof id !== 'string' || !id) || new Set(ids).size !== ids.length) return `A seção ${collection} precisa ter identificadores únicos.`;
  }
  const regionalIds = new Set(catalog.regionais.map((item) => item.id));
  const categoryIds = new Set(catalog.categorias.map((item) => item.id));
  const planIds = new Set(catalog.planos.map((item) => item.id));
  const serviceIds = new Set(catalog.servicos.map((item) => item.id));
  const addonIds = new Set(catalog.adicionais.map((item) => item.id));
  const ufs = catalog.regionais.flatMap((item) => item.ufs.map((uf) => uf.toUpperCase()));
  if (new Set(ufs).size !== ufs.length) return 'Cada UF deve pertencer a uma única regional.';
  if (catalog.bases.some((base) => base.regionais.some((id) => !regionalIds.has(id)))) return 'Há uma base ligada a uma regional inexistente.';
  if (catalog.planos.some((plan) => plan.regionais.some((id) => !regionalIds.has(id)))) return 'Há um plano ligado a uma regional inexistente.';
  if (catalog.planos.some((plan) => plan.regionais.some((id) => !plan.composicao[id]))) return 'Cada plano precisa de composição para as regionais atendidas.';
  if (catalog.planos.some((plan) => Object.values(plan.composicao).some((composition) => composition.servicos.some((item) => !serviceIds.has(item.servico)) || composition.adicionais.some((item) => !addonIds.has(item.adicional))))) return 'Há uma composição de plano com serviço ou adicional inexistente.';
  if (catalog.tabelas.some((table) => !regionalIds.has(table.regional) || !catalog.listas_de_veiculos[table.lista_de_veiculos])) return 'Há uma tabela sem regional ou lista de veículos correspondente.';
  if (catalog.tabelas.some((table) => table.faixas.some((tier) => !categoryIds.has(tier.categoria) || Object.keys(tier.mensalidades).some((planId) => !planIds.has(planId)) || tier.fipe_de_centavos > tier.fipe_ate_centavos))) return 'Há uma faixa com categoria, plano ou limites inválidos.';
  return null;
}

export async function POST(request: Request) {
  const session = await requireApiProfile('admin');
  if (session.response) return session.response;
  const body = updateSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: 'Formato de configuração inválido.' }, { status: 400 });
  const current = await getOperationalCatalog() as Record<string, unknown>|null;
  if (!current) return NextResponse.json({ error: 'O catálogo não foi carregado. Execute `npm run seed`.' }, { status: 409 });
  if (body.data.version) {
    const { data: versionRow } = await session.supabase!.from('app_catalog').select('version').eq('id',1).maybeSingle();
    if (versionRow?.version !== body.data.version) return NextResponse.json({ error: 'A configuração foi atualizada por outra pessoa. Recarregue antes de salvar.' }, { status: 409 });
  }
  const rows = current[body.data.collection];
  if (!Array.isArray(rows)) return NextResponse.json({ error: 'Seção não disponível para edição.' }, { status: 400 });
  const nextRows = rows.filter((row) => !(row && typeof row === 'object' && 'id' in row && row.id === body.data.id));
  if (body.data.action === 'save') {
    if (!body.data.value || typeof body.data.value !== 'object' || Array.isArray(body.data.value) || !('id' in body.data.value) || (body.data.value as { id: unknown }).id !== body.data.id) {
      return NextResponse.json({ error: 'O JSON precisa ser um objeto com o mesmo `id` informado.' }, { status: 400 });
    }
    nextRows.push(body.data.value);
  }
  if (body.data.collection === 'regionais') {
    const regions = nextRows as Array<{ ufs?: unknown }>;
    const ufs = regions.flatMap((region) => Array.isArray(region.ufs) ? region.ufs.map((uf) => String(uf).toUpperCase()) : []);
    if (new Set(ufs).size !== ufs.length) return NextResponse.json({ error: 'Cada estado deve pertencer a uma regional única.' }, { status: 422 });
  }
  const nextCatalog = { ...current, [body.data.collection]: nextRows };
  const invalid = validateCatalog(nextCatalog);
  if (invalid) return NextResponse.json({ error: invalid }, { status: 422 });
  const version = crypto.randomUUID();
  const { data, error } = await session.supabase!.from('app_catalog').update({ data: nextCatalog, version, updated_at: new Date().toISOString(), updated_by: session.user.id }).eq('id', 1).eq('version', body.data.version ?? '').select('id').maybeSingle();
  if (error || !data) return NextResponse.json({ error: 'Não foi possível salvar. O catálogo pode não ter sido importado.' }, { status: 500 });
  return NextResponse.json({ ok: true, version });
}
