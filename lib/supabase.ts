import { createBrowserClient } from "@supabase/ssr"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Client navigateur : la session est persistée en cookies (lisibles par le
// middleware côté serveur). L'API reste identique à supabase-js.
export const supabase = createBrowserClient(supabaseUrl, supabaseKey)
