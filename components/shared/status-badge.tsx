import { cn } from "@/lib/utils"
import type { OrderStatus, TransferStatus } from "@/types"

export type StatusVariant =
  | "nominal"
  | "warning"
  | "critical"
  | "transit"
  | "resolved"
  | "primary"

const VARIANT_STYLES: Record<StatusVariant, string> = {
  nominal: "bg-success/15 text-success ring-1 ring-success/25",
  warning: "bg-warning/15 text-warning ring-1 ring-warning/25",
  critical: "bg-danger/15 text-danger ring-1 ring-danger/25",
  transit: "bg-accent/15 text-accent ring-1 ring-accent/25",
  resolved: "bg-muted text-muted-foreground ring-1 ring-border",
  primary: "bg-primary/15 text-primary ring-1 ring-primary/25",
}

const LABELS: Record<StatusVariant, string> = {
  nominal: "Nominal",
  warning: "Attention",
  critical: "Critique",
  transit: "En transit",
  resolved: "Résolu",
  primary: "Actif",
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
          "inline-flex items-center gap-1 rounded-full bg-background/20 px-2 py-0.5 text-[10px] font-medium text-background ring-1 ring-background/30 backdrop-blur-sm",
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

/** Mappe le statut transfert vers StatusBadge */
export function transferStatusVariant(status: TransferStatus): StatusVariant {
  switch (status) {
    case "delivered":
      return "nominal"
    case "in_transit":
      return "transit"
    case "approved":
      return "primary"
    case "cancelled":
      return "resolved"
    case "pending":
    default:
      return "warning"
  }
}

/** Mappe le statut commande fournisseur vers StatusBadge */
export function orderStatusVariant(status: OrderStatus): StatusVariant {
  switch (status) {
    case "delivered":
      return "nominal"
    case "shipped":
      return "transit"
    case "confirmed":
      return "primary"
    case "cancelled":
      return "critical"
    case "pending":
    default:
      return "warning"
  }
}
