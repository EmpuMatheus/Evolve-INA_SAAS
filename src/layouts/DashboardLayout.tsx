import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { SidebarDesktop } from '@/components/layout/Sidebar'
import { MobileSidebar } from '@/components/layout/MobileSidebar'
import { Navbar } from '@/components/layout/Navbar'
import { useAuth } from '@/hooks/useAuth'

export const DashboardLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { logout } = useAuth()

  return (
    <div className="flex min-h-screen bg-[var(--bg)]">
      <MobileSidebar
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        onLogout={logout}
      />

      <SidebarDesktop onLogout={logout} />

      <div className="flex min-h-screen flex-1 flex-col">
        <Navbar onToggleSidebar={() => setSidebarOpen(true)} />
        <div className="h-16 lg:hidden" />
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
