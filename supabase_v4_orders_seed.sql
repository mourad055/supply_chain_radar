-- ============================================================
-- Supply Chain Radar — Seed commandes & enrichissement fournisseurs
-- Prérequis : supabase_v4_fix_schema.sql (ou v4_setup) + produits existants
-- Idempotent : peut être relancé sans danger.
-- ============================================================

-- Colonnes contact fournisseurs
alter table public.suppliers
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists delivery_days integer default 7;

-- Fournisseurs enrichis (si seulement les 3 de base v4_setup)
insert into public.suppliers (name, location, rating, contact_email, contact_phone, delivery_days)
select v.name, v.location, v.rating, v.contact_email, v.contact_phone, v.delivery_days
from (values
  ('Centrale Riz du Littoral', 'Douala', 4.6, 'riz@littoral.cm', '+237 6 70 00 00 04', 4),
  ('TransSahel Logistique', 'Garoua', 4.0, 'ops@transsahel.cm', '+237 6 70 00 00 05', 14)
) as v(name, location, rating, contact_email, contact_phone, delivery_days)
where not exists (
  select 1 from public.suppliers s where s.name = v.name
);

-- Mettre à jour contacts des fournisseurs existants
update public.suppliers set contact_email = 'contact@agrocam.cm', contact_phone = '+237 6 70 00 00 01', delivery_days = 5
where name = 'AgroCam Distribution' and contact_email is null;
update public.suppliers set contact_email = 'achats@loginord.cm', contact_phone = '+237 6 70 00 00 02', delivery_days = 7
where name = 'LogiNord Fournitures' and contact_email is null;
update public.suppliers set contact_email = 'supply@atlantic.cm', contact_phone = '+237 6 70 00 00 03', delivery_days = 10
where name = 'Atlantic Supply Co.' and contact_email is null;

-- Prix DAPI par produit (si absent)
insert into public.commodity_prices (product_id, price_per_unit, currency, source)
select p.id, v.price, 'XAF', 'manual'
from public.products p
cross join lateral (
  select (500 + (p.id * 137) % 4500)::numeric(14,2) as price
) v
where not exists (
  select 1 from public.commodity_prices cp where cp.product_id = p.id
);

-- Vérifier que purchase_orders a le bon schéma
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'purchase_orders'
      and column_name = 'order_number'
  ) then
    raise exception 'Schéma purchase_orders incomplet. Exécutez supabase_v4_fix_schema.sql avant ce seed.';
  end if;
end $$;

-- Commandes historiques liées aux produits réels
insert into public.purchase_orders (
  order_number,
  product_id,
  warehouse_id,
  supplier_id,
  quantity,
  unit_cost,
  total_cost,
  currency,
  status,
  predicted,
  expected_delivery,
  notes,
  created_at
)
select
  'CMD-' || upper(substr(md5(p.id::text || s.id::text || g.idx::text), 1, 8)),
  p.id,
  p.warehouse_id,
  s.id,
  g.qty,
  cp.price_per_unit,
  round(g.qty * cp.price_per_unit, 2),
  'XAF',
  g.st,
  g.pred,
  (current_date + (s.delivery_days || ' days')::interval)::date,
  g.note,
  now() - (g.days_ago || ' days')::interval
from (
  select
    pr.id,
    pr.warehouse_id,
    row_number() over (order by pr.id) as rn
  from public.products pr
  limit 12
) p
join lateral (
  select id, coalesce(delivery_days, 7) as delivery_days
  from public.suppliers
  order by rating desc
  offset ((p.rn - 1) % greatest(1, (select count(*)::int from public.suppliers)))
  limit 1
) s on true
join lateral (
  select coalesce(
    (select price_per_unit from public.commodity_prices where product_id = p.id order by recorded_at desc limit 1),
    1500::numeric
  ) as price_per_unit
) cp on true
join (
  values
    (1, 120::numeric, 'delivered', false, 'Réapprovisionnement planifié', 45),
    (2, 80::numeric,  'delivered', false, 'Livraison conforme', 38),
    (3, 200::numeric, 'shipped',   true,  'Commande prédite RADAR Pilote', 12),
    (4, 150::numeric, 'confirmed', false, 'En attente expédition', 8),
    (5, 60::numeric,  'pending',   true,  'Urgence stock faible', 3),
    (6, 90::numeric,  'pending',   false, null, 1),
    (7, 110::numeric, 'delivered', false, 'Commande trimestrielle', 60),
    (8, 75::numeric,  'cancelled', false, 'Annulée — doublon', 20),
    (9, 130::numeric, 'shipped',   false, 'Transit port Douala', 5),
    (10, 95::numeric, 'confirmed', true,  'Auto-commande agent', 6),
    (11, 140::numeric,'delivered', false, null, 28),
    (12, 50::numeric, 'pending',   false, 'Test opérateur', 0)
) as g(idx, qty, st, pred, note, days_ago) on g.idx = p.rn
where not exists (select 1 from public.purchase_orders limit 1);
