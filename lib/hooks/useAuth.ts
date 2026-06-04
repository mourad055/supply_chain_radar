"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { getUserProfile, signIn as authSignIn, signOut as authSignOut } from "@/lib/auth"
import { USER_MSG } from "@/lib/user-errors"
import type { UserProfile } from "@/types"

interface UseAuthReturn {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

export function useAuth(): UseAuthReturn {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function loadProfile(currentUser: User | null) {
      if (!currentUser) {
        if (active) setProfile(null)
        return
      }
      const { data } = await getUserProfile(currentUser.id)
      if (active) setProfile(data)
    }

    // État initial
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return
      setUser(data.user)
      loadProfile(data.user).finally(() => {
        if (active) setLoading(false)
      })
    })

    // Écoute des changements de session
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      const nextUser = session?.user ?? null
      setUser(nextUser)
      loadProfile(nextUser)

      if (event === "SIGNED_OUT") {
        router.push("/login")
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [router])

  async function signIn(email: string, password: string) {
    const { error } = await authSignIn(email, password)
    return { error: error ? USER_MSG.auth : null }
  }

  async function signOut() {
    await authSignOut()
    setUser(null)
    setProfile(null)
    router.push("/login")
  }

  return { user, profile, loading, signIn, signOut }
}
