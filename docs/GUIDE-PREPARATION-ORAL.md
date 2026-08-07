# Supply Chain Radar v7.0 — Guide essentiel (phase questions)

> Document de révision : **technologie → fonctionnalité**, logique IA, radar, commandes intelligentes, **3 rôles × 3 interfaces**.  
> À retenir pour expliquer le projet au jury sans entrer dans tous les détails du code.

---

## 1. En une phrase

**Supply Chain Radar** supervise **4 entrepôts au Cameroun** (Douala, Yaoundé, Bafoussam, Garoua) : stocks, alertes, commandes, **transferts** et **décisions IA** — avec un **radar 3D**, et depuis la **v7** des **interfaces distinctes** par rôle (`/ops`, `/manage`, `/admin`).

| Info | Valeur |
|------|--------|
| Version | **v7.0** |
| Stack | Next.js 16, TypeScript, Supabase, Groq, Three.js, Leaflet |
| Contexte | Hackathon J.U.I.N 2026 — ESTLC Ébolowa — Logistique / FinTech / Data |
| Personas | `ops@scr.cm` · `manager@scr.cm` · `admin@scr.cm` (mdp `DemoScr2026!`) |

Checklist orale rôles : `docs/CHECKLIST-ORALE-ROLES.md`.

---

## 2. Carte « quelle techno pour quoi ? »

| Fonctionnalité | Technologie | Fichier(s) clé |
|----------------|-------------|----------------|
| **Interface web** | Next.js 16 (App Router) + React 19 | `app/**`, `components/**` |
| **Style / UI** | Tailwind CSS v4 + Framer Motion | `app/globals.css`, composants |
| **Base de données** | Supabase (PostgreSQL) | `lib/supabase.ts`, `lib/queries.ts` |
| **Auth + rôles** | Supabase Auth + middleware RBAC | `middleware.ts`, `lib/rbac.ts`, `lib/auth.ts` |
| **Shells par rôle** | RoleShell + nav dédiée | `components/shell/role-shell.tsx`, `lib/role-nav.ts` |
| **Temps réel** | Supabase Realtime (WebSocket) | `useNotifications`, transferts entrepôt |
| **Graphiques dashboard** | Recharts | `components/dashboard/stock-chart.tsx` |
| **Radar 3D** | Three.js + React Three Fiber + Drei | `components/radar/radar-globe-3d.tsx` |
| **Carte Cameroun** | Leaflet + react-leaflet | `components/radar/cameroon-map.tsx` |
| **Prédictions stock (sans cloud)** | Algorithmes JS purs | `lib/predict-service.ts` |
| **Prix commandes (XAF)** | DAPI simulée en BDD | `lib/dapi-service.ts` → `commodity_prices` |
| **IA cloud (texte / JSON)** | **Groq API** — Llama 3.3 70B | `lib/groq.ts` → routes `/app/api/*` |
| **IA rapide (décisions courtes)** | Groq — **Llama 3.1 8B instant** | `/api/smart-order/analyze` |
| **Modèle local navigateur** | **TensorFlow.js** | `lib/ml/local-model.ts` |
| **Agent autonome** | Classe JS + timer 5 min | `lib/agent/supply-chain-agent.ts` |
| **Commandes intelligentes** | SmartOrderService | `lib/smart-order-service.ts` |
| **Chat assistant** | Groq + contexte Supabase | `/api/chat`, `components/chat/chatbot.tsx` |
| **Expertise logistique (RAG)** | TF-IDF maison + Groq | `lib/rag/knowledge-service.ts`, `/api/rag-query` |
| **Toasts / feedback** | react-hot-toast | pages + hooks |
| **Cache offline** | localStorage | `lib/offline-cache.ts` |

**Règle d’or sécurité :** `GROQ_API_KEY` est **uniquement** dans les **API Routes** (`app/api/**`), jamais exposée au navigateur.

---

## 3. Les 4 types d’IA (bonus compétition)

### Type 1 — API IA cloud (Groq)

| Élément | Détail |
|---------|--------|
| **Quoi** | Appels LLM via Internet |
| **Modèles** | `llama-3.3-70b-versatile` (principal), `llama-3.1-8b-instant` (rapide) |
| **Où** | `lib/groq.ts` + routes API |
| **À quoi ça sert** | Prédictions texte, analyse entrepôt, rapport global, chat, RAG, smart-analyze, validation décision commande |

**Routes API Groq :**

| Route | Rôle |
|-------|------|
| `POST /api/predict` | Analyse produit + recommandation commande |
| `POST /api/analyze-warehouse` | État global d’un entrepôt |
| `POST /api/global-report` | Rapport exécutif réseau |
| `POST /api/chat` | Chatbot RADAR (mode Assistant) |
| `POST /api/rag-query` | Mode Expertise (procédures logistiques) |
| `POST /api/smart-analyze` | Comparaison multi-entrepôts |
| `POST /api/smart-order/analyze` | Choix transfert vs fournisseur (JSON court) |
| `POST /api/smart-order/execute` | Exécute transfert ou commande |

---

### Type 2 — Modèle local (TensorFlow.js)

| Élément | Détail |
|---------|--------|
| **Quoi** | Petit réseau de neurones **dans le navigateur** |
| **Où** | `lib/ml/local-model.ts` |
| **À quoi ça sert** | Prédire « jours avant rupture » **sans API**, comparer avec l’algo classique |
| **UI** | Page `/ai-showcase`, composant `PredictionComparison` |

**7 features d’entrée** (stock, consommation, jour, tendance, etc.) → couches Dense 16 → 8 → 1.

---

### Type 3 — Agent IA autonome

| Élément | Détail |
|---------|--------|
| **Quoi** | Boucle automatique toutes les **5 minutes** |
| **Où** | `lib/agent/supply-chain-agent.ts` + hook `useAgent` |
| **Données** | Produits, entrepôts, mouvements via `queries` + `predict-service` |

**Règles principales à retenir :**

| Règle | Condition | Action |
|-------|-----------|--------|
| **auto_order / auto_transfer** | Rupture ≤ **2 jours** ET confiance ≥ **60 %** | Appelle SmartOrderService |
| **escalate_alert** | Alerte non résolue > 24 h | Nouvelle alerte « critique » |
| **notify_manager** | Remplissage entrepôt < **15 %** | Alerte + log |
| **rebalance_stock** | Un entrepôt > **90 %** et un autre < **30 %** (même produit) | **Suggestion** seulement (pas auto) |

Historique : table `agent_decisions` — page `/agent-log`.

---

### Type 4 — RAG (Retrieval Augmented Generation)

| Élément | Détail |
|---------|--------|
| **Quoi** | Chercher dans une **base de connaissances** puis enrichir le prompt Groq |
| **Où** | `lib/rag/knowledge-service.ts`, table `knowledge_base` |
| **Recherche** | **TF-IDF simplifié** (pas d’embeddings OpenAI) : score +3 titre, +2 mots-clés, +1 contenu |
| **UI** | Chatbot mode **Expertise** → `/api/rag-query` |

---

## 4. PredictService — le « moteur » hors IA cloud

**Fichier :** `lib/predict-service.ts`  
**Pas de réseau** : tout est calculé en JavaScript à partir des **mouvements de stock**.

| Fonction | Formule / logique | Exemple oral |
|----------|-------------------|--------------|
| `calculateDailyConsumption` | Σ sorties 30 j → ÷ jours actifs | 450 sorties / 15 j = **30/j** |
| `predictDaysUntilStockout` | `floor(stock / conso jour)` | 120 / 30 = **4 jours** |
| `calculateFillRate` | `(stock / capacité) × 100` | 620 / 3000 = **20,7 %** |
| `calculateConfidenceScore` | Selon nb de mouvements | 0 mvt = 10 %, 30+ = 95 % |
| `determineTrend` | Semaine 2 vs semaine 1 (14 j) | hausse si +15 % |
| `calculateReorderQuantity` | Conso × (lead + 14 j) + seuil − stock | Quantité à commander |
| `analyzeProduct` | Regroupe tout → urgence **critique / warning / normal** | Utilisé partout (dashboard, agent, smart order) |

**Critique v6 :** stock critique si `fillRate < 25 %` **OU** `daysUntilStockout ≤ 3`.

---

## 5. Commandes intelligentes (v6.0) — à bien maîtriser

**Fichier :** `lib/smart-order-service.ts`  
**Principe :** avant de commander chez un fournisseur, chercher un **transfert interne** moins cher.

```
Produit en alerte (entrepôt B)
        │
        ▼
PredictService → urgence + quantité à réapprovisionner
        │
        ▼
Autre entrepôt a le MÊME produit (même nom)
avec surplus > seuil × 2 ?
        │
   OUI ─┴─ NON
   │        │
   ▼        ▼
Transfert   Commande fournisseur
15 000 XAF  (DAPI × quantité, meilleur rating)
   │        │
   └────┬───┘
        ▼
Groq FAST valide le choix (phrase de raisonnement)
        ▼
SmartDecisionCard → utilisateur ou auto (30 s)
        ▼
stock_transfers OU purchase_orders + notification
```

| Priorité | Décision |
|----------|----------|
| **1** | Transfert si surplus disponible ailleurs |
| **2** | Sinon commande fournisseur (meilleur `rating`) |
| **Auto-exécution** | Si rupture ≤ **2 j** ET confiance ≥ **60 %** (countdown **30 s** annulable dans l’UI) |

**Tables :** `stock_transfers`, `notifications`, colonnes enrichies sur `agent_decisions`.

---

## 6. Radar 3D + carte — conception

### Données

**Fichier :** `lib/radar/warehouses-geo.ts` — 4 entrepôts avec `lat/lng`, couleur, statut, positions 3D fixes.

| ID | Entrepôt | Ville | Couleur typique |
|----|----------|-------|-----------------|
| 1 | Douala Port | Douala | Vert (nominal) |
| 2 | Yaoundé Central | Yaoundé | Rouge (critique) |
| 3 | Bafoussam Ouest | Bafoussam | Orange (warning) |
| 4 | Garoua Nord | Garoua | Vert (nominal) |

### Radar 3D (`/radar`)

| Brique | Techno | Rôle |
|--------|--------|------|
| Rendu 3D | **React Three Fiber** (wrapper React pour Three.js) | Canvas WebGL |
| Contrôles | `@react-three/drei` → `OrbitControls` | Rotation / zoom |
| Visuel | Anneaux, **secteur sweep animé**, points entrepôts | Effet « radar » |
| Sélection | `selectedId` partagé entre 3D et carte | Clic → sync |
| Chargement | `dynamic(..., { ssr: false })` | Three.js ne tourne pas côté serveur |

### Carte Leaflet

| Brique | Techno | Rôle |
|--------|--------|------|
| Carte | **Leaflet** + tuiles OpenStreetMap | Fond carte Cameroun |
| Marqueurs | DivIcon custom + animation pulse | Statut couleur |
| Sync | Même `selectedId` que le 3D | `radar-view.tsx` |

**Page orchestratrice :** `components/radar/radar-view.tsx` — état `selectedId`, carte info entrepôt.

---

## 7. Flux applicatif simplifié

```
Utilisateur (navigateur)
        │
        ▼
Next.js pages (React) ──► lib/queries.ts ──► Supabase PostgreSQL
        │
        ├──► predict-service (local, rapide)
        │
        ├──► fetch /api/... ──► Route Handler ──► groq.ts ──► Groq API
        │
        └──► Agent (client) ──► analyze() ──► smart-order API
                    │
                    ▼
              agent_decisions, stock_transfers, notifications
                    │
                    ▼
              Realtime Supabase → navbar / toasts
```

**Middleware :** protège les pages (sauf `/`, `/login`) — redirige vers login si non connecté.

**Rôles :** `admin` (tout), `manager` (gestion opérationnelle), `operator` (consultation limitée).

---

## 8. Pages à citer au jury

| Page | Message clé |
|------|-------------|
| `/dashboard` | KPIs, graphiques, agent, **alertes intelligentes** |
| `/radar` | Immersion 3D + carte temps réel |
| `/warehouses` | CRUD entrepôts, détail avec **Analyser & Commander** |
| `/orders` | Commandes fournisseurs + onglet **Transferts** |
| `/ai-showcase` | Démo des **4 types IA** |
| `/agent-log` | Traçabilité décisions IA + économies XAF |
| `/login` | Auth Supabase |

---

## 9. Fichiers « si on vous pose une question technique »

| Question probable | Où regarder / quoi répondre |
|-------------------|----------------------------|
| « Comment calculez-vous la rupture ? » | `predict-service.ts` → `predictDaysUntilStockout` |
| « Pourquoi Groq et pas OpenAI ? » | Gratuit/rapide, Llama 70B, clé serveur uniquement ; migration depuis Gemini en v5.2 |
| « Transfert vs commande ? » | `smart-order-service.ts` → `findBestTransferCandidate` puis Groq |
| « L’agent tourne comment ? » | `SupplyChainAgent.start(5)` → `setInterval` → `analyze()` |
| « Le chat connaît nos stocks ? » | `buildEnrichedChatContext()` injecte KPIs Supabase dans le prompt |
| « RAG sans vecteurs ? » | Score mots-clés maison sur `knowledge_base`, puis Groq |
| « Radar côté serveur ? » | Non — `ssr: false` car WebGL / `window` |
| « Données temps réel ? » | Supabase channel sur `notifications`, `stock_transfers` |
| « Sécurité clé API ? » | Uniquement `process.env.GROQ_API_KEY` dans `app/api` |

---

## 10. Réponses courtes type jury (à mémoriser)

**Q : Quelle est votre plus-value IA ?**  
R : Quatre briques complémentaires : algo offline fiable, LLM Groq pour le langage, agent qui agit seul sur les ruptures, et RAG pour l’expertise logistique camerounaise — plus les commandes intelligentes qui **préfèrent le transfert interne** pour économiser en XAF.

**Q : Pourquoi un radar 3D ?**  
R : Visualisation immersive du réseau : un coup d’œil sur l’état des 4 sites, synchronisé avec une carte réelle du Cameroun pour les décideurs terrain.

**Q : Comment évitez-vous les commandes inutiles ?**  
R : Vérification commande/transfert en attente, seuils de confiance, countdown 30 s avant auto-exécution, et priorité au transfert si un autre entrepôt a du surplus.

**Q : Ça marche sans Internet ?**  
R : Partiellement : PredictService et TensorFlow.js en local ; Groq et Supabase nécessitent le réseau (mode offline partiel via cache).

**Q : Stack en 10 secondes ?**  
R : Next.js + Supabase + Groq + Three.js/Leaflet + Recharts + TensorFlow.js.

---

## 11. Variables d’environnement (indispensables)

| Variable | Rôle |
|----------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL projet Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique client |
| `GROQ_API_KEY` | **Serveur uniquement** — IA |
| `NEXT_PUBLIC_OFFLINE_MODE` | Optionnel — bypass auth dev |
| `NEXT_PUBLIC_ENABLE_SIMULATOR` | Simulateur crise (admin) |

**SQL à avoir exécuté :** `supabase_setup.sql` → v4 → v5 → **`supabase_v6_setup.sql`**.

---

## 12. Checklist avant la soutenance

- [ ] Savoir expliquer les **4 types IA** avec un exemple chacun  
- [ ] Dessiner le flux **transfert avant fournisseur**  
- [ ] Citer **PredictService** sans dire « magie IA » pour les chiffres  
- [ ] Mentionner **Groq côté serveur** pour la sécurité  
- [ ] Nommer les **4 villes** et le rôle du radar  
- [ ] Montrer `/ai-showcase` et `/agent-log` si démo live  
- [ ] Avoir Supabase + `.env.local` fonctionnels  

---

*Dernière mise à jour : v6.0 — Supply Chain Radar*
