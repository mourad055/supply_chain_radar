-- ============================================================
-- Supply Chain Radar — Setup Supabase v2.0 (auth + utilisateurs)
-- À exécuter dans : Supabase Dashboard > SQL Editor.
-- Idempotent : peut être relancé sans danger.
-- ============================================================

-- 1) Table des profils applicatifs ----------------------------
create table if not exists public.user_profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  email        text not null,
  full_name    text,
  role         text not null default 'operator'
                 check (role in ('admin', 'manager', 'operator')),
  warehouse_id bigint references public.warehouses(id) on delete set null,
  created_at   timestamptz not null default now()
);

-- 2) Création automatique du profil à l'inscription -----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, new.raw_user_meta_data->>'email', ''),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'operator'
  )
  on conflict (id) do update set
    email = excluded.email;
  return new;
exception
  when others then
    -- Ne bloque pas la création Auth si le profil échoue
    raise warning 'handle_new_user: %', sqlerrm;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) Helper : l'utilisateur courant est-il admin ? ------------
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.user_profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 4) RLS sur user_profiles ------------------------------------
alter table public.user_profiles enable row level security;

drop policy if exists "profiles_select_authenticated" on public.user_profiles;
create policy "profiles_select_authenticated"
  on public.user_profiles for select
  to authenticated using (true);

drop policy if exists "profiles_insert_trigger" on public.user_profiles;
create policy "profiles_insert_trigger"
  on public.user_profiles for insert
  to authenticated, anon, service_role
  with check (true);

drop policy if exists "profiles_update_admin" on public.user_profiles;
create policy "profiles_update_admin"
  on public.user_profiles for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

grant all on public.user_profiles to postgres, service_role;

-- 5) RLS sur les tables opérationnelles -----------------------
-- IMPORTANT : après l'ajout de l'auth, les requêtes utilisent le rôle
-- "authenticated". On autorise donc explicitement ce rôle (MVP : accès
-- complet aux utilisateurs connectés).
do $$
declare t text;
begin
  foreach t in array array['warehouses','products','stock_movements','alerts']
  loop
    execute format('alter table public.%I enable row level security;', t);

    execute format('drop policy if exists "%I_all_authenticated" on public.%I;', t, t);
    execute format(
      'create policy "%I_all_authenticated" on public.%I for all to authenticated using (true) with check (true);',
      t, t
    );
  end loop;
end $$;

-- ============================================================
-- 6) CRÉER LE PREMIER ADMIN
-- ------------------------------------------------------------
-- a) Crée un utilisateur dans : Authentication > Users > Add user
--    (renseigne email + mot de passe, coche "Auto Confirm User").
-- b) Le trigger crée automatiquement son profil (rôle 'operator').
-- c) Passe-le admin en remplaçant l'email ci-dessous :
--
-- update public.user_profiles
--   set role = 'admin'
--   where email = 'ton-email@exemple.cm';
-- ============================================================
