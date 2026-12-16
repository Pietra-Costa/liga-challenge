create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null check (role in ('admin', 'seller')),
  base_id text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin' and active) $$;

create table if not exists public.app_catalog (
  id smallint primary key check (id = 1),
  version text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id),
  name text not null,
  phone text not null,
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id),
  plate text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.negotiations (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id),
  customer_id uuid not null references public.customers(id),
  vehicle_id uuid not null references public.vehicles(id),
  base_id text not null,
  uf text,
  stage text not null default 'novo_lead' check (stage in ('novo_lead','cotacao','em_negociacao','venda','perdida')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_seq bigint generated always as identity unique,
  quote_number text unique,
  negotiation_id uuid not null references public.negotiations(id),
  seller_id uuid not null references public.profiles(id),
  status text not null check (status in ('ok','fora_da_tabela')),
  snapshot jsonb not null,
  request_key uuid not null unique,
  public_token text not null,
  public_token_hash text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists customers_seller_created_idx on public.customers(seller_id, created_at desc);
create index if not exists negotiations_seller_stage_idx on public.negotiations(seller_id, stage, updated_at desc);
create index if not exists quotes_negotiation_created_idx on public.quotes(negotiation_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.app_catalog enable row level security;
alter table public.customers enable row level security;
alter table public.vehicles enable row level security;
alter table public.negotiations enable row level security;
alter table public.quotes enable row level security;

drop policy if exists "profiles self or admin read" on public.profiles;
create policy "profiles self or admin read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "authenticated read catalog" on public.app_catalog;
create policy "authenticated read catalog" on public.app_catalog for select to authenticated using (true);
drop policy if exists "admins manage catalog" on public.app_catalog;
create policy "admins manage catalog" on public.app_catalog for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "seller reads own customers" on public.customers;
create policy "seller reads own customers" on public.customers for select to authenticated using (seller_id = auth.uid() or public.is_admin());
drop policy if exists "seller inserts customers" on public.customers;
create policy "seller inserts customers" on public.customers for insert to authenticated with check (seller_id = auth.uid() and exists(select 1 from public.profiles p where p.id = auth.uid() and p.active));
drop policy if exists "seller updates own customers" on public.customers;
create policy "seller updates own customers" on public.customers for update to authenticated using (seller_id = auth.uid() or public.is_admin()) with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists "seller reads own vehicles" on public.vehicles;
create policy "seller reads own vehicles" on public.vehicles for select to authenticated using (seller_id = auth.uid() or public.is_admin());
drop policy if exists "seller inserts vehicles" on public.vehicles;
create policy "seller inserts vehicles" on public.vehicles for insert to authenticated with check (seller_id = auth.uid() and exists(select 1 from public.profiles p where p.id = auth.uid() and p.active));

drop policy if exists "seller reads own negotiations" on public.negotiations;
create policy "seller reads own negotiations" on public.negotiations for select to authenticated using (seller_id = auth.uid() or public.is_admin());
drop policy if exists "seller inserts own negotiations" on public.negotiations;
create policy "seller inserts own negotiations" on public.negotiations for insert to authenticated with check (
  seller_id = auth.uid()
  and exists(select 1 from public.profiles p where p.id = auth.uid() and p.active and (p.role = 'admin' or p.base_id = public.negotiations.base_id))
  and exists(select 1 from public.customers c where c.id = public.negotiations.customer_id and c.seller_id = auth.uid())
  and exists(select 1 from public.vehicles v where v.id = public.negotiations.vehicle_id and v.seller_id = auth.uid())
);
drop policy if exists "seller updates own negotiations" on public.negotiations;
create policy "seller updates own negotiations" on public.negotiations for update to authenticated using (seller_id = auth.uid() or public.is_admin()) with check (seller_id = auth.uid() or public.is_admin());

drop policy if exists "seller reads own quotes" on public.quotes;
create policy "seller reads own quotes" on public.quotes for select to authenticated using (seller_id = auth.uid() or public.is_admin());
drop policy if exists "seller inserts own quotes" on public.quotes;
drop policy if exists "no quote update" on public.quotes;
create policy "no quote update" on public.quotes for update to authenticated using (false);
drop policy if exists "no quote delete" on public.quotes;
create policy "no quote delete" on public.quotes for delete to authenticated using (false);

create or replace function public.create_quote_bundle(
  p_customer jsonb,
  p_vehicle jsonb,
  p_negotiation jsonb,
  p_snapshot jsonb,
  p_public_token text,
  p_token_hash text,
  p_request_key uuid
)
returns table (negotiation_id uuid, quote_id uuid, quote_number text, snapshot jsonb, public_token text)
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_profile public.profiles%rowtype;
  v_customer_id uuid;
  v_vehicle_id uuid;
  v_negotiation_id uuid;
  v_quote_id uuid;
  v_quote_seq bigint;
  v_existing public.quotes%rowtype;
  v_quote_number text;
  v_snapshot jsonb;
  v_stage text;
  v_status text;
begin
  if v_uid is null then raise exception 'auth_required' using errcode = '42501'; end if;
  select * into v_profile from public.profiles where id = v_uid and active;
  if not found then raise exception 'active_profile_required' using errcode = '42501'; end if;
  if v_profile.role <> 'admin' and v_profile.base_id is distinct from (p_negotiation->>'base_id') then
    raise exception 'base_forbidden' using errcode = '42501';
  end if;

  select * into v_existing from public.quotes where seller_id = v_uid and request_key = p_request_key;
  if found then
    return query select v_existing.negotiation_id, v_existing.id, v_existing.quote_number, v_existing.snapshot, v_existing.public_token;
    return;
  end if;

  insert into public.customers(seller_id, name, phone, email)
  values (v_uid, p_customer->>'name', p_customer->>'phone', p_customer->>'email')
  returning id into v_customer_id;

  insert into public.vehicles(seller_id, plate, data)
  values (v_uid, p_vehicle->>'plate', p_vehicle)
  returning id into v_vehicle_id;

  v_stage := case when p_snapshot->>'status' = 'ok' then 'cotacao' else 'novo_lead' end;
  insert into public.negotiations(seller_id, customer_id, vehicle_id, base_id, uf, stage)
  values (v_uid, v_customer_id, v_vehicle_id, p_negotiation->>'base_id', nullif(p_negotiation->>'uf',''), v_stage)
  returning id into v_negotiation_id;

  v_status := case when p_snapshot->>'status' = 'ok' then 'ok' else 'fora_da_tabela' end;
  insert into public.quotes(negotiation_id, seller_id, status, snapshot, request_key, public_token, public_token_hash)
  values (v_negotiation_id, v_uid, v_status, '{}'::jsonb, p_request_key, p_public_token, p_token_hash)
  returning id, quote_seq into v_quote_id, v_quote_seq;

  v_quote_number := 'ZL-' || to_char(current_date, 'YYYY') || '-' || lpad(v_quote_seq::text, 6, '0');
  v_snapshot := jsonb_set(p_snapshot, '{numero}', to_jsonb(v_quote_number), true);
  update public.quotes set quote_number = v_quote_number, snapshot = v_snapshot where id = v_quote_id;

  return query select v_negotiation_id, v_quote_id, v_quote_number, v_snapshot, p_public_token;
end;
$$;

grant execute on function public.create_quote_bundle(jsonb,jsonb,jsonb,jsonb,text,text,uuid) to authenticated;
