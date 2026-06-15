import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AuthUser, UserRole } from '@/types'

interface AuthState {
  user: AuthUser | null
  role: UserRole | null
  token: string | null
  isAuthenticated: boolean
  pendingTwoFa: boolean
  login: (user: AuthUser, token: string) => void
  logout: () => void
  setPendingTwoFa: (v: boolean) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      role: null,
      token: null,
      isAuthenticated: false,
      pendingTwoFa: false,
      login: (user, token) =>
        set({ user, role: user.role, token, isAuthenticated: true, pendingTwoFa: false }),
      logout: () =>
        set({ user: null, role: null, token: null, isAuthenticated: false, pendingTwoFa: false }),
      setPendingTwoFa: (v) => set({ pendingTwoFa: v }),
    }),
    {
      name: 'mineright-auth',
      partialize: (state) => ({
        user: state.user,
        role: state.role,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
