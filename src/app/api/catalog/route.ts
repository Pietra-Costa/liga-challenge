import { NextResponse } from 'next/server';
import { challengeData } from '@/domain/quote-engine/engine';
import { getOperationalCatalog } from '@/server/auth';
import { requireApiProfile } from '@/server/api-auth';

export async function GET() {
  const session = await requireApiProfile();
  if (session.response) return session.response;
  const catalog = await getOperationalCatalog();
  return NextResponse.json(catalog ?? challengeData);
}
