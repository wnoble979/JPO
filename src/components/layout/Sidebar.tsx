import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  AlertTriangle,
  Building2,
  DollarSign,
  Users,
  Bell,
  CalendarDays,
  Newspaper,
  Shield,
  MapPin,
  Award,
  ChevronLeft,
  ChevronRight,
  LogOut,
} from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useUIStore } from '@/store/uiStore'
import type { UserRole } from '@/types'

interface NavItem {
  label: string
  path: string
  icon: React.ReactNode
}

const NAV_ITEMS: Record<UserRole, NavItem[]> = {
  MINERIGHT_ADMIN: [
    { label: 'Overview', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { label: 'Applications', path: '/dashboard/applications', icon: <FileText size={20} /> },
    { label: 'Intelligence', path: '/dashboard/intelligence', icon: <AlertTriangle size={20} /> },
    { label: 'Companies', path: '/dashboard/companies', icon: <Building2 size={20} /> },
    { label: 'Revenue', path: '/dashboard/revenue', icon: <DollarSign size={20} /> },
    { label: 'Users', path: '/dashboard/users', icon: <Users size={20} /> },
    { label: 'Notifications', path: '/dashboard/notifications', icon: <Bell size={20} /> },
  ],
  MINERALS_COMMISSION: [
    { label: 'Applications', path: '/officer/applications', icon: <FileText size={20} /> },
    { label: 'Site Visits', path: '/officer/site-visits', icon: <CalendarDays size={20} /> },
    { label: 'Gazette', path: '/officer/gazette', icon: <Newspaper size={20} /> },
  ],
  EPA_OFFICER: [
    { label: 'Compliance', path: '/epa/compliance', icon: <Shield size={20} /> },
    { label: 'Geo-Fence Alerts', path: '/epa/alerts', icon: <MapPin size={20} /> },
    { label: 'Reports', path: '/epa/reports', icon: <FileText size={20} /> },
    { label: 'Certificates', path: '/epa/certificates', icon: <Award size={20} /> },
  ],
}

const ROLE_LABELS: Record<UserRole, string> = {
  MINERIGHT_ADMIN: 'System Admin',
  MINERALS_COMMISSION: 'Minerals Commission',
  EPA_OFFICER: 'EPA Officer',
}

export default function Sidebar() {
  const { user, role, logout } = useAuthStore()
  const { sidebarCollapsed, toggleSidebar } = useUIStore()
  const navigate = useNavigate()

  const navItems = role ? NAV_ITEMS[role] : []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside
      className={`
        flex flex-col bg-forest-900 flex-shrink-0 transition-all duration-300 overflow-hidden
        ${sidebarCollapsed ? 'w-16' : 'w-64'}
      `}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-3 py-4 border-b border-forest-800 flex-shrink-0 min-h-[64px]">
        {/* Ghana coat of arms placeholder SVG */}
        <div className="flex-shrink-0">
          <svg
            width="40"
            height="40"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect width="40" height="40" rx="8" fill="#166534" />
            <circle cx="20" cy="20" r="13" fill="#F59E0B" opacity="0.2" />
            <circle cx="20" cy="20" r="9" fill="#F59E0B" opacity="0.4" />
            <polygon
              points="20,10 22.4,17.3 30,17.3 24,21.9 26.4,29.1 20,24.5 13.6,29.1 16,21.9 10,17.3 17.6,17.3"
              fill="#F59E0B"
            />
          </svg>
        </div>
        {!sidebarCollapsed && (
          <div className="overflow-hidden">
            <p className="font-display font-bold text-gold-400 text-sm leading-tight whitespace-nowrap">
              MineRight GH
            </p>
            <p className="text-earth-400 text-xs whitespace-nowrap">Admin Dashboard</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-2">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/dashboard'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-2 py-2.5 rounded-lg transition-colors group relative
              ${
                isActive
                  ? 'bg-forest-800 text-gold-500 border-l-4 border-gold-500 pl-1.5'
                  : 'text-earth-300 hover:bg-forest-950 hover:text-earth-100 border-l-4 border-transparent'
              }`
            }
          >
            <span className="flex-shrink-0">{item.icon}</span>
            {!sidebarCollapsed && (
              <span className="text-sm font-medium whitespace-nowrap overflow-hidden">
                {item.label}
              </span>
            )}
            {/* Tooltip when collapsed */}
            {sidebarCollapsed && (
              <span className="absolute left-full ml-2 px-2 py-1 bg-forest-800 text-gold-100 text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                {item.label}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer: User info + collapse button */}
      <div className="flex-shrink-0 border-t border-forest-800">
        {/* User avatar + role */}
        <div className="px-3 py-3 flex items-center gap-3">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gold-500 text-forest-900 flex items-center justify-center font-bold text-xs">
            {user?.avatarInitials ?? 'MR'}
          </div>
          {!sidebarCollapsed && (
            <div className="overflow-hidden flex-1">
              <p className="text-earth-100 text-sm font-medium truncate">
                {user?.name ?? 'Admin User'}
              </p>
              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-xs bg-gold-500/20 text-gold-400 font-medium">
                {role ? ROLE_LABELS[role] : ''}
              </span>
            </div>
          )}
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className={`
            w-full flex items-center gap-3 px-3 py-2.5 text-earth-400 hover:text-red-400 hover:bg-forest-950
            transition-colors text-sm
            ${sidebarCollapsed ? 'justify-center' : ''}
          `}
        >
          <LogOut size={18} className="flex-shrink-0" />
          {!sidebarCollapsed && <span>Log Out</span>}
        </button>

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center py-2.5 text-earth-500 hover:text-earth-300 hover:bg-forest-950 transition-colors border-t border-forest-800"
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  )
}
