# Supply Chain Radar v6.0 — Guide essentiel (phase questions)

> Document de révision : **quoi utiliser où**, **comment ça s’enchaîne**, **réponses courtes** pour le jury.

---

## 1. Pitch en 30 secondes

**Supply Chain Radar** supervise **4 entrepôts au Cameroun** (Douala, Yaoundé, Bafoussam, Garoua) : stocks, alertes, commandes fournisseurs, **transferts internes** et **IA** (prédictions, chat, agent autonome, RAG).  
Stack : **Next.js 16** + **Supabase** (données + auth + realtime) + **Groq** (LLM serveur) + **TensorFlow.js** (prédiction locale navigateur) + **Three.js** (radar 3D) + **Leaflet** (carte).

---

## 2. Technologie → fonctionnalité (tableau à retenir)

| Fonctionnalité | Technologie / fichier | Rôle |
|----------------|----------------------|------|
| **UI & pages** | Next.js 16 (App Router) | Routes `/dashboard`, `/orders`, `/radar`, etc. |
| **Style** | Tailwind CSS v4 + Framer Motion | Design, animations, countdown, timeline |
| **Base de données** | Supabase (PostgreSQL) | Entrepôts, produits, commandes, transferts, alertes |
| **Auth & rôles** | Supabase Auth + `middleware.ts` | Login, JWT, admin / manager / operator |
| **Temps réel** | Supabase Realtime | Notifications, transferts sur fiche entrepôt |
| **Cache client** | `lib/cache.ts` + `lib/offline-cache.ts` | Moins d’appels BDD, bannière hors-ligne |
| **Requêtes BDD** | `lib/queries.ts` | CRUD entrepôts, produits, KPIs, mouvements |
| **Graphiques dashboard** | Recharts (`stock-chart`, `warehouse-status-chart`) | Courbes stocks, camembert entrepôts |
| **Prix commandes (XAF)** | `lib/dapi-service.ts` | `commodity_prices` + `calculateOrderCost` |
| **Commandes** | `lib/order-service.ts` | `purchase_orders`, `createAutoOrder` |
| **Commandes intelligentes v6** | `lib/smart-order-service.ts` | Transfert **avant** fournisseur |
| **API IA (serveur)** | `lib/groq.ts` + `/app/api/*` | Clé **jamais** exposée au navigateur |
| **Prédiction sans réseau** | `lib/predict-service.ts` | Algorithmes déterministes (pas de LLM) |
| **Prédiction ML locale** | `lib/ml/local-model.ts` + TensorFlow.js | Réseau de neurones dans le navigateur |
| **Comparateur algo vs ML** | `lib/ml/prediction-comparator.ts` | Page produit / showcase |
| **Agent autonome** | `lib/agent/supply-chain-agent.ts` | Boucle toutes les 5 min côté client |
| **RAG expertise** | `lib/rag/knowledge-service.ts` | TF-IDF maison + Groq |
| **Chat RADAR** | `components/chat/chatbot.tsx` + `/api/chat` | Assistant ou Expertise |
| **Radar 3D** | Three.js + React Three Fiber (`radar-globe-3d.tsx`) | Anneaux, sweep, points cliquables |
| **Carte Cameroun** | Leaflet + react-leaflet (`cameroon-map.tsx`) | Marqueurs sync avec le 3D |
| **Toasts** | react-hot-toast | Confirmations, notifications IA |

---

## 3. Les 4 types d’IA (cœur du projet)

### Type 1 — API cloud (Groq / LLaMA)

| Élément | Détail |
|--------|--------|
| **Où** | `lib/groq.ts` — appelé **uniquement** depuis `app/api/**` |
| **Modèles** | `llama-3.3-70b-versatile` (principal), `llama-3.1-8b-instant` (rapide, ex. smart-order) |
| **Routes** | `/api/predict`, `/api/analyze-warehouse`, `/api/global-report`, `/api/chat`, `/api/rag-query`, `/api/smart-analyze`, `/api/smart-order/analyze` |
| **Pourquoi Groq** | Rapide, bon français, quota hackathon ; Gemini retiré en v5.2 |

**À dire au jury :** *« L’IA générative est côté serveur : le front appelle nos API Routes, qui appellent Groq avec la clé secrète. »*

---

### Type 2 — Modèle local (TensorFlow.js)

| Élément | Détail |
|--------|--------|
| **Où** | `lib/ml/local-model.ts` |
| **Où c’est utilisé** | `/ai-showcase`, comparaison sur fiche produit |
| **Entrées** | 7 features (stock, consommation, tendance, remplissage, etc.) |
| **Réseau** | Dense 16 → 8 → 1, prédit des **jours avant rupture** |
| **Intérêt** | Fonctionne **sans API** une fois le modèle chargé/entraîné |

**À dire au jury :** *« Ce n’est pas Groq : c’est un petit réseau entraîné dans le navigateur pour la démo offline et la comparaison avec l’algo métier. »*

---

### Type 3 — Agent IA autonome

| Élément | Détail |
|--------|--------|
| **Où** | `lib/agent/supply-chain-agent.ts` + hook `useAgent` |
| **Cycle** | `start(5 min)` → `analyze()` sur tous les produits |
| **Décisions** | `auto_order`, `auto_transfer`, `escalate_alert`, `rebalance_stock`, `notify_manager` |
| **v6** | En cas de rupture imminente → appelle `/api/smart-order/analyze` puis `execute` si `autoExecute` |
| **Journal** | Table `agent_decisions` + page `/agent-log` |

**Règles clés à retenir :**

- Rupture ≤ **2 jours** + confiance ≥ **60** → smart order (transfert prioritaire).
- Alerte non résolue > 24 h → escalade **critique**.
- Entrepôt remplissage < **15 %** → notification manager.
- Entrepôt > 90 % et autre < 30 % avec **même produit** → suggestion rééquilibrage (**pas** auto-exécuté).

---

### Type 4 — RAG (Retrieval Augmented Generation)

| Élément | Détail |
|--------|--------|
| **Où** | `lib/rag/knowledge-service.ts` + `/api/rag-query` |
| **Base** | Table `knowledge_base` (seed SQL v5) |
| **Recherche** | **TF-IDF simplifié** (pas d’embeddings OpenAI) : +3 titre, +2 mots-clés, +1 contenu |
| **Génération** | Top 3 docs → prompt Groq → réponse + **sources citées** |
| **UI** | Chatbot mode **Expertise** |

**À dire au jury :** *« On récupère d’abord les bons paragraphes en base, puis Groq rédige la réponse en s’appuyant sur ces sources. »*

---

## 4. Prédiction « métier » (sans LLM) — `predict-service.ts`

Utilisé partout (dashboard, agent, smart-order, cartes produit).

| Fonction | Formule / idée | Exemple oral |
|----------|----------------|--------------|
| `calculateDailyConsumption` | Sorties 30 j / nb jours actifs | 450 sorties / 15 j = 30 u/j |
| `predictDaysUntilStockout` | `floor(stock / conso jour)` | 120 / 30 = **4 jours** |
| `calculateFillRate` | `(stock / capacité) × 100` | 620 / 3000 ≈ **21 %** |
| `calculateConfidenceScore` | Plus de mouvements = plus fiable | 0 mvt → 10 %, 30+ → 95 % |
| `determineTrend` | Semaine 2 vs semaine 1 (14 j) | Hausse si +15 % |
| `calculateReorderQuantity` | Conso × (lead + 14) + seuil − stock | Quantité à commander |
| `analyzeProduct` | Agrège tout → `PredictResult` | Objet utilisé par l’UI |

**Stock critique (v6)** : `fillRate < 25 %` **OU** `daysUntilStockout ≤ 3`.

---

## 5. Commandes intelligentes v6 — `smart-order-service.ts`

```
analyzeAndDecide(productId, warehouseId)
        │
        ├─► PredictService : urgence, quantité, confiance
        │
        ├─► PRIORITÉ 1 : autre entrepôt avec MÊME nom produit
        │       surplus = quantité − (seuil × 2)
        │       si surplus > besoin/2 → transfert (15 000 XAF transport)
        │
        ├─► PRIORITÉ 2 : meilleur fournisseur (rating) + DAPI pour le coût
        │
        ├─► Groq FAST valide transfer vs supplier (phrase de raison)
        │
        └─► autoExecute si rupture ≤ 2 j ET confiance ≥ 60
                → executeDecision()
                    → stock_transfers OU purchase_orders
                    → notifications + agent_decisions
```

**UI** : `SmartDecisionCard` — compare les 2 options, **countdown 30 s** annulable, puis exécution.

**Fichiers** : `lib/smart-order-client.ts` (fetch front) → `/api/smart-order/analyze` et `/execute`.

---

## 6. Radar 3D & carte — conception

### Données

- `lib/radar/warehouses-geo.ts` : 4 entrepôts, GPS, couleur statut, positions 3D fixes, routes logistiques.

### Page `/radar`

- `radar-view.tsx` : état partagé `selectedId` entre **3D** et **carte**.
- Import **dynamic** `ssr: false` (Three.js et Leaflet = pas de SSR).

### Globe 3D (`radar-globe-3d.tsx`)

| Brique | Techno |
|--------|--------|
| Rendu | `@react-three/fiber` (Canvas) + `three` |
| Contrôles | `@react-three/drei` (OrbitControls) |
| Visuel | 3 anneaux elliptiques, secteur **sweep** animé (rotation), points colorés par statut |
| Clic | `onSelect(warehouseId)` → sync carte + carte info |
| Labels | Overlay HTML `radar-labels-overlay.tsx` |

### Carte (`cameroon-map.tsx`)

| Brique | Techno |
|--------|--------|
| Carte | **Leaflet** + tuiles OSM |
| Marqueurs | Custom + animation pulse |
| Sync | Même `selectedId` que le 3D |
| Fix CSS | Tuiles : `max-width: none` dans `globals.css` (conflit Tailwind) |

**À dire au jury :** *« Deux vues du même état React : un radar stylisé Three.js pour l’impact visuel, une carte réelle Leaflet pour le géographique. »*

---

## 7. Flux de données (schéma mental)

```
Utilisateur (navigateur)
    │
    ├─► Pages React (dashboard, orders, radar…)
    │       │
    │       ├─► lib/queries.ts ──────────► Supabase (lecture/écriture)
    │       ├─► predict-service (local, instantané)
    │       ├─► useAgent → SupplyChainAgent → fetch /api/smart-order/*
    │       └─► Chatbot → fetch /api/chat ou /api/rag-query
    │
    └─► API Routes (serveur Next.js)
            │
            ├─► groq.ts → Groq API (LLaMA)
            └─► smart-order-service (logique + BDD)

Supabase Realtime ──► useNotifications (navbar)
```

---

## 8. Fichiers « à connaître par cœur »

| Fichier | Une phrase |
|---------|------------|
| `CONTEXT.md` | Version, features, ordre SQL |
| `lib/queries.ts` | Toute la donnée métier Supabase |
| `lib/predict-service.ts` | Prédictions algorithmiques |
| `lib/smart-order-service.ts` | Transfert vs fournisseur |
| `lib/groq.ts` | Client LLM serveur |
| `lib/agent/supply-chain-agent.ts` | Boucle décisions automatiques |
| `lib/rag/knowledge-service.ts` | Recherche + sources RAG |
| `middleware.ts` | Protège les routes, login public |
| `types/index.ts` | Interfaces TypeScript |
| `components/radar/radar-globe-3d.tsx` | Scene 3D |
| `components/orders/smart-decision-card.tsx` | UX décision IA |

---

## 9. Auth & rôles

| Rôle | En pratique |
|------|-------------|
| **admin** | Tout + utilisateurs + simulateur crise |
| **manager** | Gestion opérationnelle (entrepôts, commandes, approuver transferts) |
| **operator** | Consultation / actions limitées |

- Login : `/login` → Supabase Auth.  
- Routes publiques : `/`, `/login`.  
- `NEXT_PUBLIC_OFFLINE_MODE=true` : bypass auth (démo sans réseau Supabase).

---

## 10. Tables Supabase importantes

| Table | Contenu |
|-------|---------|
| `warehouses`, `products`, `stock_movements` | Cœur logistique |
| `alerts` | Alertes opérationnelles (urgence) |
| `purchase_orders` | Commandes fournisseurs (`predicted: true` si IA) |
| `stock_transfers` | **v6** — transferts inter-entrepôts |
| `suppliers`, `commodity_prices` | Fournisseurs + prix DAPI |
| `agent_decisions` | Journal agent (+ `savings_xaf`, `transfer_id`, `order_id`) |
| `knowledge_base` | Documents RAG |
| `notifications` | **v6** — temps réel |
| `user_profiles` | Rôle lié à `auth.users` |

Scripts SQL : `supabase_setup.sql` → v4 → v5 → **`supabase_v6_setup.sql`**.

---

## 11. Questions jury probables — réponses courtes

**Pourquoi 4 types d’IA ?**  
Couvrir le cahier hackathon : API cloud, modèle local, agent autonome, RAG documentaire.

**Pourquoi Groq et pas OpenAI ?**  
Latence, coût, bon français ; migration depuis Gemini (v5.2).

**Différence PredictService vs Groq predict ?**  
PredictService = règles + historique mouvements, **offline**, reproductible.  
`/api/predict` = texte explicatif **généré** par LLM pour l’utilisateur.

**Pourquoi transfert avant commande ?**  
Plus rapide et moins cher (15 000 XAF fixe vs prix DAPI × quantité) si un autre site a du surplus.

**Où est la clé API ?**  
`GROQ_API_KEY` dans `.env.local`, lue seulement dans `app/api/**`.

**Le radar est-il connecté à la BDD ?**  
Les positions/statuts démo viennent de `warehouses-geo.ts` ; la prod peut aligner sur Supabase. La **sélection** est partagée en React entre 3D et carte.

**Agent tourne où ?**  
Dans le **navigateur** (`useAgent` + `setInterval`), pas sur un serveur dédié — acceptable hackathon ; en prod on passerait par un cron / Edge Function.

**Sécurité données ?**  
RLS Supabase, middleware Next.js, clé Groq côté serveur uniquement.

**Realtime ?**  
`notifications` + canal Supabase sur `stock_transfers` (fiche entrepôt).

---

## 12. Pages à citer rapidement

| URL | Message clé |
|-----|-------------|
| `/dashboard` | KPIs, graphiques, agent, alertes intelligentes |
| `/radar` | 3D + carte synchronisées |
| `/orders` | Commandes + onglet **Transferts** + historique décisions IA |
| `/warehouses/[id]` | **Analyser & Commander** + transferts en cours |
| `/ai-showcase` | Démo des 4 briques IA |
| `/agent-log` | Transparence décisions + économies XAF |
| `/notifications` | Historique notifications |

---

## 13. Variables d’environnement

| Variable | Obligatoire | Usage |
|----------|-------------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Oui | Client Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Oui | Client Supabase |
| `GROQ_API_KEY` | Oui (IA) | API Routes uniquement |
| `NEXT_PUBLIC_OFFLINE_MODE` | Non | Démo sans auth |
| `NEXT_PUBLIC_ENABLE_SIMULATOR` | Non | Bouton crise hors dev |

---

## 14. Checklist avant la soutenance

- [ ] Exécuter `supabase_v6_setup.sql` si transferts/notifications vides  
- [ ] `GROQ_API_KEY` renseignée  
- [ ] Savoir expliquer **transfert vs commande** en 1 minute  
- [ ] Savoir dessiner le flux **4 types IA**  
- [ ] Ouvrir `/radar` et montrer la **sync** clic 3D ↔ carte  
- [ ] Montrer **SmartDecisionCard** + annulation countdown  
- [ ] Mentionner **économies XAF** (`savings_xaf`) dans `agent_decisions`  

---

*Supply Chain Radar v6.0 — ESTLC Ébolowa — Hackathon J.U.I.N 2026 — Logistique, FinTech & Data Engineering*
