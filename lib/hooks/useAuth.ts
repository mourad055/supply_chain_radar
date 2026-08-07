"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import type { User } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import {
  getUserProfile,
  signIn as authSignIn,
  signOut as authSignOut,
  signUp as authSignUp,
} from "@/lib/auth"
import { isRole } from "@/lib/rbac"
import { USER_MSG } from "@/lib/user-errors"
import type { Role, UserProfile } from "@/types"

interface SignUpResult {
  error: string | null
  /** true si une session active est déjà disponible (pas de confirmation email). */
  sessionReady: boolean
  /** true si le compte existe mais nécessite une confirmation email. */
  needsEmailConfirmation: boolean
}

interface UseAuthReturn {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  signIn: (
    email: string,
    password: string
  ) => Promise<{ error: string | null; role: UserProfile["role"] | null }>
  signUp: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<SignUpResult>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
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
    const { data, error } = await authSignIn(email, password)
    if (error) {
      return { error: USER_MSG.auth, role: null }
    }
    const nextUser = data.user
    if (nextUser) {
      setUser(nextUser)
      const { data: profileData } = await getUserProfile(nextUser.id)
      setProfile(profileData)
      const role: Role = isRole(profileData?.role)
        ? profileData.role
        : "operator"
      return { error: null, role }
    }
    return { error: null, role: "operator" as Role }
  }

  async function signUp(email: string, password: string, fullName: string) {
    const { data, error } = await authSignUp(email, password, fullName)

    if (error) {
      const msg = error.message.toLowerCase()
      if (
        msg.includes("already") ||
        msg.includes("registered") ||
        msg.includes("exists")
      ) {
        return {
          error: USER_MSG.signupExists,
          sessionReady: false,
          needsEmailConfirmation: false,
        }
      }
      return {
        error: USER_MSG.signup,
        sessionReady: false,
        needsEmailConfirmation: false,
      }
    }

    const sessionReady = Boolean(data.session)
    const needsEmailConfirmation = Boolean(data.user) && !data.session

    if (sessionReady && data.user) {
      setUser(data.user)
      const { data: profileData } = await getUserProfile(data.user.id)
      setProfile(profileData)
    }

    return { error: null, sessionReady, needsEmailConfirmation }
  }

  async function signOut() {
    await authSignOut()
    setUser(null)
    setProfile(null)
    router.push("/login")
  }

  async function refreshProfile() {
    if (!user) return
    const { data } = await getUserProfile(user.id)
    setProfile(data)
  }

  return { user, profile, loading, signIn, signUp, signOut, refreshProfile }
}
