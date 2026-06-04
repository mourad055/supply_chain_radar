-- ============================================================
-- Supply Chain Radar — Setup Supabase v5.0 (IA avancée)
-- ============================================================

-- Décisions de l'agent autonome
create table if not exists public.agent_decisions (
  id            bigserial primary key,
  type          text not null check (type in (
    'auto_order', 'escalate_alert', 'rebalance_stock', 'notify_manager'
  )),
  product_id    bigint references public.products(id) on delete set null,
  warehouse_id  bigint references public.warehouses(id) on delete set null,
  reasoning     text not null,
  confidence    numeric(5,2) not null default 0,
  action        text not null,
  executed      boolean not null default false,
  created_at    timestamptz not null default now()
);

create index if not exists idx_agent_decisions_created
  on public.agent_decisions (created_at desc);

-- Alertes prédictives (insights Gemini agent)
create table if not exists public.predictive_alerts (
  id          bigserial primary key,
  message     text not null,
  severity    text not null default 'info'
                check (severity in ('info', 'warning', 'critical')),
  source      text not null default 'agent',
  created_at  timestamptz not null default now()
);

-- Base de connaissances RAG
create table if not exists public.knowledge_base (
  id                  bigserial primary key,
  title               text not null,
  content             text not null,
  category            text not null default 'general',
  embedding_keywords  text not null default '',
  created_at          timestamptz not null default now()
);

-- RLS
do $$
declare t text;
begin
  foreach t in array array['agent_decisions','predictive_alerts','knowledge_base']
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "%I_all_authenticated" on public.%I;', t, t);
    execute format(
      'create policy "%I_all_authenticated" on public.%I for all to authenticated using (true) with check (true);',
      t, t
    );
  end loop;
end $$;

-- Données de connaissances logistiques (RAG)
insert into public.knowledge_base (title, content, category, embedding_keywords)
select * from (values
  (
    'EOQ — Quantité économique de commande',
    'La formule EOQ (Economic Order Quantity) minimise le coût total en équilibrant coûts de commande et de stockage. EOQ = sqrt((2 * D * S) / H) où D = demande annuelle, S = coût par commande, H = coût de stockage unitaire. Pour les PME camerounaises, appliquer un facteur de sécurité de 1,2 à 1,5 selon la fiabilité du fournisseur.',
    'approvisionnement',
    'eoq,quantité,commande,optimale,réapprovisionnement,formule'
  ),
  (
    'Niveaux d''alerte stock standard',
    'Trois niveaux recommandés : critique (stock ≤ seuil minimum), attention (stock ≤ 1,5 × seuil), nominal (au-dessus). Le délai de réaction critique est 24-48h. Documenter chaque alerte avec produit, entrepôt, urgence et action corrective.',
    'alertes',
    'alerte,seuil,critique,attention,nominal,rupture,stock'
  ),
  (
    'Délais fournisseurs Cameroun',
    'Douala port : 3-5 jours routier vers centres urbains. Yaoundé : +1-2 jours. Nord et Est : 5-10 jours selon saison des pluies. Prévoir 7 jours de lead time minimum pour commandes internationales via Douala. Contingence +3 jours en période de forte pluie.',
    'fournisseurs',
    'délai,fournisseur,cameroun,douala,yaoundé,lead time,livraison'
  ),
  (
    'Taux de remplissage entrepôt optimal',
    'Taux cible 70-85% pour flexibilité opérationnelle. Au-delà de 90% : risque de saturation et lenteur des mouvements. En dessous de 50% : sous-utilisation des capacités. Rééquilibrer entre entrepôts si écart > 25 points entre sites.',
    'entrepôt',
    'remplissage,capacité,entrepôt,optimal,saturation,rééquilibrage'
  ),
  (
    'Gestion des ruptures de stock',
    'Procédure : 1) Identifier produit et entrepôt affectés. 2) Activer fournisseur alternatif. 3) Commande d''urgence avec express si critique. 4) Communiquer aux opérateurs. 5) Post-mortem : ajuster seuil et consommation moyenne.',
    'rupture',
    'rupture,stock,urgence,fournisseur,alternatif,critique'
  )
) as v(title, content, category, embedding_keywords)
where not exists (select 1 from public.knowledge_base limit 1);
