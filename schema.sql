create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default 'Viajante',
  bio text not null default '',
  pais text not null default '',
  cidade text not null default '',
  avatar text not null default '🌍',
  latitude double precision,
  longitude double precision,
  compartilhando_localizacao boolean not null default false,
  pais_code text,
  regiao text,
  interesses text[] not null default '{}',
  termos_aceitos_em timestamptz,
  destino text not null default '',
  objetivo text not null default '',
  idiomas text not null default '',
  tipo text not null default 'viajante',
  updated_at timestamptz not null default now(),
  constraint profiles_latitude_range check (latitude is null or latitude between -90 and 90),
  constraint profiles_longitude_range check (longitude is null or longitude between -180 and 180),
  constraint profiles_location_pair check (
    (latitude is null and longitude is null)
    or (latitude is not null and longitude is not null)
  ),
  constraint profiles_sharing_has_location check (
    not compartilhando_localizacao
    or (
      latitude is not null
      and longitude is not null
      and termos_aceitos_em is not null
    )
  )
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users (id) on delete cascade,
  receiver_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  created_at timestamptz not null default now(),
  constraint messages_distinct_participants check (sender_id <> receiver_id)
);

create index if not exists profiles_active_location_updated_idx
  on public.profiles (updated_at desc)
  where compartilhando_localizacao = true;

create index if not exists messages_sender_created_idx
  on public.messages (sender_id, created_at desc);

create index if not exists messages_receiver_created_idx
  on public.messages (receiver_id, created_at desc);

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_profile_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  metadata jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (
    id,
    nome,
    bio,
    pais,
    cidade,
    avatar,
    pais_code,
    regiao,
    interesses,
    termos_aceitos_em
  )
  values (
    new.id,
    coalesce(nullif(metadata ->> 'nome', ''), 'Viajante'),
    coalesce(metadata ->> 'bio', ''),
    coalesce(metadata ->> 'pais', ''),
    coalesce(metadata ->> 'cidade', ''),
    coalesce(nullif(metadata ->> 'avatar', ''), '🌍'),
    nullif(metadata ->> 'pais_code', ''),
    nullif(metadata ->> 'regiao', ''),
    case
      when jsonb_typeof(metadata -> 'interesses') = 'array'
        then array(select jsonb_array_elements_text(metadata -> 'interesses'))
      else '{}'::text[]
    end,
    nullif(metadata ->> 'termos_aceitos_em', '')::timestamptz
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Authenticated users read active profiles and chat contacts" on public.profiles;
drop policy if exists "Authenticated users read own and active profiles" on public.profiles;
create policy "Authenticated users read own and active profiles"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
  or (
    compartilhando_localizacao
    and latitude is not null
    and longitude is not null
    and updated_at > now() - interval '2 minutes'
  )
);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile"
on public.profiles
for insert
to authenticated
with check (
  id = (select auth.uid())
  and not compartilhando_localizacao
  and latitude is null
  and longitude is null
);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile"
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (
  id = (select auth.uid())
  and (
    (
      not compartilhando_localizacao
      and latitude is null
      and longitude is null
    )
    or (
      compartilhando_localizacao
      and latitude is not null
      and longitude is not null
      and termos_aceitos_em is not null
    )
  )
);

drop policy if exists "Users read their own messages" on public.messages;
create policy "Users read their own messages"
on public.messages
for select
to authenticated
using (
  sender_id = (select auth.uid())
  or receiver_id = (select auth.uid())
);

drop policy if exists "Users send messages as themselves" on public.messages;
create policy "Users send messages as themselves"
on public.messages
for insert
to authenticated
with check (
  sender_id = (select auth.uid())
  and receiver_id <> (select auth.uid())
  and char_length(btrim(content)) between 1 and 2000
);

revoke all on public.profiles, public.messages from public, anon;
grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.messages to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'profiles'
  ) then
    execute 'alter publication supabase_realtime add table public.profiles';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'messages'
  ) then
    execute 'alter publication supabase_realtime add table public.messages';
  end if;
end;
$$;
