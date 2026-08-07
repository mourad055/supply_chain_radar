import type { SupabaseClient } from "@supabase/supabase-js"
import { supabase as browserSupabase } from "@/lib/supabase"

/** Client Supabase (navigateur ou serveur). */
export type DbClient = SupabaseClient

/** Utilise le client injecté (serveur) ou le singleton navigateur. */
export function resolveDb(override?: DbClient): DbClient {
  return override ?? browserSupabase
}
