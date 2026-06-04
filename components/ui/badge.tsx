import * as React from "react"
import { cn } from "@/lib/utils"

type BadgeVariant =
  | "default"
  | "critique"
  | "moyenne"
  | "faible"
  | "nominal"
  | "warning"
  | "critical"

const VARIANT_STYLES: Record<BadgeVariant, string> = {
  default: "border-transparent bg-muted text-foreground",
  critique: "border-danger/30 bg-danger/15 text-danger",
  moyenne: "border-warning/30 bg-warning/15 text-warning",
  faible: "border-success/30 bg-success/15 text-success",
  nominal: "border-success/30 bg-success/15 text-success",
  warning: "border-warning/30 bg-warning/15 text-warning",
  critical: "border-danger/30 bg-danger/15 text-danger",
}

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
        VARIANT_STYLES[variant],
        className
      )}
      {...props}
    />
  )
}

export { Badge }
