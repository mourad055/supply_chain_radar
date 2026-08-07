-- ============================================================
-- Supply Chain Radar — Paramètres compte (profil utilisateur)
-- Permet à chaque utilisateur de mettre à jour son propre profil.
-- ============================================================

drop policy if exists "profiles_update_own" on public.user_profiles;
create policy "profiles_update_own"
  on public.user_profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
