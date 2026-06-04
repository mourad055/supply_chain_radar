# Supply Chain Radar — Documentation

**Version 6.0** · Hackathon J.U.I.N 2026 — ESTLC Ébolowa  
Supervision logistique multi-entrepôts au Cameroun.

---

## Présentation

Supply Chain Radar centralise la gestion de **4 entrepôts** (Douala, Yaoundé, Bafoussam, Garoua) : stocks, alertes, commandes fournisseurs, transferts internes et aide à la décision par IA. L’interface inclut un dashboard temps réel, un radar 3D synchronisé avec une carte, et un assistant conversationnel RADAR.

---

## Stack

| Couche | Technologies |
|--------|----------------|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind v4, Framer Motion |
| Données | Supabase (PostgreSQL, Auth, Realtime) |
| IA cloud | Groq (Llama 3.3 70B, Llama 3.1 8B) |
| IA locale | TensorFlow.js (navigateur) |
| Visualisation | Recharts, Three.js / R3F, Leaflet |
| Déploiement | Vercel (recommandé) |

---

## Entrepôts supervisés

| Entrepôt | Ville | Rôle |
|----------|-------|------|
| Douala Port | Douala | Hub portuaire |
| Yaoundé Central | Yaoundé | Capitale |
| Bafoussam Ouest | Bafoussam | Zone ouest |
| Garoua Nord | Garoua | Zone nord |

---

## Fonctionnalités

### Dashboard
- KPIs (entrepôts, alertes, produits, taux de remplissage)
- Graphiques d’évolution des stocks et statut des entrepôts
- Alertes récentes avec analyse IA par produit
- Panneau agent IA et alertes intelligentes
- Export CSV, rapport exécutif global

### Entrepôts & produits
- Liste et fiche détail par entrepôt (capacité, jauge, mouvements)
- Inventaire produits multi-sites (seuils, statuts critique / warning / OK)
- Mouvements de stock (entrée / sortie)
- Analyse IA d’entrepôt (Groq)
- Actions intelligentes : analyser et commander (transfert ou fournisseur)

### Alertes
- 3 niveaux : critique, moyenne, faible
- Filtrage, résolution, lien vers prédictions

### Commandes & fournisseurs
- Commandes fournisseurs (statuts : en attente → confirmée → expédiée → livrée)
- Création manuelle et commande rapide depuis les prédictions
- Prix en **XAF** (DAPI / `commodity_prices`)
- **Transferts inter-entrepôts** (onglet dédié, approbation, livraison)
- Historique des décisions IA sur les commandes

### Commandes intelligentes (v6)
- Priorité **transfert interne** si un autre entrepôt a du surplus
- Sinon commande chez le **meilleur fournisseur** (rating)
- Carte de décision IA avec comparaison des coûts et économies en XAF
- Exécution automatique possible (countdown 30 s annulable) si rupture imminente

### Radar 3D (`/radar`)
- Globe radar interactif (Three.js) : anneaux, sweep, points colorés par statut
- Carte Leaflet du Cameroun synchronisée au clic
- Fiche entrepôt (remplissage, stock, alertes)

### Intelligence artificielle
| Type | Description |
|------|-------------|
| **API Groq** | Prédictions, chat, analyse entrepôt, rapport global, smart-analyze |
| **PredictService** | Algorithmes offline (rupture, tendance, quantité à commander) |
| **Agent autonome** | Analyse périodique, auto-commande / auto-transfert, escalade alertes |
| **RAG** | Base de connaissances logistique (mode Expertise du chat) |
| **TensorFlow.js** | Modèle local dans le navigateur (comparaison avec l’algo) |

### Chatbot RADAR
- Mode **Assistant** : contexte live Supabase (stocks, alertes)
- Mode **Expertise** : RAG procédures logistiques
- Suggestions rapides, actions (commander, voir rapport)

### Autres
- Gestion utilisateurs et rôles (admin, manager, opérateur)
- Notifications temps réel (navbar)
- Journal agent IA (`/agent-log`)
- Page démo des 4 types IA (`/ai-showcase`)
- Simulateur de crise (admin, développement)
- Thème clair / sombre, mode hors-ligne partiel (cache)

---

## Pages principales

| Route | Contenu |
|-------|---------|
| `/` | Landing |
| `/login` | Connexion |
| `/dashboard` | Tableau de bord |
| `/radar` | Radar 3D + carte |
| `/warehouses` | Entrepôts |
| `/products` | Produits |
| `/orders` | Commandes + transferts |
| `/suppliers` | Fournisseurs |
| `/alerts` | Alertes |
| `/users` | Utilisateurs (admin) |
| `/agent-log` | Journal IA |
| `/notifications` | Notifications |
| `/ai-showcase` | Démo IA |

---

## Rôles

| Rôle | Accès |
|------|--------|
| **admin** | Complet (utilisateurs, suppression, simulateur) |
| **manager** | Gestion opérationnelle (commandes, transferts, entrepôts) |
| **operator** | Consultation et actions limitées |

---

## API (serveur)

`POST /api/predict` · `/api/chat` · `/api/rag-query` · `/api/analyze-warehouse` · `/api/global-report` · `/api/smart-analyze` · `/api/smart-order/analyze` · `/api/smart-order/execute` · `/api/admin/users`

Réponse standard : `{ success, data, message }`.

---

## Base de données (tables clés)

`warehouses` · `products` · `stock_movements` · `alerts` · `suppliers` · `purchase_orders` · `stock_transfers` · `commodity_prices` · `agent_decisions` · `knowledge_base` · `notifications` · `user_profiles` · `predictive_alerts`

Scripts SQL : `supabase_setup.sql` → v4 → v5 → **`supabase_v6_setup.sql`**.

---

## Installation rapide

```bash
cd supply-chain-radar
npm install
cp .env.example .env.local   # si présent
# Renseigner SUPABASE_URL, SUPABASE_ANON_KEY, GROQ_API_KEY
npm run dev
```

→ http://localhost:3000

```bash
npm run build && npm run start   # production
```

---

## Variables d’environnement

| Variable | Obligatoire | Usage |
|----------|-------------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Oui | Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Oui | Supabase client |
| `GROQ_API_KEY` | Oui | IA (serveur uniquement) |
| `NEXT_PUBLIC_OFFLINE_MODE` | Non | Dev sans auth |
| `NEXT_PUBLIC_ENABLE_SIMULATOR` | Non | Simulateur crise |

---

## Structure projet (résumé)

```
app/           → pages et routes API
components/    → UI (dashboard, radar, chat, orders…)
lib/           → logique métier (queries, predict, groq, agent, smart-order)
types/         → interfaces TypeScript
docs/          → documentation
```

---

## Liens utiles

- Guide oral détaillé : `docs/GUIDE-PREPARATION-ORAL.md`
- Contexte projet : `CONTEXT.md`

---

*Supply Chain Radar v6.0 — Documentation synthétique*
