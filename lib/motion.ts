import type { Variants } from "framer-motion"

// Variants réutilisables pour les entrées en cascade (stagger).
// Combinés à <MotionConfig reducedMotion="user">, ils sont automatiquement
// neutralisés si l'utilisateur préfère réduire les animations.

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
}

export const fadeUpItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
}

export const fadeInItem: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3 } },
}

// Élévation au survol pour les cartes premium.
export const cardHover = {
  rest: { y: 0 },
  hover: { y: -4, transition: { duration: 0.2, ease: "easeOut" } },
} as const
