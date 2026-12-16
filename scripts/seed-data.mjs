import { createClient } from '@supabase/supabase-js';
import data from '../data/dados.json' with { type: 'json' };
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) throw new Error('Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.');
const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });
const source = readFileSync(new URL('../data/dados.json', import.meta.url));
const version = createHash('sha256').update(source).digest('hex');
const { error } = await supabase.from('app_catalog').upsert({ id: 1, version, data }, { onConflict: 'id' });
if (error) throw error;
console.log(`Catálogo Zelo importado (sha256 ${version.slice(0, 12)}).`);
