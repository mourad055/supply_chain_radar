"use client"

import Image from "next/image"
import { motion } from "framer-motion"

interface EmptyStateProps {
  image: string
  alt: string
  title: string
  description?: string
  action?: React.ReactNode
}

// État vide premium : illustration + message d'aide + action optionnelle.
export function EmptyState({
  image,
  alt,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center"
    >
      <Image src={image} alt={alt} width={180} height={140} priority={false} />
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        {description ? (
          <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </motion.div>
  )
}
