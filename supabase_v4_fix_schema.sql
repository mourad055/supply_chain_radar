-- ============================================================
-- Supply Chain Radar — Correctif schéma v4 (commandes / fournisseurs)
-- À exécuter SI v4_setup ou v4_orders_seed échouent avec
-- "column does not exist" (table créée partiellement ou ancienne).
-- Idempotent : relançable sans danger.
-- ============================================================

-- ---------- SUPPLIERS ----------
create table if not exists public.suppliers (
  id          bigserial primary key,
  name        text not null,
  location    text,
  rating      numeric(3,2) default 4.0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.suppliers add column if not exists location text;
alter table public.suppliers add column if not exists rating numeric(3,2) default 4.0;
alter table public.suppliers add column if not exists active boolean not null default true;
alter table public.suppliers add column if not exists created_at timestamptz not null default now();
alter table public.suppliers add column if not exists contact_email text;
alter table public.suppliers add column if not exists contact_phone text;
alter table public.suppliers add column if not exists delivery_days integer default 7;

-- ---------- COMMODITY PRICES ----------
create table if not exists public.commodity_prices (
  id              bigserial primary key,
  product_id      bigint not null references public.products(id) on delete cascade,
  price_per_unit  numeric(14,2) not null,
  currency        text not null default 'XAF',
  source          text not null default 'manual',
  recorded_at     timestamptz not null default now()
);

alter table public.commodity_prices add column if not exists currency text not null default 'XAF';
alter table public.commodity_prices add column if not exists source text not null default 'manual';
alter table public.commodity_prices add column if not exists recorded_at timestamptz not null default now();

create index if not exists idx_commodity_prices_product
  on public.commodity_prices (product_id, recorded_at desc);

-- ---------- PURCHASE ORDERS ----------
-- Recréer proprement si la table existe sans les bonnes colonnes
do $$
declare
  has_order_number boolean;
begin
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'purchase_orders'
      and column_name = 'order_number'
  ) into has_order_number;

  if not has_order_number then
    -- Table absente ou schéma incompatible → drop & recreate (données perdues)
    drop table if exists public.purchase_orders cascade;
  end if;
end $$;

create table if not exists public.purchase_orders (
  id                 bigserial primary key,
  order_number       text not null unique,
  product_id         bigint not null references public.products(id) on delete restrict,
  warehouse_id       bigint not null references public.warehouses(id) on delete restrict,
  supplier_id        bigint not null references public.suppliers(id) on delete restrict,
  quantity           numeric(12,2) not null check (quantity > 0),
  unit_cost          numeric(14,2) not null default 0,
  total_cost         numeric(14,2) not null default 0,
  currency           text not null default 'XAF',
  status             text not null default 'pending',
  predicted          boolean not null default false,
  expected_delivery  date,
  notes              text,
  created_at         timestamptz not null default now()
);

-- Colonnes manquantes (si table créée par une version intermédiaire)
alter table public.purchase_orders add column if not exists order_number text;
alter table public.purchase_orders add column if not exists product_id bigint;
alter table public.purchase_orders add column if not exists warehouse_id bigint;
alter table public.purchase_orders add column if not exists supplier_id bigint;
alter table public.purchase_orders add column if not exists quantity numeric(12,2) not null default 1;
alter table public.purchase_orders add column if not exists unit_cost numeric(14,2) not null default 0;
alter table public.purchase_orders add column if not exists total_cost numeric(14,2) not null default 0;
alter table public.purchase_orders add column if not exists currency text not null default 'XAF';
alter table public.purchase_orders add column if not exists status text not null default 'pending';
alter table public.purchase_orders add column if not exists predicted boolean not null default false;
alter table public.purchase_orders add column if not exists expected_delivery date;
alter table public.purchase_orders add column if not exists notes text;
alter table public.purchase_orders add column if not exists created_at timestamptz not null default now();

-- Numéros de commande pour lignes existantes sans order_number
update public.purchase_orders
set order_number = 'CMD-' || upper(substr(md5(id::text || random()::text), 1, 8))
where order_number is null;

-- Contrainte unique sur order_number (si pas déjà présente)
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'purchase_orders_order_number_key'
  ) then
    alter table public.purchase_orders
      add constraint purchase_orders_order_number_key unique (order_number);
  end if;
exception
  when others then
    raise notice 'Contrainte order_number déjà présente ou données dupliquées : %', sqlerrm;
end $$;

create index if not exists idx_purchase_orders_status
  on public.purchase_orders (status, created_at desc);

-- ---------- RLS ----------
do $$
declare t text;
begin
  foreach t in array array['suppliers','commodity_prices','purchase_orders']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "%I_all_authenticated" on public.%I;', t, t);
    execute format(
      'create policy "%I_all_authenticated" on public.%I for all to authenticated using (true) with check (true);',
      t, t
    );
  end loop;
end $$;

-- Fournisseurs de base (si vide)
insert into public.suppliers (name, location, rating, contact_email, contact_phone, delivery_days)
select * from (values
  ('AgroCam Distribution', 'Douala', 4.8, 'contact@agrocam.cm', '+237 6 70 00 00 01', 5),
  ('LogiNord Fournitures', 'Yaoundé', 4.5, 'achats@loginord.cm', '+237 6 70 00 00 02', 7),
  ('Atlantic Supply Co.', 'Kribi', 4.2, 'supply@atlantic.cm', '+237 6 70 00 00 03', 10),
  ('Centrale Riz du Littoral', 'Douala', 4.6, 'riz@littoral.cm', '+237 6 70 00 00 04', 4),
  ('TransSahel Logistique', 'Garoua', 4.0, 'ops@transsahel.cm', '+237 6 70 00 00 05', 14)
) as v(name, location, rating, contact_email, contact_phone, delivery_days)
where not exists (select 1 from public.suppliers limit 1);
