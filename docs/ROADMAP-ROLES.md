# Roadmap — Interfaces distinctes par rôle

> Objectif : passer d’une app partagée (navbar filtrée) à **trois espaces métier cloisonnés**, sur le modèle FretCorridor (`/bureau`, `/chargeur`, `/admin`), adapté au domaine stock SCR.
>
> Statut : **Phase E livrée — v7.0 complète** · Date : 2026-07-30 · Cible : v7.0

---

## 1. Les 3 rôles — missions claires

| Rôle | Persona | Mission principale | Question qu’il se pose |
|------|---------|-------------------|------------------------|
| **operator** | Agent terrain / magasinier | **Exécuter** : voir les alertes, suivre stocks, lancer/suivre commandes & transferts | « Qu’est-ce que je dois faire maintenant ? » |
| **manager** | Responsable logistique | **Piloter** : décisions smart order, fournisseurs, entrepôts, agent IA, rapports | « Où sont les risques et comment rééquilibrer ? » |
| **admin** | Back-office / admin système | **Gouverner** : users, paramètres globaux, simulateur, audit, showcase IA | « Qui a accès à quoi, et le système est-il sain ? » |

### Matrice des responsabilités

| Capacité | Operator | Manager | Admin |
|----------|:--------:|:-------:|:-----:|
| Consulter dashboard ops | ✅ | ✅ | ✅ (vue synthétique) |
| Radar 3D / carte | ✅ | ✅ | ✅ |
| Alertes (lire + analyser) | ✅ | ✅ | ✅ |
| Commandes (lire) | ✅ | ✅ | ✅ |
| Commandes (créer / avancer statut) | ✅ lecture + suggérer | ✅ | ✅ |
| Transferts (avancer statut) | ❌ (suivi seul) | ✅ | ✅ |
| CRUD entrepôts / produits | ❌ | ✅ | ✅ |
| Fournisseurs | ❌ | ✅ | ✅ |
| Agent IA / agent-log | ❌ | ✅ | ✅ |
| Smart order / auto-exécutions | ❌ | ✅ | ✅ |
| Rapport global / export | ❌ | ✅ | ✅ |
| AI Showcase | ❌ | lecture optionnelle | ✅ |
| Utilisateurs / rôles | ❌ | ❌ | ✅ |
| Paramètres globaux | compte seul | compte + prefs ops | tout |
| Simulateur de crise | ❌ | ❌ | ✅ |

---

## 2. Architecture cible des interfaces

### Routes (espaces distincts)

```
/login · /register · /          → publics

/ops/*                          → OPERATOR (+ manager/admin en consultation possible)
  /ops                  home ops (file d’actions)
  /ops/radar
  /ops/alerts
  /ops/orders
  /ops/warehouses
  /ops/products
  /ops/notifications

/manage/*                       → MANAGER (+ admin)
  /manage               home pilotage (KPI + décisions)
  /manage/radar
  /manage/alerts
  /manage/orders        (+ transferts actionnables)
  /manage/warehouses
  /manage/products
  /manage/suppliers
  /manage/agent-log
  /manage/notifications
  /manage/settings

/admin/*                        → ADMIN uniquement
  /admin                home gouvernance
  /admin/users
  /admin/ai-showcase
  /admin/agent-log
  /admin/settings
  /admin/simulator      (ou FAB réservé admin)
```

### Shells distincts (3 navbars)

| Espace | Shell | Nav typique | Couleur d’accent UI |
|--------|-------|-------------|---------------------|
| `/ops` | `OpsShell` | Actions, Alertes, Radar, Commandes, Stocks | primary (émeraude) |
| `/manage` | `ManageShell` | Pilotage, Décisions, Fournisseurs, Agent | warning / primary |
| `/admin` | `AdminShell` | Users, IA, Audit, Settings | accent (indigo) |

Chaque shell = logo + **badge rôle** + nav courte + notifs + profil.  
Pas de menu « Plus » surchargé : **max 5–6 liens primaires**.

### Home post-login (redirection)

| Rôle | Redirect après login |
|------|----------------------|
| operator | `/ops` |
| manager | `/manage` |
| admin | `/admin` |

Middleware : session **et** rôle vs préfixe de route. Accès interdit → redirect vers home du rôle.

---

## 3. Contenu de chaque home (interfaces distinctes)

### `/ops` — Centre d’action terrain
- **File du jour** : alertes critiques + transferts en cours (lecture) + commandes à suivre
- KPI légers cliquables (alertes, stocks bas)
- Accès rapide Radar / Alertes / Commandes
- **Pas** de panneau agent, pas de CRUD, pas de fournisseurs

### `/manage` — Cockpit pilotage
- KPI complets + liens d’action
- Panneau Agent IA + dernières décisions
- Alertes smart + smart order
- Accès fournisseurs, transferts actionnables, rapports

### `/admin` — Gouvernance
- Stats users / rôles
- Liens Users, Settings, AI Showcase, Agent Log
- Santé système (option MVP : compteurs + liens)
- Simulateur de crise

---

## 4. Principes techniques (MVP, pas d’over-engineering)

1. **Réutiliser** les pages/composants existants — ne pas dupliquer la logique métier.
2. Structure App Router :
   ```
   app/(ops)/ops/...
   app/(manage)/manage/...
   app/(admin)/admin/...
   ```
   avec `layout.tsx` = shell du rôle.
3. Extraire les vues actuelles en composants (`AlertsView`, `OrdersView`…) montés dans les routes rôle avec `mode: "ops" | "manage" | "admin"` (props de droits).
4. **Middleware RBAC** : préfixe → rôles autorisés.
5. Garder `/dashboard`, `/alerts`… en **redirects 301** vers les nouvelles routes (compat bookmarks / démo).
6. Ne **pas** toucher `queries.ts` / mapping types sauf besoin RBAC côté profil.
7. Chatbot : visible ops + manage ; optionnel admin.

---

## 5. Phases de livraison

### Phase A — Fondation RBAC (0.5–1 j) ✅
- [x] Table de config `ROLE_HOME` + `ROUTE_ACCESS` (`lib/rbac.ts`)
- [x] Middleware : redirect login → home rôle ; garde préfixe `/ops|/manage|/admin`
- [x] Helpers `canAccess(role, path)`, `getHomeForRole(role)`
- [x] Homes stubs `/ops`, `/manage`, `/admin` + garde routes legacy (`/users`, etc.)
- [x] Comptes démo : `ops@scr.cm` / `manager@scr.cm` / `admin@scr.cm` (+ alias `.demo`)

**Done quand :** un operator ne peut plus ouvrir `/users` ni `/admin/*` même via URL.

### Phase B — Shells + homes (1–1.5 j) ✅
- [x] `RoleShell` partagé + nav dédiée (`lib/role-nav.ts`)
- [x] Layouts `/ops`, `/manage`, `/admin` + homes distinctes enrichies
- [x] Badge espace · rôle visible dans chaque shell
- [x] Routes legacy enveloppées du shell du rôle (`shellSpaceForLegacy`) jusqu’à Phase C

**Done quand :** après login, chaque rôle atterrit sur une home différente, avec nav différente.

### Phase C — Migration des écrans ops/manage (1–2 j) ✅
- [x] Monter alertes, radar, commandes, entrepôts, produits sous `/ops` et `/manage`
- [x] Props `canManage` dérivées du rôle (ops en lecture sur `/ops/orders`)
- [x] Transferts actionnables **uniquement** sous `/manage` (ops = lecture + timeline)
- [x] Redirects depuis anciennes URLs (`/dashboard`, `/alerts`, `/orders`, etc.)

**Done quand :** parcours démo operator vs manager sans croiser les menus.

### Phase D — Espace admin (0.5–1 j) ✅
- [x] `/admin/users`, `/admin/settings`, `/admin/ai-showcase`, `/admin/agent-log`
- [x] Simulateur réservé admin (FAB uniquement dans l’espace `/admin`)
- [x] Home admin avec cartes d’entrée + carte simulateur

**Done quand :** admin gère users/settings sans passer par le shell manage.

### Phase E — Polish & doc (0.5 j) ✅
- [x] Mettre à jour `CONTEXT.md`, `DOCUMENTATION.md`, playbook démo
- [x] Seeds : 3 users clairement nommés (`ops@scr.cm`, `manager@scr.cm`, `admin@scr.cm`)
- [x] Checklist orale : `docs/CHECKLIST-ORALE-ROLES.md` (« 3 personas × 3 interfaces »)

**Done quand :** un jury peut rejouer la démo A→B→C avec 3 comptes en < 10 min.

## 6. Hors scope (volontairement)

- Multi-tenant / white-label
- Nouveaux rôles (`viewer`, `auditor`…)
- RLS PostgreSQL fine par rôle (peut suivre en v7.1)
- Refonte visuelle totale (on réutilise tokens + master-detail déjà en place)

---

## 7. Ordre de build recommandé

```mermaid
flowchart LR
  A[Phase A RBAC middleware] --> B[Phase B Shells + homes]
  B --> C[Phase C Écrans ops/manage]
  B --> D[Phase D Admin]
  C --> E[Phase E Doc + seeds]
  D --> E
```

**Effort total estimé :** ~4–6 jours hackathon/équipe, ou **2–3 sprints courts** solo.

---

## 8. Critères de succès produit

1. Un jury / utilisateur comprend en **10 s** « qui fait quoi » (badge rôle + home).
2. Operator ne voit **jamais** Users / Simulateur / CRUD fournisseurs.
3. Manager pilote décisions sans écran admin.
4. Admin gouverne sans polluer la nav ops.
5. Zéro duplication de logique métier (vues partagées, shells différents).

---

## 9. Décision à valider avant code

| Question | Proposition |
|----------|-------------|
| Manager peut-il ouvrir `/ops` ? | **Oui** (lecture élargie) — ou non pour cloisonnement strict |
| Admin a-t-il aussi `/manage` ? | **Oui** (super-set) + home `/admin` |
| Anciennes URLs `/dashboard` ? | Redirect vers home du rôle |
| Operator peut-il créer une commande ? | **Oui suggérer / créer** ; validation manager si besoin (MVP : créer OK, transferts non) |

→ Valider ces 4 points, puis enchaîner **Phase A**.
