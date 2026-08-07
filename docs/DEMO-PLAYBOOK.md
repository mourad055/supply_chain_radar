# Playbook démo — Supply Chain Radar v7

Préparer une démo fiable en **moins de 10 minutes**, avec **3 personas × 3 interfaces**.

## 1) Préconditions

- `npm run build` OK (ou `npm run dev` pour itérer)
- `.env.local` :
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `GROQ_API_KEY`
  - optionnel : `NEXT_PUBLIC_ENABLE_SIMULATOR=true`
- SQL migré (jusqu’à `supabase_v6_setup.sql` + settings + fix stock)

## 2) Seed comptes (3 personas)

```bash
npm run seed:demo:users
```

| Email | Rôle | Home après login |
|-------|------|------------------|
| **`admin@scr.cm`** | admin | `/admin` |
| **`manager@scr.cm`** | manager | `/manage` |
| **`ops@scr.cm`** | operator | `/ops` |

Mot de passe : `DemoScr2026!` (ou `DEMO_DEFAULT_PASSWORD`).

Alias rétrocompatibles : `admin.demo@scr.cm`, `manager.demo@scr.cm`, `operator.demo@scr.cm`.

## 3) Seed données ops (optionnel)

```bash
npm run seed:demo:ops
# ou tout d’un coup :
npm run seed:demo
```

Injecte alertes, mouvements, notifications, journal IA (`[DEMO_SEED_V1]`).

## 4) Lancement

```bash
npm run dev
```

→ http://localhost:3000/login

## 5) Scénario « 3 personas × 3 interfaces » (~4 min)

### A — Opérateur (`ops@scr.cm`) → `/ops`
1. Login → badge **Opérations · Opérateur**
2. Home : file d’alertes + accès rapides
3. `/ops/alerts` master-detail, `/ops/radar`, `/ops/orders` (**transferts en lecture seule**)
4. Taper `/admin/users` ou `/users` → **redirigé** vers `/ops` (RBAC)

### B — Manager (`manager@scr.cm`) → `/manage`
1. Login → badge **Pilotage · Manager**
2. Home : KPI + AgentPanel
3. `/manage/orders` : transferts **actionnables** (Approuver → Départ → Livré)
4. `/manage/suppliers`, `/manage/agent-log`
5. `/admin` → **redirigé** (pas d’accès gouvernance)

### C — Admin (`admin@scr.cm`) → `/admin`
1. Login → badge **Admin · Administrateur**
2. Home : compteurs users + cartes gouvernance
3. `/admin/users`, `/admin/ai-showcase`, `/admin/agent-log`
4. FAB **Simulateur de crise** (espace admin uniquement)
5. Lien **Pilotage** → `/manage` (super-set)

## 6) Checklist orale (jury)

- [ ] « Trois rôles, trois espaces : ops / manage / admin »
- [ ] Badge rôle visible en < 10 s après login
- [ ] Operator ne voit jamais Users ni Simulateur
- [ ] Manager pilote décisions / transferts sans écran admin
- [ ] Admin gouverne users + IA showcase + simulateur
- [ ] Anciennes URLs (`/dashboard`, `/alerts`…) redirigent selon le rôle
- [ ] Différenciateur IA : smart order + agent + radar 3D

## 7) Plan B

```bash
npm run seed:demo
```

Puis rejouer le scénario A → B → C avec les 3 comptes.

## Liens

- Roadmap rôles : `docs/ROADMAP-ROLES.md`
- Checklist orale détaillée : `docs/CHECKLIST-ORALE-ROLES.md`
- Documentation : `docs/DOCUMENTATION.md`
