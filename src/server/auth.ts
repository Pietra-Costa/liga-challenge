import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AppProfile = { id: string; name: string; role: 'admin'|'seller'; base_id: string|null; active: boolean };

export async function getSessionProfile() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, user: null, profile: null };
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null };
  const { data } = await supabase.from('profiles').select('id,name,role,base_id,active').eq('id', user.id).maybeSingle();
  const profile = data as AppProfile|null;
  if (!profile || !profile.active || !['admin', 'seller'].includes(profile.role)) return { supabase, user: null, profile: null };
  return { supabase, user, profile };
}

export async function getOperationalCatalog() {
  const { supabase, user } = await getSessionProfile();
  if (!supabase || !user) return null;
  const { data, error } = await supabase.from('app_catalog').select('data').eq('id', 1).maybeSingle();
  if (error || !data?.data) return null;
  return data.data;
}
