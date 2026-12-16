import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export async function getPublicProposalSnapshot(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRole) return null;
  const admin = createClient(url, serviceRole, { auth: { persistSession: false, autoRefreshToken: false } });
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const { data, error } = await admin.from('quotes').select('quote_number,status,snapshot').eq('public_token_hash', tokenHash).maybeSingle();
  if (error || !data) return null;
  const snapshot = structuredClone(data.snapshot) as Record<string, unknown>;
  if (snapshot.customer && typeof snapshot.customer === 'object') {
    const customer = snapshot.customer as Record<string, unknown>;
    delete customer.email;
    delete customer.phone;
  }
  return { quoteNumber: data.quote_number as string, status: data.status as string, snapshot };
}
