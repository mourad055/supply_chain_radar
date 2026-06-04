# Supply Chain Radar — Project Context

## Itération actuelle : v5.2

## Couverture Bonus IA Compétition
✅ **Type 1 : Appel API IA** → Groq (Llama 3.3 70B)  
   (predict, analyze-warehouse, chat enrichi, smart-analyze, RAG augmenté)

✅ **Type 2 : Modèle Local** → TensorFlow.js browser  
   (régression, prédiction offline, comparateur algorithmique vs ML)

✅ **Type 3 : Agent IA** → SupplyChainAgent autonome  
   (auto-order, escalade alertes, notification manager, analyse continue)

✅ **Type 4 : Pipeline RAG** → Base connaissances logistique  
   (recherche TF-IDF + Groq augmenté + sources citées)

## Stack
Next.js 16 | TypeScript | Tailwind v4 | Framer Motion | Recharts  
Supabase + Realtime | Groq API (groq-sdk) | TensorFlow.js (@tensorflow/tfjs)

## Nouvelles fonctionnalités v5.0
- Chat RADAR enrichi (contexte Supabase + tags d'action ORDER/REPORT)
- Toggle Assistant / Expertise (RAG) dans le chatbot
- `/api/smart-analyze` — analyse comparative multi-entrepôts
- `LocalPredictionModel` — TF.js lazy, localStorage
- `PredictionComparison` — consensus algorithmique + ML
- `SupplyChainAgent` + panneau dashboard
- `/ai-showcase` — démo jury des 4 types IA

## Nouvelles fonctionnalités v5.1
- Page **/suppliers** — CRUD fournisseurs (admin/manager)
- **Nouvelle commande** depuis /orders
- Script `supabase_v4_orders_seed.sql` — historique commandes + prix DAPI
- Page **/radar** — Radar 3D (Three.js/R3F) + carte Leaflet Cameroun synchronisés

## Migration v5.2
- **Gemini → Groq** : `lib/groq.ts` remplace `lib/gemini.ts`
- Modèles : `llama-3.3-70b-versatile` (principal), `llama-3.1-8b-instant` (léger)
- Variable d'environnement : `GROQ_API_KEY` (server-only)

## Pages
/dashboard, **/radar**, /warehouses, /products, /orders, **/suppliers**, /alerts, /users, /login, /ai-showcase

## SQL v5
Exécuter `supabase_v5_setup.sql` : agent_decisions, predictive_alerts, knowledge_base (+ seed RAG)

## Journal des modifications
| Version | Date | Action  | Détail |
|---------|------|---------|--------|
| v1.0 | J1 | INIT | Setup Next.js + Supabase |
| v1.1 | J1 | ADD | Gemini API (remplacé v5.2) |
| v2.0 | J1 | ADD | Auth + Users + CRUD |
| v3.0 | J1 | REDESIGN | UI FleetYu |
| v3.1 | J1 | ADD | Images + responsive |
| v4.0 | J1 | ADD | PredictService + DAPI + Chatbot + Commandes + Realtime |
| v5.0 | J1 | ADD | 4 types bonus IA + /ai-showcase |
| v5.1 | J1 | ADD | Gestion fournisseurs /suppliers + seed commandes + création commande |
| v5.1 | J1 | ADD | Radar 3D + Carte Cameroun — Three.js/R3F + Leaflet, synchronisés |
| v5.2 | J1 | MIGRATE | Gemini → Groq (Llama 3.3 70B) — toutes les routes API migrées |

## SQL à exécuter (ordre)
1. `supabase_setup.sql` — base
2. **`supabase_v4_fix_schema.sql`** — corrige schéma commandes/fournisseurs (si erreur colonne manquante)
3. `supabase_v4_setup.sql` — alternative si base vierge
4. `supabase_v4_orders_seed.sql` — historique commandes + prix
5. `supabase_v5_setup.sql` — agent, RAG

## Variables d'environnement IA
- `GROQ_API_KEY` — clé Groq (obligatoire pour les routes `/api/*` IA)
- `GEMINI_API_KEY` — **obsolète** depuis v5.2
