-- ============================================================
-- Supply Chain Radar — Setup Supabase v4.0
-- DAPI, fournisseurs, commandes
--
-- En cas d'erreur "column does not exist" sur une table déjà
-- partiellement créée, exécutez d'abord :
--   supabase_v4_fix_schema.sql
-- ============================================================

-- Fournisseurs
create table if not exists public.suppliers (
  id          bigserial primary key,
  name        text not null,
  location    text,
  rating      numeric(3,2) default 4.0 check (rating >= 0 and rating <= 5),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.suppliers add column if not exists contact_email text;
alter table public.suppliers add column if not exists contact_phone text;
alter table public.suppliers add column if not exists delivery_days integer default 7;

-- Prix matières premières (DAPI)
create table if not exists public.commodity_prices (
  id              bigserial primary key,
  product_id      bigint not null references public.products(id) on delete cascade,
  price_per_unit  numeric(14,2) not null,
  currency        text not null default 'XAF',
  source          text not null default 'manual'
                    check (source in ('manual', 'api', 'market')),
  recorded_at     timestamptz not null default now()
);

create index if not exists idx_commodity_prices_product
  on public.commodity_prices (product_id, recorded_at desc);

-- Commandes fournisseurs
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
  status             text not null default 'pending'
                       check (status in (
                         'pending', 'confirmed', 'shipped',
                         'delivered', 'cancelled'
                       )),
  predicted          boolean not null default false,
  expected_delivery  date,
  notes              text,
  created_at         timestamptz not null default now()
);

-- Colonnes manquantes si table pré-existante (schéma incomplet)
alter table public.purchase_orders add column if not exists order_number text;
alter table public.purchase_orders add column if not exists product_id bigint;
alter table public.purchase_orders add column if not exists warehouse_id bigint;
alter table public.purchase_orders add column if not exists supplier_id bigint;
alter table public.purchase_orders add column if not exists quantity numeric(12,2) default 1;
alter table public.purchase_orders add column if not exists unit_cost numeric(14,2) default 0;
alter table public.purchase_orders add column if not exists total_cost numeric(14,2) default 0;
alter table public.purchase_orders add column if not exists currency text default 'XAF';
alter table public.purchase_orders add column if not exists status text default 'pending';
alter table public.purchase_orders add column if not exists predicted boolean default false;
alter table public.purchase_orders add column if not exists expected_delivery date;
alter table public.purchase_orders add column if not exists notes text;
alter table public.purchase_orders add column if not exists created_at timestamptz default now();

update public.purchase_orders
set order_number = 'CMD-' || upper(substr(md5(id::text), 1, 8))
where order_number is null;

create index if not exists idx_purchase_orders_status
  on public.purchase_orders (status, created_at desc);

-- RLS (MVP : accès complet authenticated)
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

-- Données de démo fournisseurs (optionnel)
insert into public.suppliers (name, location, rating)
select * from (values
  ('AgroCam Distribution', 'Douala', 4.8),
  ('LogiNord Fournitures', 'Yaoundé', 4.5),
  ('Atlantic Supply Co.', 'Kribi', 4.2)
) as v(name, location, rating)
where not exists (select 1 from public.suppliers limit 1);

-- Realtime sur stock_movements (activer dans Dashboard > Database > Replication si besoin)
-- alter publication supabase_realtime add table stock_movements;
