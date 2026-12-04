export type Role = 'Owner' | 'Admin' | 'Cashier'

export type Module =
  | 'Dashboard'
  | 'MasterData'
  | 'Inventory'
  | 'POS'
  | 'Report'
  | 'Settings'
  | 'Users'

export type Action = 'view' | 'create' | 'edit' | 'delete' | 'export'

type ModulePermissions = Partial<Record<Module, Action[]>>
type RolePermissions = Record<Role, ModulePermissions>

export const rolePermissions: RolePermissions = {
  Owner: {
    Dashboard: ['view'],
    MasterData: ['view', 'create', 'edit', 'delete', 'export'],
    Inventory: ['view', 'create', 'edit', 'export'],
    POS: ['view', 'create', 'edit', 'delete'],
    Report: ['view', 'export'],
    Settings: ['view', 'edit'],
    Users: ['view', 'create', 'edit', 'delete'],
  },
  Admin: {
    Dashboard: ['view'],
    MasterData: ['view', 'create', 'edit', 'delete', 'export'],
    Inventory: ['view', 'create', 'edit', 'export'],
    POS: ['view', 'create', 'edit'],
    Report: ['view', 'export'],
  },
  Cashier: {
    Dashboard: ['view'],
    POS: ['view', 'create'],
  },
}

export const modules: Module[] = [
  'Dashboard',
  'MasterData',
  'Inventory',
  'POS',
  'Report',
  'Settings',
  'Users',
]

export const sidebarMenu: { module: Module; label: string; href: string }[] = [
  { module: 'Dashboard', label: 'Dashboard', href: '/dashboard' },
  { module: 'MasterData', label: 'Master Data', href: '/master-data' },
  { module: 'Inventory', label: 'Inventory', href: '/inventory' },

  { module: 'POS', label: 'POS', href: '/pos' },
  { module: 'Report', label: 'Report', href: '/report' },
  { module: 'Settings', label: 'Settings', href: '/settings' },
  { module: 'Users', label: 'Users', href: '/settings/users' },
]
