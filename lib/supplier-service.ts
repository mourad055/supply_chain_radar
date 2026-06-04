import { supabase } from "@/lib/supabase"
import { USER_MSG, logError } from "@/lib/user-errors"
import { invalidateCache } from "@/lib/cache"
import type {
  ApiResult,
  CreateSupplierInput,
  Supplier,
  SupplierStats,
  UpdateSupplierInput,
} from "@/types"

interface SupplierRow {
  id: number
  name: string
  location: string | null
  rating: number
  active: boolean
  contact_email?: string | null
  contact_phone?: string | null
  delivery_days?: number | null
  created_at: string
}

function mapSupplier(row: SupplierRow): Supplier {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    rating: Number(row.rating),
    active: row.active,
    contactEmail: row.contact_email ?? null,
    contactPhone: row.contact_phone ?? null,
    deliveryDays: row.delivery_days ?? 7,
    createdAt: row.created_at,
  }
}

export async function getSuppliers(activeOnly = true): Promise<Supplier[]> {
  try {
    let query = supabase.from("suppliers").select("*").order("rating", {
      ascending: false,
    })
    if (activeOnly) query = query.eq("active", true)

    const { data, error } = await query
    if (error) throw error
    return (data as SupplierRow[]).map(mapSupplier)
  } catch (error) {
    logError("getSuppliers", error)
    throw new Error(USER_MSG.loadSuppliers)
  }
}

export async function getSupplierById(id: number): Promise<Supplier | null> {
  try {
    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .eq("id", id)
      .maybeSingle()

    if (error) throw error
    return data ? mapSupplier(data as SupplierRow) : null
  } catch (error) {
    logError("getSupplierById", error)
    return null
  }
}

export async function getSupplierStats(): Promise<Map<number, SupplierStats>> {
  try {
    const { data, error } = await supabase
      .from("purchase_orders")
      .select("supplier_id, total_cost, status")

    if (error) throw error

    const map = new Map<number, SupplierStats>()
    for (const row of data as {
      supplier_id: number
      total_cost: number
      status: string
    }[]) {
      const current = map.get(row.supplier_id) ?? {
        supplierId: row.supplier_id,
        orderCount: 0,
        totalSpent: 0,
        pendingOrders: 0,
      }
      current.orderCount += 1
      if (row.status !== "cancelled") {
        current.totalSpent += Number(row.total_cost)
      }
      if (
        row.status === "pending" ||
        row.status === "confirmed" ||
        row.status === "shipped"
      ) {
        current.pendingOrders += 1
      }
      map.set(row.supplier_id, current)
    }
    return map
  } catch (error) {
    logError("getSupplierStats", error)
    return new Map()
  }
}

export async function createSupplier(
  input: CreateSupplierInput
): Promise<ApiResult<Supplier>> {
  try {
    const { data, error } = await supabase
      .from("suppliers")
      .insert({
        name: input.name.trim(),
        location: input.location?.trim() || null,
        rating: input.rating ?? 4,
        active: input.active ?? true,
        contact_email: input.contactEmail?.trim() || null,
        contact_phone: input.contactPhone?.trim() || null,
        delivery_days: input.deliveryDays ?? 7,
      })
      .select("*")
      .single()

    if (error) throw error
    invalidateCache()
    return {
      success: true,
      data: mapSupplier(data as SupplierRow),
      message: "Fournisseur créé.",
    }
  } catch (error) {
    logError("createSupplier", error)
    return { success: false, data: null, message: USER_MSG.create }
  }
}

export async function updateSupplier(
  id: number,
  input: UpdateSupplierInput
): Promise<ApiResult<Supplier>> {
  try {
    const payload: Record<string, unknown> = {}
    if (input.name !== undefined) payload.name = input.name.trim()
    if (input.location !== undefined) payload.location = input.location
    if (input.rating !== undefined) payload.rating = input.rating
    if (input.active !== undefined) payload.active = input.active
    if (input.contactEmail !== undefined)
      payload.contact_email = input.contactEmail
    if (input.contactPhone !== undefined)
      payload.contact_phone = input.contactPhone
    if (input.deliveryDays !== undefined)
      payload.delivery_days = input.deliveryDays

    const { data, error } = await supabase
      .from("suppliers")
      .update(payload)
      .eq("id", id)
      .select("*")
      .single()

    if (error) throw error
    invalidateCache()
    return {
      success: true,
      data: mapSupplier(data as SupplierRow),
      message: "Fournisseur mis à jour.",
    }
  } catch (error) {
    logError("updateSupplier", error)
    return { success: false, data: null, message: USER_MSG.save }
  }
}

export async function setSupplierActive(
  id: number,
  active: boolean
): Promise<ApiResult<null>> {
  return updateSupplier(id, { active }).then((r) => ({
    success: r.success,
    data: null,
    message: r.success ? r.message : USER_MSG.update,
  }))
}
