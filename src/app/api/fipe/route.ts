import { NextResponse } from 'next/server';
import { requireApiProfile } from '@/server/api-auth';

const slugs = { carro: 'cars', moto: 'motorcycles', caminhao: 'trucks' } as const;
const codePattern = /^[a-zA-Z0-9-]{1,20}$/;

export async function GET(request: Request) {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const params = new URL(request.url).searchParams;
  const type = params.get('type') as keyof typeof slugs | null;
  const step = params.get('step');
  const brand = params.get('brand');
  const model = params.get('model');
  const year = params.get('year');
  if (!type || !(type in slugs) || !['brands','models','years','price'].includes(step ?? '')) {
    return NextResponse.json({ error: 'Consulta FIPE inválida.' }, { status: 400 });
  }
  if ((step !== 'brands' && (!brand || !codePattern.test(brand))) || ((step === 'years' || step === 'price') && (!model || !codePattern.test(model))) || (step === 'price' && (!year || !codePattern.test(year)))) {
    return NextResponse.json({ error: 'Selecione marca, modelo e ano para continuar.' }, { status: 400 });
  }
  const base = (process.env.FIPE_API_URL ?? 'https://fipe.parallelum.com.br/api/v2').replace(/\/$/, '');
  const vehiclePath = slugs[type];
  const path = step === 'brands' ? `/${vehiclePath}/brands`
    : step === 'models' ? `/${vehiclePath}/brands/${brand}/models`
      : step === 'years' ? `/${vehiclePath}/brands/${brand}/models/${model}/years`
        : `/${vehiclePath}/brands/${brand}/models/${model}/years/${year}`;
  try {
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(8000), next: { revalidate: 3600 } });
    if (!response.ok) return NextResponse.json({ error: response.status === 429 ? 'A FIPE está recebendo muitas consultas. Tente novamente ou informe o valor manualmente.' : 'A consulta FIPE está indisponível. Você pode informar os dados manualmente.' }, { status: response.status === 429 ? 429 : 502 });
    return NextResponse.json(await response.json(), { headers: { 'Cache-Control': 'private, max-age=300' } });
  } catch {
    return NextResponse.json({ error: 'Não foi possível consultar a FIPE. Continue preenchendo os dados e o valor manualmente.' }, { status: 502 });
  }
}
