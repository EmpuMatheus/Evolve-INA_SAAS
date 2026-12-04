import { useMemo, useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import * as Collapsible from '@radix-ui/react-collapsible'
import {
  LayoutDashboard,
  Package,
  Boxes,
  CreditCard,
  BarChart3,
  Settings,
  Users,
  LogOut,
  ChevronDown,
  Tag,
  Building2,
  UserCircle,
  PackagePlus,
  FolderKanban,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { APP_NAME } from '@/constants'
import { usePermission } from '@/hooks/usePermission'
import { sidebarMenu } from '@/config/permissions'

const iconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  Dashboard: LayoutDashboard,
  MasterData: Package,
  Inventory: Boxes,
  POS: CreditCard,
  Report: BarChart3,
  Settings,
  Users,
}

const masterDataItems = [
  { label: 'Kategori', href: '/master-data/categories', icon: Tag },
  { label: 'Vendor', href: '/master-data/vendors', icon: Building2 },
  { label: 'Pelanggan', href: '/master-data/customers', icon: UserCircle },
  { label: 'Produk', href: '/master-data/products', icon: PackagePlus },
  { label: 'Varian Produk', href: '/master-data/product-variants', icon: FolderKanban },
]

interface SidebarContentProps {
  onLogout: () => void
}

export const SidebarContent = ({ onLogout }: SidebarContentProps) => {
  const location = useLocation()
  const { canAny } = usePermission()
  const isSettingsActive = location.pathname.startsWith('/settings')
  const isMasterDataActive = location.pathname.startsWith('/master-data')
  const [settingsOpen, setSettingsOpen] = useState(isSettingsActive)
  const [masterDataOpen, setMasterDataOpen] = useState(isMasterDataActive)

  useEffect(() => {
    if (isSettingsActive) setSettingsOpen(true)
  }, [isSettingsActive])

  useEffect(() => {
    if (isMasterDataActive) setMasterDataOpen(true)
  }, [isMasterDataActive])

  const visibleItems = useMemo(
    () => sidebarMenu.filter((item) => canAny(item.module)),
    [canAny]
  )

  const mainItems = useMemo(
    () => visibleItems.filter((item) => item.module !== 'Settings' && item.module !== 'Users'),
    [visibleItems]
  )

  const showSettings = canAny('Settings')
  const showUsers = canAny('Users')

  return (
    <>
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-lg font-semibold tracking-tight">{APP_NAME}</h1>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {mainItems.map((item) => {
          if (item.module === 'MasterData') {
            const Icon = iconMap[item.module]
            return (
              <Collapsible.Root key={item.href} open={masterDataOpen} onOpenChange={setMasterDataOpen}>
                <Collapsible.Trigger
                  className={cn(
                    'flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors',
                    isMasterDataActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-card-foreground'
                  )}
                >
                  {Icon && <Icon size={20} />}
                  <span className="flex-1 text-left">{item.label}</span>
                  <ChevronDown
                    size={16}
                    className={cn('transition-transform duration-200', masterDataOpen && 'rotate-180')}
                  />
                </Collapsible.Trigger>
                <Collapsible.Content className="overflow-hidden transition-all duration-200 data-[state=closed]:grid-rows-[0fr] data-[state=open]:grid-rows-[1fr] grid">
                  <div className="min-h-0 ml-2 mt-1 space-y-1 border-l-2 border-border pl-3">
                    {masterDataItems.map((sub) => {
                      const SubIcon = sub.icon
                      return (
                        <NavLink
                          key={sub.href}
                          to={sub.href}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-medium transition-colors',
                              isActive
                                ? 'bg-primary text-primary-foreground'
                                : 'text-muted-foreground hover:bg-muted hover:text-card-foreground'
                            )
                          }
                        >
                          {SubIcon && <SubIcon size={18} />}
                          <span>{sub.label}</span>
                        </NavLink>
                      )
                    })}
                  </div>
                </Collapsible.Content>
              </Collapsible.Root>
            )
          }
          const Icon = iconMap[item.module]
          return (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) =>
                cn(
                  'flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-card-foreground'
                )
              }
            >
              {Icon && <Icon size={20} />}
              <span>{item.label}</span>
            </NavLink>
          )
        })}

        {showSettings && (
          <Collapsible.Root open={settingsOpen} onOpenChange={setSettingsOpen}>
            <Collapsible.Trigger
              className={cn(
                'flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium transition-colors',
                isSettingsActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-card-foreground'
              )}
            >
              <Settings size={20} />
              <span className="flex-1 text-left">Settings</span>
              <ChevronDown
                size={16}
                className={cn(
                  'transition-transform duration-200',
                  settingsOpen && 'rotate-180'
                )}
              />
            </Collapsible.Trigger>

            {showUsers && (
              <Collapsible.Content className="overflow-hidden transition-all duration-200 data-[state=closed]:grid-rows-[0fr] data-[state=open]:grid-rows-[1fr] grid">
                <div className="min-h-0 ml-2 mt-1 space-y-1 border-l-2 border-border pl-3">
                  <NavLink
                    to="/settings/users"
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-[12px] px-3 py-2 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-muted hover:text-card-foreground'
                      )
                    }
                  >
                    <Users size={18} />
                    <span>Users</span>
                  </NavLink>
                </div>
              </Collapsible.Content>
            )}
          </Collapsible.Root>
        )}
      </nav>

      <div className="border-t border-border p-3">
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-card-foreground"
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </>
  )
}

interface SidebarDesktopProps {
  onLogout: () => void
}

export const SidebarDesktop = ({ onLogout }: SidebarDesktopProps) => {
  return (
    <aside className="hidden h-screen w-72 flex-col border-r border-border bg-card lg:flex">
      <SidebarContent onLogout={onLogout} />
    </aside>
  )
}
