import { cn } from "@/lib/utils"

export type StatusVariant =
  | "nominal"
  | "warning"
  | "critical"
  | "transit"
  | "resolved"

const VARIANT_STYLES: Record<StatusVariant, string> = {
  nominal:
    "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-400 dark:ring-emerald-500/30",
  warning:
    "bg-amber-50 text-amber-700 ring-1 ring-amber-600/20 dark:bg-amber-950/50 dark:text-amber-400 dark:ring-amber-500/30",
  critical:
    "bg-red-50 text-red-700 ring-1 ring-red-600/20 dark:bg-red-950/50 dark:text-red-400 dark:ring-red-500/30",
  transit:
    "bg-blue-50 text-blue-700 ring-1 ring-blue-600/20 dark:bg-blue-950/50 dark:text-blue-400 dark:ring-blue-500/30",
  resolved:
    "bg-gray-50 text-gray-600 ring-1 ring-gray-400/20 dark:bg-gray-800 dark:text-gray-400 dark:ring-gray-600/30",
}

const LABELS: Record<StatusVariant, string> = {
  nominal: "Nominal",
  warning: "Attention",
  critical: "Critique",
  transit: "En transit",
  resolved: "Résolu",
}

interface StatusBadgeProps {
  variant: StatusVariant
  label?: string
  className?: string
  /** Version compacte (grille aperçu réseau) */
  compact?: boolean
  /** Sur photo : fond semi-transparent */
  onImage?: boolean
}

export function StatusBadge({
  variant,
  label,
  className,
  compact = false,
  onImage = false,
}: StatusBadgeProps) {
  if (onImage) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-medium text-white ring-1 ring-white/30 backdrop-blur-sm",
          className
        )}
      >
        <span className="size-1.5 shrink-0 rounded-full bg-current" />
        {label ?? LABELS[variant]}
      </span>
    )
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full text-xs font-medium",
        compact ? "px-2 py-0.5" : "px-2.5 py-1",
        VARIANT_STYLES[variant],
        className
      )}
    >
      <span className="size-1.5 shrink-0 rounded-full bg-current" />
      {label ?? LABELS[variant]}
    </span>
  )
}

/** Mappe le statut entrepôt Supabase vers StatusBadge */
export function warehouseStatusVariant(
  status: "nominal" | "warning" | "critical"
): StatusVariant {
  return status
}

/** Mappe l'urgence alerte vers StatusBadge */
export function alertUrgencyVariant(
  urgency: "faible" | "moyenne" | "critique"
): StatusVariant {
  if (urgency === "critique") return "critical"
  if (urgency === "moyenne") return "warning"
  return "nominal"
}
