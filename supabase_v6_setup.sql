-- ============================================================
-- Supply Chain Radar — Setup Supabase v6.0
-- Commandes intelligentes + transferts + notifications
-- ============================================================

-- Transferts inter-entrepôts
create table if not exists public.stock_transfers (
  id serial primary key,
  product_id integer references public.products(id) on delete set null,
  from_warehouse_id integer references public.warehouses(id) on delete set null,
  to_warehouse_id integer references public.warehouses(id) on delete set null,
  quantity integer not null check (quantity > 0),
  status varchar(20) not null default 'pending'
    check (status in (
      'pending', 'approved', 'in_transit',
      'delivered', 'cancelled'
    )),
  triggered_by varchar(20) not null default 'manual'
    check (triggered_by in ('manual', 'agent', 'predict')),
  ai_reasoning text,
  requested_at timestamptz not null default now(),
  approved_at timestamptz,
  delivered_at timestamptz
);

create index if not exists idx_stock_transfers_status
  on public.stock_transfers (status, requested_at desc);

-- Notifications temps réel
create table if not exists public.notifications (
  id serial primary key,
  user_id uuid references auth.users(id) on delete cascade,
  type varchar(30) check (type in (
    'auto_order', 'auto_transfer',
    'stock_critical', 'order_delivered',
    'agent_decision', 'transfer_approved'
  )),
  title varchar(200),
  message text,
  metadata jsonb,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_read
  on public.notifications (user_id, read, created_at desc);

-- Historique décisions IA enrichi
alter table public.agent_decisions
  add column if not exists transfer_id integer references public.stock_transfers(id) on delete set null;

alter table public.agent_decisions
  add column if not exists order_id integer references public.purchase_orders(id) on delete set null;

alter table public.agent_decisions
  add column if not exists savings_xaf integer not null default 0;

-- Étendre les types de décisions agent
alter table public.agent_decisions drop constraint if exists agent_decisions_type_check;
alter table public.agent_decisions add constraint agent_decisions_type_check
  check (type in (
    'auto_order', 'auto_transfer', 'escalate_alert',
    'rebalance_stock', 'notify_manager'
  ));

-- RLS
alter table public.stock_transfers enable row level security;
alter table public.notifications enable row level security;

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
