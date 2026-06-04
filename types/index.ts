// Interfaces TypeScript mappant les tables Supabase (snake_case -> camelCase)

import type { Trend as PredictTrend } from "@/lib/predict-service"

export interface Warehouse {
  id: number
  name: string
  location: string
  capacity: number
  currentStock: number
  status: "nominal" | "warning" | "critical"
  createdAt: string
}

export interface Product {
  id: number
  name: string
  warehouseId: number
  warehouseName?: string
  quantity: number
  threshold: number
  unit: string
  createdAt: string
}

export interface StockMovement {
  id: number
  productId: number
  productName?: string
  type: "in" | "out"
  quantity: number
  note?: string
  createdAt: string
}

export interface Alert {
  id: number
  productId: number
  warehouseId: number
  message: string
  urgency: "faible" | "moyenne" | "critique"
  resolved: boolean
  createdAt: string
}

export interface KPI {
  totalWarehouses: number
  criticalAlerts: number
  totalProducts: number
  fillRate: number
}

// Un point de l'historique des stocks agrégé par jour (legacy dashboard)
export interface StockHistoryPoint {
  date: string
  quantity: number
}

/** Évolution des stocks (v4 — données réelles) */
export interface StockEvolutionPoint {
  date: string
  totalIn: number
  totalOut: number
  netBalance: number
  stockLevel: number
}

export type PriceSource = "manual" | "api" | "market"

export interface CommodityPrice {
  id: number
  productId: number
  pricePerUnit: number
  currency: string
  source: PriceSource
  recordedAt: string
}

export interface Supplier {
  id: number
  name: string
  location: string | null
  rating: number
  active: boolean
  contactEmail?: string | null
  contactPhone?: string | null
  deliveryDays?: number
  createdAt: string
}

export interface CreateSupplierInput {
  name: string
  location?: string
  rating?: number
  contactEmail?: string
  contactPhone?: string
  deliveryDays?: number
  active?: boolean
}

export interface UpdateSupplierInput {
  name?: string
  location?: string | null
  rating?: number
  contactEmail?: string | null
  contactPhone?: string | null
  deliveryDays?: number
  active?: boolean
}

export interface SupplierStats {
  supplierId: number
  orderCount: number
  totalSpent: number
  pendingOrders: number
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"

export interface PurchaseOrder {
  id: number
  orderNumber: string
  productId: number
  productName?: string
  warehouseId: number
  warehouseName?: string
  supplierId: number
  supplierName?: string
  quantity: number
  unitCost: number
  totalCost: number
  currency: string
  status: OrderStatus
  predicted: boolean
  expectedDelivery: string | null
  notes: string | null
  createdAt: string
}

export interface CreateOrderInput {
  productId: number
  warehouseId: number
  supplierId: number
  quantity: number
  expectedDelivery?: string
  notes?: string
  predicted?: boolean
}

export interface PriceTrendResult {
  trend: PredictTrend
  percentageChange: number
  recommendation: string
}

export interface OrderCostResult {
  unitCost: number
  totalCost: number
  currency: string
}

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
  timestamp: string
}

export interface ChatContext {
  warehousesCount: number
  criticalAlerts: number
  topCriticalProducts: string[]
  kpis: KPI
}

export interface ChatResponse {
  response: string
  timestamp: string
}

export interface RagQueryResult {
  answer: string
  sources: {
    content: string
    title: string
    category: string
    relevanceScore: number
  }[]
  confidence: number
}

export interface SmartAnalyzeResult {
  meilleurEntrepot: string
  entrepotARisque: string
  raisonRisque: string
  opportunites: string[]
  scoreComparatif: Record<string, number>
}

export type {
  PredictResult,
  ProductData,
  Movement,
  UrgencyLevel,
  Trend,
} from "@/lib/predict-service"

export interface PredictRequest {
  productName: string
  currentStock: number
  threshold: number
  warehouseName: string
  unit?: string
}

export interface PredictResponse {
  analyse: string
  recommandation: string
  urgence: "faible" | "moyenne" | "critique"
  quantiteRecommandee: number
  delaiEstime: string
}

// ----- Analyse complète d'un entrepôt (/api/analyze-warehouse) -----

export interface AnalyzeWarehouseProduct {
  name: string
  quantity: number
  threshold: number
  unit: string
}

export interface AnalyzeWarehouseRequest {
  warehouseName: string
  location: string
  fillRate: number
  products: AnalyzeWarehouseProduct[]
}

export interface WarehouseAnalysisResponse {
  etatGeneral: "bon" | "moyen" | "critique"
  resume: string
  pointsCritiques: string[]
  recommandations: string[]
}

// ----- Rapport exécutif global (/api/global-report) -----

export interface GlobalReportRequest {
  warehouses: Warehouse[]
  alerts: Alert[]
  kpis: KPI
}

export interface GlobalReportResponse {
  scoreGlobal: number
  statut: "optimal" | "satisfaisant" | "préoccupant" | "critique"
  resume: string
  priorites: string[]
  tendance: "hausse" | "stable" | "baisse"
}

// ----- Authentification & utilisateurs (v2.0) -----

export type Role = "admin" | "manager" | "operator"

export interface UserProfile {
  id: string
  email: string
  fullName: string
  role: Role
  warehouseId: number | null
  warehouseName?: string
  createdAt: string
}

// ----- Statistiques d'un entrepôt (page détail) -----

export interface WarehouseStats {
  capacity: number
  currentStock: number
  fillRate: number
  productsCount: number
  activeAlerts: number
}

// Données de création d'un entrepôt
export interface CreateWarehouseInput {
  name: string
  location: string
  capacity: number
}

// Enveloppe standard renvoyée par les API routes
export interface ApiResult<T> {
  success: boolean
  data: T | null
  message: string
}

// ----- Commandes intelligentes v6.0 -----

export type SmartOrderDecisionType = "transfer" | "supplier_order" | "none"
export type SmartOrderUrgency = "critique" | "warning"

export interface SmartOrderDecision {
  type: SmartOrderDecisionType
  productId: number
  productName: string
  fromWarehouseId?: number
  fromWarehouseName?: string
  toWarehouseId: number
  toWarehouseName: string
  quantity: number
  estimatedCostXAF: number
  savingsXAF: number
  urgency: SmartOrderUrgency
  reasoning: string
  confidenceScore: number
  autoExecute: boolean
  supplierId?: number
  supplierName?: string
  transferAvailable: boolean
  supplierCostXAF?: number
  transferCostXAF?: number
}

export type TransferStatus =
  | "pending"
  | "approved"
  | "in_transit"
  | "delivered"
  | "cancelled"

export type TransferTrigger = "manual" | "agent" | "predict"

export interface StockTransfer {
  id: number
  productId: number
  productName?: string
  fromWarehouseId: number
  fromWarehouseName?: string
  toWarehouseId: number
  toWarehouseName?: string
  quantity: number
  status: TransferStatus
  triggeredBy: TransferTrigger
  aiReasoning: string | null
  requestedAt: string
  approvedAt: string | null
  deliveredAt: string | null
}

export type NotificationType =
  | "auto_order"
  | "auto_transfer"
  | "stock_critical"
  | "order_delivered"
  | "agent_decision"
  | "transfer_approved"

export interface AppNotification {
  id: number
  userId: string | null
  type: NotificationType
  title: string
  message: string
  metadata: Record<string, unknown> | null
  read: boolean
  createdAt: string
}

export interface SmartOrderHistoryEntry {
  id: number
  type: string
  productId: number | null
  productName?: string
  warehouseId: number | null
  warehouseName?: string
  reasoning: string
  confidence: number
  action: string
  executed: boolean
  savingsXaf: number
  transferId: number | null
  orderId: number | null
  createdAt: string
}

export interface ExecuteDecisionResult {
  success: boolean
  type: SmartOrderDecisionType
  id?: number
  message: string
}
