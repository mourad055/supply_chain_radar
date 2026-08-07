-- ============================================================
-- Supply Chain Radar — Correctif sync current_stock + RLS v6
-- Idempotent : relançable sans danger.
-- ============================================================

-- 1) Recalcul initial : current_stock = somme des produits par entrepôt
update public.warehouses w
set current_stock = coalesce(
  (select sum(p.quantity)::integer from public.products p where p.warehouse_id = w.id),
  0
);

-- 2) Trigger : maintenir current_stock à jour après changement produit
create or replace function public.sync_warehouse_current_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  wh_id bigint;
begin
  wh_id := coalesce(new.warehouse_id, old.warehouse_id);
  if wh_id is null then
    return coalesce(new, old);
  end if;

  update public.warehouses
  set current_stock = coalesce(
    (select sum(quantity)::integer from public.products where warehouse_id = wh_id),
    0
  )
  where id = wh_id;

  return coalesce(new, old);
end;
$$;

drop trigger if exists products_sync_warehouse_stock on public.products;
create trigger products_sync_warehouse_stock
  after insert or update of quantity, warehouse_id or delete
  on public.products
  for each row
  execute function public.sync_warehouse_current_stock();

-- 3) RLS v6 : restreindre aux utilisateurs authentifiés (au lieu de "Allow all")
drop policy if exists "Allow all" on public.stock_transfers;
create policy "stock_transfers_authenticated"
  on public.stock_transfers
  for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Allow all" on public.notifications;
create policy "notifications_authenticated"
  on public.notifications
  for all
  to authenticated
  using (true)
  with check (true);
