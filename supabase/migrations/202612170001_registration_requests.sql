-- Public sign-ups are always provisioned as inactive sellers with no assigned base.
-- An administrator must assign the base and activate the profile before access is granted.
create or replace function public.provision_new_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  profile_name := nullif(trim(new.raw_user_meta_data ->> 'name'), '');
  if profile_name is null then
    profile_name := coalesce(nullif(split_part(new.email, '@', 1), ''), 'Novo vendedor');
  end if;

  insert into public.profiles (id, name, role, base_id, active)
  values (new.id, left(profile_name, 120), 'seller', null, false)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_provision_profile on auth.users;
create trigger on_auth_user_created_provision_profile
  after insert on auth.users
  for each row execute function public.provision_new_auth_user_profile();
