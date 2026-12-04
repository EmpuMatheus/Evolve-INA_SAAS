# Evolve.ina POS & Inventory System

**Version:** v0.4.0

**Status:** Sprint 4 Completed — Master Data

## Prerequisites

- Node.js >= 18
- npm

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Create environment variables
cp .env.example .env
```

Edit `.env` and fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Development

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

## Build

```bash
npm run build
```

Build output will be in the `dist/` folder.

## Preview Production Build

```bash
npm run preview
```

## Tech Stack

- React 19
- TypeScript 6
- Vite
- Tailwind CSS v4
- Shadcn/UI
- Supabase
- TanStack Query
- React Hook Form + Zod
- React Router
- Sonner (Toast)
- Lucide React (Icons)
- Framer Motion (Animations)

## Current Modules

| Module | Status |
|--------|--------|
| Authentication | ✅ Completed |
| User Management | ✅ Completed |
| RBAC | ✅ Completed |
| Master Data | ✅ Completed |
| Inventory | 🚧 Sprint 5 |
| Purchase | 📋 Backlog |
| POS | 📋 Backlog |
| Sales | 📋 Backlog |
| Reports | 📋 Backlog |
| Stock Opname | 📋 Backlog |
| Settings | 📋 Backlog |

## Roadmap

| Sprint | Module | Target |
|--------|--------|--------|
| Sprint 1 | Foundation | Project setup, database schema, UI components |
| Sprint 2 | Auth & Users | Login, user management, Supabase integration |
| Sprint 3 | RBAC | Role-based access control, permissions |
| Sprint 4 | Master Data | Categories, Vendors, Customers, Products, Variants |
| Sprint 5 | Inventory | Stock management, adjustments, opname |
| Sprint 6 | Purchase | Purchase orders, receiving |
| Sprint 7 | POS | Point of Sale, transactions |
| Sprint 8 | Sales | Sales history, invoices |
| Sprint 9 | Reports | Dashboards, business reports |
| Sprint 10 | Stock Opname | Physical count sessions |
| Sprint 11 | Settings | Store config, tax, receipts |
| Sprint 12 | Optimization | Performance, accessibility, SEO |
| Sprint 13 | Production | Final testing, deployment |
