import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null)
    const [sessionChecked, setSessionChecked] = useState(false)
    const [profile, setProfile] = useState(null)
    const [profileUserId, setProfileUserId] = useState(null)

    // Who is signed in?
    useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            setSession(data.session)
            setSessionChecked(true)
        })

        const { data } = supabase.auth.onAuthStateChange((_event, next) => {
            setSession(next)
        })

        return () => data.subscription.unsubscribe()
    }, [])

    const userId = session?.user?.id ?? null

    // Load their profile (name + role)
    useEffect(() => {
        if (!userId) {
            setProfile(null)
            setProfileUserId(null)
            return
        }

        let active = true
        supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .maybeSingle()
            .then(({ data }) => {
                if (!active) return
                setProfile(data)
                setProfileUserId(userId)
            })

        return () => {
            active = false
        }
    }, [userId])

    const loading = !sessionChecked || (userId !== null && profileUserId !== userId)

    const value = useMemo(
        () => ({
            user: session?.user ?? null,
            profile,
            isAdmin: profile?.role === 'admin',
            loading,
            signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
            signUp: (email, password, fullName) =>
                supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { full_name: fullName },
                        emailRedirectTo: window.location.origin,
                    },
                }),
            signOut: () => supabase.auth.signOut(),
        }),
        [session, profile, loading]
    )

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
    return ctx
}