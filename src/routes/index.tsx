import { createBrowserRouter, Navigate } from 'react-router-dom'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage'
import { UsersPage } from '@/features/users/pages/UsersPage'
import { CategoriesPage } from '@/features/categories/pages/CategoriesPage'
import { VendorsPage } from '@/features/vendors/pages/VendorsPage'
import { CustomersPage } from '@/features/customers/pages/CustomersPage'
import { ProductsPage } from '@/features/products/pages/ProductsPage'
import { ProductVariantsPage } from '@/features/product-variants/pages/ProductVariantsPage'
import { InventoryDashboard } from '@/features/inventory/pages/InventoryDashboard'
import { InventoryDetail } from '@/features/inventory/pages/InventoryDetail'
import { POSPage } from '@/features/pos/pages/POSPage'
import { ForbiddenPage } from '@/features/error/pages/ForbiddenPage'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { RoleGuard } from '@/components/auth/RoleGuard'

export const router = createBrowserRouter([
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: 'dashboard',
            element: <DashboardPage />,
          },
          {
            element: <RoleGuard roles={['Owner', 'Admin']} />,
            children: [
              {
                path: 'master-data',
                element: <Navigate to="/master-data/categories" replace />,
              },
              {
                path: 'master-data/categories',
                element: <CategoriesPage />,
              },
              {
                path: 'master-data/vendors',
                element: <VendorsPage />,
              },
              {
                path: 'master-data/customers',
                element: <CustomersPage />,
              },
              {
                path: 'master-data/products',
                element: <ProductsPage />,
              },
              {
                path: 'master-data/product-variants',
                element: <ProductVariantsPage />,
              },
              {
                path: 'inventory',
                element: <InventoryDashboard />,
              },
              {
                path: 'inventory/:variantId',
                element: <InventoryDetail />,
              },
              {
                path: 'report',
                element: <div className="flex h-64 items-center justify-center rounded-[16px] border border-border bg-[var(--card)]"><p className="text-muted-foreground">Report - Coming Soon</p></div>,
              },
            ],
          },
          {
            element: <RoleGuard roles={['Owner']} />,
            children: [
              {
                path: 'settings',
                element: <Navigate to="/settings/users" replace />,
              },
              {
                path: 'settings/users',
                element: <UsersPage />,
              },
            ],
          },
          {
            path: 'pos',
            element: <POSPage />,
          },
        ],
      },
      {
        path: '403',
        element: <ForbiddenPage />,
      },
    ],
  },
])
