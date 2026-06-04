import { clsx, type ClassValue } from "clsx"

// Fusionne les classes conditionnelles (convention shadcn/ui).
// tailwind-merge n'est pas disponible hors-ligne : clsx suffit pour ce MVP.
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}
