# Supply Chain Radar — Project Context

## Itération actuelle : v7.0 (interfaces par rôle — Phase E ✅)

## Espaces par rôle (v7)
| Rôle | Home | Shell / nav | Compte démo |
|------|------|-------------|-------------|
| operator | `/ops` | Action terrain | `ops@scr.cm` |
| manager | `/manage` | Pilotage + agent | `manager@scr.cm` |
| admin | `/admin` | Gouvernance + simulateur | `admin@scr.cm` |

Mot de passe démo : `DemoScr2026!` · Seed : `npm run seed:demo:users`

Routes admin : `/admin/users`, `/admin/settings`, `/admin/ai-showcase`, `/admin/agent-log`  
Config : `lib/rbac.ts` · `lib/role-nav.ts` · `components/shell/role-shell.tsx`  
Migration : `/ops/*`, `/manage/*`, `/admin/*` + redirects middleware  
Roadmap : `docs/ROADMAP-ROLES.md` · Checklist orale : `docs/CHECKLIST-ORALE-ROLES.md`

## Couverture Bonus IA Compétition
✅ **Type 1 : Appel API IA** → Groq (Llama 3.3 70B + 3.1 8B fast)  
✅ **Type 2 : Modèle Local** → TensorFlow.js browser  
✅ **Type 3 : Agent IA** → SupplyChainAgent + SmartOrderService  
✅ **Type 4 : Pipeline RAG** → Base connaissances logistique  

## Fonctionnalités clés (v6 → v7)
- **SmartOrderService** : décision transfert vs fournisseur
- **Transferts** : timeline + transitions conditionnelles (manage)
- **Notifications** temps réel
- **Agent log** + **AI showcase** (admin)
- **Simulateur de crise** : FAB admin uniquement
- **UI ops** : master-detail, KPI actionnables, shells par rôle (`DESIGN.md`)

## Logique de décision (priorités)
1. **Transfert interne** si surplus > seuil × 2 sur un autre entrepôt (même produit par nom)
2. **Commande fournisseur** (meilleur rating) sinon
3. **autoExecute** si `daysUntilStockout <= 2` ET `confidence >= 60`
4. Countdown **30s** annulable avant exécution auto (UI)

## Tables Supabase clés
`warehouses` · `products` · `stock_movements` · `alerts` · `suppliers` · `purchase_orders` · `stock_transfers` · `notifications` · `agent_decisions` · `user_profiles`

## Stack
Next.js 16 | TypeScript | Tailwind v4 | Framer Motion | Recharts  
Supabase + Realtime | Groq API | TensorFlow.js

## SQL à exécuter (ordre)
1. `supabase_setup.sql`
2. `supabase_v4_fix_schema.sql`
3. `supabase_v4_orders_seed.sql`
4. `supabase_v5_setup.sql`
5. `supabase_v6_setup.sql`
6. `supabase_settings_profile.sql`
7. `supabase_fix_current_stock.sql`

## Variables d'environnement
- `GROQ_API_KEY` — routes `/api/*` IA
- `SUPABASE_SERVICE_ROLE_KEY` — seed démo
- `NEXT_PUBLIC_ENABLE_SIMULATOR=true` — simulateur hors dev (admin)

## Journal des modifications
| Version | Date | Action | Détail |
|---------|------|--------|--------|
| v1.0 | J1 | INIT | Setup Next.js + Supabase |
| v1.1 | J1 | ADD | Gemini API (remplacé v5.2) |
| v2.0 | J1 | ADD | Auth + Users + CRUD |
| v3.0 | J1 | REDESIGN | UI FleetYu |
| v3.1 | J1 | ADD | Images + responsive |
| v4.0 | J1 | ADD | PredictService + DAPI + Chatbot + Commandes |
| v5.0 | J1 | ADD | 4 types bonus IA + /ai-showcase |
| v5.1 | J1 | ADD | Fournisseurs + Radar 3D |
| v5.2 | J1 | MIGRATE | Gemini → Groq |
| v6.0 | J1 | ADD | Commandes intelligentes + Transferts + Notifications RT + Agent Log |
| v7.0 | J2 | ADD | Interfaces distinctes ops/manage/admin + RBAC + docs démo |
