import type { ReactNode } from 'react'
import { usePermission } from '@/hooks/usePermission'
import type { Module, Action } from '@/config/permissions'

interface PermissionGuardProps {
  module: Module
  action?: Action
  children: ReactNode
  fallback?: ReactNode
}

export const PermissionGuard = ({
  module,
  action = 'view',
  children,
  fallback = null,
}: PermissionGuardProps) => {
  const { can } = usePermission()

  if (!can(module, action)) {
    return <>{fallback}</>
  }

  return <>{children}</>
}
