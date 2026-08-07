# Roadmap UI/UX v8 — Blanc / Noir + touches violet (inspiré FretCorridor)

> Refonte visuelle de Supply Chain Radar.  
> **Squelette** : FretCorridor (densité utile, shell sticky, master-detail, login split).  
> **Couleur** : blanc dominant + noir texte ; **violet** uniquement pour CTA / sélection / accent IA.  
> Statut : **v8.0 — Phases U1–U5 terminées** · Date : 2026-07-30

---

## 1. Direction produit

| Principe (FC) | Application SCR |
|---------------|-----------------|
| La tâche d’abord | Lister → sélectionner → agir (déjà en place, à reforcer visuellement) |
| Marque discrète, actions visibles | Blanc / noir ; violet = boutons & états actifs seulement |
| Densité utile | Moins de dégradés émeraude, moins de cards décoratives |
| Confiance ops | Contrastes AA, skeleton / empty / erreur explicites |
| Cohérence multi-rôles | Même vocabulaire UI pour `/ops`, `/manage`, `/admin` |

### Palette cible

| Token | Clair | Usage |
|-------|-------|--------|
| `--background` | `#f5f5f6` | Fond page (comme `--fc-bg`) |
| `--card` / surface | `#ffffff` | Panneaux, header |
| `--foreground` | `#0a0a0a` | Texte |
| `--muted-foreground` | `#52525b` | Secondaire |
| `--border` | `#e4e4e7` | Séparateurs |
| `--primary` | **violet** `#6d28d9` | CTA, sélection, focus ring |
| `--primary-foreground` | `#ffffff` | Texte sur CTA |
| `--accent` | violet soft / indigo léger | IA, badges info |
| `--success` | `#067647` | Stock OK |
| `--warning` | `#b54708` | Attention |
| `--danger` | `#b42318` | Critique |

Thème sombre : surfaces noires / zinc, violet un peu plus clair pour le contraste AA.

### Anti-références

- Dégradés émeraude « supply-chain » comme identité dominante
- Violet SaaS partout (fond violet, glow, pills) — **seulement des touches**
- Cards empilées sans job, ombres multi-couches, typo Inter par défaut sans intention

### Typo

Garder Geist (déjà en place) ou passer sur une seule famille produit type Montserrat si dispo — **décision U1** : conserver Geist pour MVP, échelle fixe type FC (titres ~1.375rem, labels ~0.8125rem).

---

## 2. Squelette à reprendre de FretCorridor

1. **Login / Register** — split brand (noir ou surface) + formulaire blanc ; boutons démo en bas ; pas de hero émeraude.
2. **Shell** — header sticky blanc, blur léger, logo + badge rôle + nav horizontale scrollable + actions (notifs, thème, profil).
3. **Page** — `.scr-page`, contenu max ~72rem, paddings tokens.
4. **Master-detail** — `.scr-split` 20rem / 1fr, empilé &lt; 860px.
5. **Composants** — `.scr-panel`, `.scr-btn`, `.scr-empty`, `.scr-skeleton`, badges sémantiques.
6. **États** — skeleton → erreur → vide → liste → détail (systématique).

---

## 3. Phases de livraison

### Phase U1 — Fondation visuelle + Auth
- [x] Réécrire tokens dans `globals.css` (blanc/noir + violet)
- [x] Mettre à jour `DESIGN.md`
- [x] Restyler **login** + **register** (squelette FC : split, CTA violet, quick-login)
- [x] Layout auth (fond page neutre)

**Done :** login/register lisibles en blanc/noir/violet, boutons démo OK.

### Phase U2 — Shells rôles
- [x] Restyler `RoleShell` (header blanc, nav, badge, pas d’émeraude dominant)
- [x] Homes `/ops`, `/manage`, `/admin` (KPI tiles `.scr-kpi`, panels)
- [x] ThemeToggle compatible nouvelle palette
- [x] Utilitaires `.scr-btn` / `.scr-kpi` / `.scr-empty`

**Done :** les 3 espaces ont le même chrome FC-like (blanc / noir + violet).

### Phase U3 — Écrans ops (listes & détail)
- [x] Alertes déjà sur tokens + master-detail
- [x] `CreateOrderModal` + `SmartDecisionCard` sur tokens
- [x] Landing + logo violet
- [x] Entrepôts / produits / commandes (chasse couleurs dures)
- [x] Notifications + composants partagés (data-table, side-panel, skeletons)

### Phase U4 — Écrans manage
- [x] Dashboard (`scr-page`, KPI, hero noir/violet)
- [x] Charts Recharts via `useThemeColors` (stock + pie statut)
- [x] Agent panel, smart alerts, network overview, rapport IA
- [x] Fournisseurs + agent-log + quick-order modal

### Phase U5 — Admin + polish
- [x] Users, settings, ai-showcase
- [x] Simulateur FAB (warning + tokens)
- [x] Navbar legacy + chatbot + chasse couleurs app (hors radar 3D)
- [x] Doc roadmap + DESIGN.md

**Restant optionnel :** captures démo / playbook oral.

**Polish radar (post-U5) :** chrome + globe alignés violet (`#0c0a12`, sweep `#8B5CF6`).
---

## 4. Ordre d’exécution

```mermaid
flowchart LR
  U1[U1 Tokens + Auth] --> U2[U2 Shells + homes]
  U2 --> U3[U3 Ops screens]
  U2 --> U4[U4 Manage screens]
  U3 --> U5[U5 Admin + polish]
  U4 --> U5
```

**Effort :** U1–U5 livrés pour le MVP UI v8.

---

## 5. Hors scope

- Changer la logique métier / RBAC / routes
- Nouvelle police custom lourde (sauf si déjà dispo)
- Refonte radar 3D (couleurs markers seulement)
- Mobile app native

---

## 6. Critères de succès

1. En 5 s : on reconnaît « blanc / noir + violet » (pas émeraude).
2. Login = structure FC (split + démo).
3. Shell identique sur les 3 rôles, badge rôle clair.
4. CTA violet, états success/warning/danger inchangés sémantiquement.
5. Zéro régression fonctionnelle (quick-login, redirects, RBAC).

---

**Statut :** ✅ Roadmap UI v8 complétée. Valider en démo : login → `/ops` → `/manage` → `/admin`.