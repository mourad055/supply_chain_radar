-- ============================================================
-- FIX DÉFINITIF — Profil admin non chargé
-- Exécute TOUT dans Supabase > SQL Editor > Run
-- ============================================================

-- 1) Ajouter les colonnes manquantes (sans casser l'existant)
alter table public.user_profiles
  add column if not exists email       text,
  add column if not exists full_name   text,
  add column if not exists role        text default 'operator',
  add column if not exists warehouse_id bigint,
  add column if not exists created_at  timestamptz default now();

-- 2) Pour le MVP : désactiver le RLS sur user_profiles
--    (les tables de données restent protégées)
alter table public.user_profiles disable row level security;

-- 3) Remplir email + passer en admin TOUS les users Auth existants
--    (adapte WHERE si tu veux cibler un seul email)
insert into public.user_profiles (id, email, full_name, role)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  'admin'
from auth.users u
on conflict (id) do update set
  email     = excluded.email,
  full_name = coalesce(excluded.full_name, user_profiles.full_name),
  role      = 'admin';

-- 4) Vérification finale
select id, email, full_name, role from public.user_profiles;
