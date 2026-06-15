import { Navigate, Outlet } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import type { UserRole } from '@/types'
import toast from 'react-hot-toast'
import { useEffect, useRef } from 'react'

interface ProtectedRouteProps {
  allowedRoles: UserRole[]
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, role } = useAuthStore()
  const toastShownRef = useRef(false)

  const isAllowed = isAuthenticated && role && allowedRoles.includes(role)

  useEffect(() => {
    if (isAuthenticated && role && !allowedRoles.includes(role) && !toastShownRef.current) {
      toastShownRef.current = true
      toast.error('Access restricted to your role.')
    }
  }, [isAuthenticated, role, allowedRoles])

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (!isAllowed) {
    if (role === 'MINERALS_COMMISSION') return <Navigate to="/officer/applications" replace />
    if (role === 'EPA_OFFICER') return <Navigate to="/epa/compliance" replace />
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}
