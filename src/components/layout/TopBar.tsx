import React, { useState, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, ChevronDown, User, RefreshCw, LogOut } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import toast from 'react-hot-toast'

const BREADCRUMB_MAP: Record<string, string> = {
  dashboard: 'Overview',
  applications: 'Applications',
  intelligence: 'Intelligence Reports',
  companies: 'Companies',
  revenue: 'Revenue',
  users: 'Users',
  notifications: 'Notifications',
  officer: 'Officer Portal',
  'site-visits': 'Site Visits',
  gazette: 'Gazette',
  epa: 'EPA Portal',
  compliance: 'Compliance',
  alerts: 'Geo-Fence Alerts',
  reports: 'Reports',
  certificates: 'Certificates',
}

function buildBreadcrumbs(pathname: string) {
  const parts = pathname.split('/').filter(Boolean)
  return parts.map((part, index) => ({
    label: BREADCRUMB_MAP[part] ?? part,
    path: '/' + parts.slice(0, index + 1).join('/'),
    isLast: index === parts.length - 1,
  }))
}

export default function TopBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, role, logout } = useAuthStore()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const breadcrumbs = buildBreadcrumbs(location.pathname)

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    setDropdownOpen(false)
    logout()
    navigate('/login')
  }

  const handleChangeRole = () => {
    setDropdownOpen(false)
    toast('Role switching is not yet implemented.', { icon: '⚙️' })
  }

  const roleLabel =
    role === 'MINERIGHT_ADMIN'
      ? 'System Admin'
      : role === 'MINERALS_COMMISSION'
      ? 'Minerals Commission'
      : role === 'EPA_OFFICER'
      ? 'EPA Officer'
      : ''

  return (
    <header className="flex-shrink-0 bg-forest-950 h-16 flex items-center justify-between px-6 border-b border-forest-900">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        {breadcrumbs.map((crumb, i) => (
          <React.Fragment key={crumb.path}>
            {i > 0 && <span className="text-earth-600">/</span>}
            {crumb.isLast ? (
              <span className="text-gold-400 font-medium">{crumb.label}</span>
            ) : (
              <button
                onClick={() => navigate(crumb.path)}
                className="text-earth-400 hover:text-earth-200 transition-colors"
              >
                {crumb.label}
              </button>
            )}
          </React.Fragment>
        ))}
      </nav>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* Notification bell */}
        <button className="relative text-earth-400 hover:text-gold-400 transition-colors p-1">
          <Bell size={20} />
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-gold-500 text-forest-900 text-[10px] font-bold rounded-full flex items-center justify-center">
            3
          </span>
        </button>

        {/* User dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-gold-500 text-forest-900 flex items-center justify-center font-bold text-xs flex-shrink-0">
              {user?.avatarInitials ?? 'MR'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-earth-100 text-sm font-medium leading-tight">
                {user?.name ?? 'Admin User'}
              </p>
              <p className="text-earth-500 text-xs leading-tight">{roleLabel}</p>
            </div>
            <ChevronDown
              size={16}
              className={`text-earth-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {/* Dropdown menu */}
          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-white border border-earth-200 rounded-xl shadow-lg z-50 overflow-hidden">
              {/* User header in dropdown */}
              <div className="px-4 py-3 border-b border-earth-100">
                <p className="text-earth-800 text-sm font-semibold">
                  {user?.name ?? 'Admin User'}
                </p>
                <p className="text-earth-500 text-xs mt-0.5">{user?.email ?? ''}</p>
                <span className="inline-block mt-1.5 px-2 py-0.5 bg-gold-100 text-gold-700 text-xs font-medium rounded-full">
                  {roleLabel}
                </span>
              </div>

              {/* Menu items */}
              <div className="py-1">
                <button
                  onClick={() => setDropdownOpen(false)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-earth-700 hover:bg-earth-50 text-sm transition-colors"
                >
                  <User size={16} className="text-earth-400" />
                  Profile
                </button>
                <button
                  onClick={handleChangeRole}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-earth-700 hover:bg-earth-50 text-sm transition-colors"
                >
                  <RefreshCw size={16} className="text-earth-400" />
                  Change Role
                </button>
              </div>

              <div className="border-t border-earth-100 py-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-red-600 hover:bg-red-50 text-sm transition-colors"
                >
                  <LogOut size={16} />
                  Log Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
