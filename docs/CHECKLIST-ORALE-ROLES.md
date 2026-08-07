# Checklist orale — 3 personas × 3 interfaces

> À lire avant le passage jury. Objectif : en **60 secondes**, faire comprendre qui fait quoi.

---

## Phrase d’accroche

« Supply Chain Radar, ce n’est plus une seule app pour tout le monde :  
**trois rôles, trois espaces** — l’opérateur exécute, le manager pilote, l’admin gouverne. »

---

## Tableau à retenir

| Persona | Compte démo | Home | Job |
|---------|-------------|------|-----|
| **Opérateur** | `ops@scr.cm` | `/ops` | Traiter alertes, suivre stocks & commandes |
| **Manager** | `manager@scr.cm` | `/manage` | Décisions IA, transferts, fournisseurs |
| **Admin** | `admin@scr.cm` | `/admin` | Users, settings, showcase IA, simulateur |

Mot de passe : `DemoScr2026!`

---

## Preuves à montrer (1 écran chacun)

### 1. Ops — « Qu’est-ce que je fais maintenant ? »
- Badge **Opérations**
- File d’alertes sur `/ops`
- Commandes : pas d’action de transition sur les transferts

### 2. Manage — « Où sont les risques ? »
- Badge **Pilotage** + agent
- `/manage/orders` : boutons Approuver / Départ / Livré
- Fournisseurs + journal agent

### 3. Admin — « Qui a accès à quoi ? »
- Badge **Admin**
- `/admin/users`
- Simulateur de crise (FAB)
- Accès `/manage` en super-set

---

## Questions fréquentes (réponses courtes)

| Question | Réponse |
|----------|---------|
| Pourquoi 3 interfaces ? | Densité utile : chaque persona a une tâche claire (inspiré FretCorridor). |
| L’admin peut-il piloter ? | Oui — lien Pilotage vers `/manage`. |
| Et les anciennes URLs ? | Middleware RBAC : redirect vers l’espace du rôle. |
| Où est l’IA ? | Smart order + agent (manage), showcase + simulateur (admin), analyse alertes (ops). |

---

## Ce qu’il ne faut PAS dire / montrer

- Ne pas rester sur la navbar legacy (elle n’est qu’un fallback)
- Ne pas démontrer le simulateur en tant que manager/opérateur
- Ne pas ouvrir `/users` avec un ops (ça redirige — expliquer le RBAC)

---

## Ordre de démo recommandé (4 min)

1. Login **ops** → 45 s  
2. Logout → login **manager** → 90 s (transferts + agent)  
3. Logout → login **admin** → 90 s (users + simulateur)  
4. Closing : « 3 personas, 3 interfaces, une seule base Supabase »
