import type { TransferStatus } from "@/types"

/** Prochaine transition métier (pending → approved → in_transit → delivered). */
export function getNextTransferStatus(
  status: TransferStatus
): TransferStatus | null {
  switch (status) {
    case "pending":
      return "approved"
    case "approved":
      return "in_transit"
    case "in_transit":
      return "delivered"
    default:
      return null
  }
}

export function canApproveTransfer(status: TransferStatus): boolean {
  return status === "pending"
}

export function canStartTransit(status: TransferStatus): boolean {
  return status === "approved"
}

export function canDeliverTransfer(status: TransferStatus): boolean {
  return status === "in_transit"
}

export function canCancelTransfer(status: TransferStatus): boolean {
  return status === "pending" || status === "approved"
}

export function transferActionLabel(next: TransferStatus): string {
  switch (next) {
    case "approved":
      return "Approuver"
    case "in_transit":
      return "Départ"
    case "delivered":
      return "Marquer livré"
    case "cancelled":
      return "Annuler"
    default:
      return "Mettre à jour"
  }
}

export interface TransferTransitionFlags {
  canApprove: boolean
  canStartTransit: boolean
  canDeliver: boolean
  canCancel: boolean
  next: TransferStatus | null
}

/** Boutons conditionnels selon le statut courant (pattern FretCorridor). */
export function getTransferTransitions(
  status: TransferStatus
): TransferTransitionFlags {
  return {
    canApprove: canApproveTransfer(status),
    canStartTransit: canStartTransit(status),
    canDeliver: canDeliverTransfer(status),
    canCancel: canCancelTransfer(status),
    next: getNextTransferStatus(status),
  }
}
