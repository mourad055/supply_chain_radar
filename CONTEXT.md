# Supply Chain Radar — Project Context

## Itération actuelle : v6.0

## Couverture Bonus IA Compétition
✅ **Type 1 : Appel API IA** → Groq (Llama 3.3 70B + 3.1 8B fast)  
✅ **Type 2 : Modèle Local** → TensorFlow.js browser  
✅ **Type 3 : Agent IA** → SupplyChainAgent + SmartOrderService  
✅ **Type 4 : Pipeline RAG** → Base connaissances logistique  

## Nouvelles fonctionnalités v6.0
- **SmartOrderService** : décision transfert vs fournisseur (priorité transfert interne)
- **Transferts inter-entrepôts** automatiques (`stock_transfers`)
- **Agent IA enrichi** : auto_transfer, rééquilibrage préventif
- **SmartDecisionCard** : comparaison options + countdown 30s annulable
- **TransferTimeline** : suivi visuel des transferts
- **Notifications temps réel** (Supabase Realtime + dropdown navbar)
- **Page /agent-log** : journal complet des décisions
- **Page /notifications** : historique notifications
- **Simulateur de crise** : admin / dev (`StockSimulator`)
- Onglet **Transferts** sur `/orders`

## Logique de décision (priorités)
1. **Transfert interne** si surplus > seuil × 2 sur un autre entrepôt (même produit par nom)
2. **Commande fournisseur** (meilleur rating) sinon
3. **autoExecute** si `daysUntilStockout <= 2` ET `confidence >= 60`
4. Countdown **30s** annulable avant exécution auto (UI)

## Nouvelles tables Supabase
| Table | Rôle |
|-------|------|
| `stock_transfers` | Transferts inter-entrepôts |
| `notifications` | Notifications temps réel |
| `agent_decisions` + | `transfer_id`, `order_id`, `savings_xaf`, type `auto_transfer` |

## Stack
Next.js 16 | TypeScript | Tailwind v4 | Framer Motion | Recharts  
Supabase + Realtime | Groq API | TensorFlow.js

## Pages
/dashboard, /radar, /warehouses, /products, /orders, /suppliers, /alerts, /users, /login, /ai-showcase, **/agent-log**, **/notifications**

## SQL à exécuter (ordre)
1. `supabase_setup.sql`
2. `supabase_v4_fix_schema.sql`
3. `supabase_v4_orders_seed.sql`
4. `supabase_v5_setup.sql`
5. **`supabase_v6_setup.sql`** ← v6.0

## Variables d'environnement
- `GROQ_API_KEY` — routes `/api/*` IA
- `NEXT_PUBLIC_ENABLE_SIMULATOR=true` — simulateur hors dev (optionnel)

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
