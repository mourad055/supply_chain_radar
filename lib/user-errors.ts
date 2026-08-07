/**
 * Messages affichés à l'utilisateur final.
 * Ne jamais y mettre de détails techniques (Supabase, Groq, stack, SQL…).
 */

export const USER_MSG = {
  generic: "Une erreur est survenue. Réessayez dans un instant.",
  load: "Impossible de charger les données.",
  loadOrders: "Impossible de charger les commandes.",
  loadSuppliers: "Impossible de charger les fournisseurs.",
  loadUsers: "Impossible de charger les utilisateurs.",
  loadWarehouses: "Impossible de charger les entrepôts.",
  save: "Impossible d'enregistrer. Réessayez.",
  delete: "Impossible de supprimer. Réessayez.",
  update: "Impossible de mettre à jour. Réessayez.",
  create: "Impossible de créer. Réessayez.",
  network: "Connexion indisponible. Vérifiez votre réseau.",
  ai: "Service d'analyse indisponible pour le moment.",
  chat: "Impossible d'obtenir une réponse. Réessayez.",
  expertise: "Expertise indisponible pour le moment.",
  predict: "Analyse indisponible pour le moment.",
  report: "Impossible de générer le rapport.",
  compare: "Analyse comparative indisponible.",
  auth: "Identifiants invalides. Vérifiez votre email et mot de passe.",
  signup: "Impossible de créer le compte. Vérifiez les informations saisies.",
  signupExists: "Un compte existe déjà avec cet email. Connectez-vous.",
  signupConfirm:
    "Compte créé. Vérifiez votre email pour confirmer l'inscription, puis connectez-vous.",
  offlinePredict: "Mode hors-ligne — prédictions depuis le cache.",
} as const

export type UserMessageKey = keyof typeof USER_MSG

/** Journalise l'erreur réelle (console serveur / devtools), retourne un message safe. */
export function logError(context: string, error: unknown): void {
  console.error(`[${context}]`, error)
}

/** Côté client ou serveur : log + message utilisateur générique. */
export function toUserError(
  context: string,
  error: unknown,
  fallback: string = USER_MSG.generic
): string {
  logError(context, error)
  return fallback
}

/** Réponse API en échec : ignore le message backend. */
export function apiFailMessage(fallback: string = USER_MSG.generic): string {
  return fallback
}
