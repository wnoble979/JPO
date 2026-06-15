import React from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import { useUIStore } from '@/store/uiStore'

export default function AppShell() {
  const { sidebarCollapsed } = useUIStore()

  return (
    <div className="flex h-screen bg-earth-100 overflow-hidden">
      <Sidebar />
      <div
        className={`flex flex-col flex-1 min-w-0 transition-all duration-300`}
        style={{ marginLeft: 0 }}
      >
        <TopBar />
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
