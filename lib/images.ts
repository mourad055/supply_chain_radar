/** Chemins des visuels logistiques dans /public/images */

export const WAREHOUSE_CARD_IMAGES = [
  "/images/warehouse-1.jpg",
  "/images/inventory shelves.jpg",
  "/images/container-port.jpg",
] as const

export const NETWORK_PREVIEW_IMAGES = [
  "/images/warehouse-1.jpg",
  "/images/inventory shelves.jpg",
  "/images/container-port.jpg",
  "/images/cargo-truck.jpg",
] as const

export function warehouseCardImage(index: number): string {
  return WAREHOUSE_CARD_IMAGES[index % WAREHOUSE_CARD_IMAGES.length]
}

export function networkPreviewImage(index: number): string {
  return NETWORK_PREVIEW_IMAGES[index % NETWORK_PREVIEW_IMAGES.length]
}
