import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

const isOfflineMode = process.env.NEXT_PUBLIC_OFFLINE_MODE === "true"

export async function middleware(request: NextRequest) {
  const response = NextResponse.next({ request })

  // Mode démo / hors-ligne : pas d'appel réseau au middleware (évite les blocages).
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
    const isAuthRoute = path.startsWith("/login")
    const isPublicRoute = path === "/" || isAuthRoute

    if (!user && !isPublicRoute) {
      const url = request.nextUrl.clone()
      url.pathname = "/login"
      return NextResponse.redirect(url)
    }

    if (user && isAuthRoute) {
      const url = request.nextUrl.clone()
      url.pathname = "/dashboard"
      return NextResponse.redirect(url)
    }

    return authResponse
  } catch (error) {
    // Supabase injoignable (réseau, DNS, quota…) : ne pas bloquer le chargement.
    console.error("[middleware] Supabase injoignable, accès sans garde auth:", error)
    return response
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
}
