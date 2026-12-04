import { useMemo, useCallback } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { rolePermissions, type Module, type Action, type Role } from '@/config/permissions'

export const usePermission = () => {
  const { user } = useAuth()

  // ProtectedRoute ensures user is always non-null when this hook is used.
  // Fallback 'Cashier' exists only as a safety net for edge cases.
  const role = (user?.role || 'Cashier') as Role

  const permissions = useMemo(() => rolePermissions[role] ?? {}, [role])

  const can = useCallback(
    (module: Module, action: Action = 'view'): boolean => {
      const actions = permissions[module]
      if (!actions) return false
      return actions.includes(action)
    },
    [permissions]
  )

  const canAny = useCallback(
    (module: Module): boolean => {
      const actions = permissions[module]
      return !!actions && actions.length > 0
    },
    [permissions]
  )

  return { role, permissions, can, canAny }
}
