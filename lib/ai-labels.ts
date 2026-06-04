/** Libellés métier affichés dans l’UI (pas de noms de modèles / frameworks). */

export const AI_MODULES = {
  cloud: {
    short: "Analyse cloud",
    title: "RADAR Prévision",
    description:
      "Analyses prédictives via Groq (Llama 3.3 70B) — gratuit et ultra-rapide (~300 ms). Chat, rapports et prévisions sur la chaîne.",
    badge: "Groq · Llama 3.3",
    techNote: "Groq — Llama 3.3 70B",
  },
  local: {
    short: "Calcul embarqué",
    title: "RADAR Calculateur",
    description:
      "Estimation de rupture dans le navigateur, sans envoi de données sensibles.",
    badge: "Hors ligne",
  },
  agent: {
    short: "Pilote auto",
    title: "RADAR Pilote",
    description:
      "Surveillance continue, commandes automatiques et escalade des alertes critiques.",
    badge: "Autonome",
  },
  expertise: {
    short: "Base expertise",
    title: "RADAR Expert",
    description:
      "Réponses sourcées à partir de la base de connaissances logistique (Cameroun).",
    badge: "Expertise",
  },
} as const

export const CHAT_MODES = {
  assistant: {
    label: "Assistant",
    subtitle: "État temps réel du réseau",
  },
  expertise: {
    label: "Expertise",
    subtitle: "Procédures & bonnes pratiques",
  },
} as const
