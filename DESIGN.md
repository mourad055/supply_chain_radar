# Design — Supply Chain Radar v8

## Visual Theme

Product UI logistique — **clair**, dense utile. Identité **blanc / noir** avec **touches de violet** (`#6d28d9`) pour CTA, sélection et accent IA. Inspiré du squelette FretCorridor.

## Color Palette

| Token | Valeur (clair) | Usage |
|-------|----------------|--------|
| `--background` | `#f5f5f6` | Fond page |
| `--card` | `#ffffff` | Panneaux, header |
| `--foreground` | `#0a0a0a` | Texte |
| `--muted-foreground` | `#52525b` | Secondaire |
| `--border` | `#e4e4e7` | Séparateurs |
| `--primary` | `#6d28d9` | CTA, sélection, focus |
| `--success` | `#067647` | Stock OK / livré |
| `--warning` | `#b54708` | Attention |
| `--danger` | `#b42318` | Critique |

Violet = **touches** uniquement (pas de thème violet dominant).

## Principles

1. La tâche d’abord — lister → sélectionner → agir  
2. Marque discrète, actions visibles  
3. Densité utile — master-detail, labels nets  
4. Confiance opérationnelle — loading / erreur / vide  
5. Cohérence multi-rôles (`/ops`, `/manage`, `/admin`)

## Layout

- Shell sticky (logo + badge rôle + nav + actions)
- Contenu max `--scr-content-width: 72rem`
- `.scr-page` / `.scr-split` / `.scr-panel`
- Breakpoints : 860 / 720 / 480 (comme FC)

## Anti-références

- Dégradés émeraude comme identité
- Violet SaaS partout (fonds, glow, pills)
- Cards décoratives sans interaction

## Roadmap

Voir `docs/ROADMAP-UI-V8.md` — **U1→U5 livrées** (v8.0).

Radar 3D : fond nuit violet (`#0c0a12`), balayage / anneaux / routes en primary ;
marqueurs statut = success / warning / danger.
