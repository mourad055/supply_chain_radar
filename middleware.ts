import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import {
  canAccessPath,
  getLegacyRedirectTarget,
  getHomeForRole,
  isRole,
} from "@/lib/rbac"
import type { Role } from "@/types"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

const isOfflineMode = process.env.NEXT_PUBLIC_OFFLINE_MODE === "true"

async function fetchUserRole(
  supabase: ReturnType<typeof createServerClient>,
  userId: string
): Promise<Role | null> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle()

  if (error || !data || !isRole((data as { role: unknown }).role)) return null
  return (data as { role: Role }).role
}

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request })

  if (isOfflineMode) {
    return response
  }

  if (!supabaseUrl.trim() || !supabaseKey.trim()) {
    return response
  }

  try {
    let authResponse = response

    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          authResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            authResponse.cookies.set(name, value, options)
          )
        },
      },
    })

    const {
      data: { user },
    } = await supabase.auth.getUser()

    const path = request.nextUrl.pathname
    const isAuthRoute =
      path.startsWith("/login") || path.startsWith("/register")
    const isPublicRoute = path === "/" || isAuthRoute

    if (!user && !isPublicRoute) {
      const url = request.nextUrl.clone()
      url.pathname = "/login"
      return NextResponse.redirect(url)
    }

    if (user) {
      const role = (await fetchUserRole(supabase, user.id)) ?? "operator"

      if (isAuthRoute) {
        const url = request.nextUrl.clone()
        url.pathname = getHomeForRole(role)
        return NextResponse.redirect(url)
      }

      const legacyTarget = getLegacyRedirectTarget(role, path)
      if (legacyTarget && legacyTarget !== path) {
        const url = request.nextUrl.clone()
        url.pathname = legacyTarget
        return NextResponse.redirect(url)
      }

      if (!isPublicRoute && !canAccessPath(role, path)) {
        const url = request.nextUrl.clone()
        url.pathname = getHomeForRole(role)
        return NextResponse.redirect(url)
      }
    }

    return authResponse
  } catch (error) {
    console.error("[middleware] Supabase injoignable, accès sans garde auth:", error)
    return response
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
