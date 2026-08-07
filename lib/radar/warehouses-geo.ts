export type WarehouseGeoStatus = "nominal" | "warning" | "critical"

export interface WarehouseGeo {
  id: number
  name: string
  city: string
  lat: number
  lng: number
  status: WarehouseGeoStatus
  fillRate: number
  criticalAlerts: number
  currentStock: number
  capacity: number
  color: string
}

/** Position 3D sur le plan radar (même repère que la spec visuelle). */
export interface WarehouseRadarPosition {
  x: number
  y: number
  z: number
}

export const WAREHOUSE_RADAR_POSITIONS: Record<number, WarehouseRadarPosition> = {
  1: { x: 3.2, y: 0.1, z: 0.8 },
  2: { x: 0.8, y: 0.1, z: -0.5 },
  3: { x: 1.5, y: 0.1, z: -2.0 },
  4: { x: -2.5, y: 0.1, z: -1.5 },
}

export const WAREHOUSES_GEO: WarehouseGeo[] = [
  {
    id: 1,
    name: "Entrepôt Douala Port",
    city: "Douala",
    lat: 4.0511,
    lng: 9.7679,
    status: "nominal",
    fillRate: 84,
    criticalAlerts: 0,
    currentStock: 4200,
    capacity: 5000,
    color: "#067647",
  },
  {
    id: 2,
    name: "Entrepôt Yaoundé Central",
    city: "Yaoundé",
    lat: 3.848,
    lng: 11.5021,
    status: "critical",
    fillRate: 21,
    criticalAlerts: 3,
    currentStock: 620,
    capacity: 3000,
    color: "#B42318",
  },
  {
    id: 3,
    name: "Entrepôt Bafoussam Ouest",
    city: "Bafoussam",
    lat: 5.4737,
    lng: 10.4162,
    status: "warning",
    fillRate: 55,
    criticalAlerts: 1,
    currentStock: 1100,
    capacity: 2000,
    color: "#B54708",
  },
  {
    id: 4,
    name: "Entrepôt Garoua Nord",
    city: "Garoua",
    lat: 9.3017,
    lng: 13.3921,
    status: "nominal",
    fillRate: 95,
    criticalAlerts: 0,
    currentStock: 3800,
    capacity: 4000,
    color: "#067647",
  },
]

/** Connexions logistiques (Garoua hub → réseau). */
export const LOGISTICS_ROUTES: [number, number][] = [
  [4, 2],
  [2, 1],
  [4, 3],
  [3, 1],
]
