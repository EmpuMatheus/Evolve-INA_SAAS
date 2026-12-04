# Deployment Guide

## Prerequisites

- Node.js 18+
- Supabase CLI (`npm install -g supabase`)
- Vercel CLI (`npm install -g vercel`)
- Supabase project (create from dashboard)

---

## 1. Environment Variables

### Frontend (.env)

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

### Edge Function (set as secrets)

```
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

---

## 2. Supabase CLI Setup

```bash
# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref <project-ref>
```

---

## 3. Deploy Database Schema

Run `schema.sql` in the Supabase SQL Editor.

Or via CLI:

```bash
# Apply schema (requires local Supabase setup)
psql "$SUPABASE_DB_URL" -f schema.sql
```

---

## 4. Set Edge Function Secrets

```bash
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

`SUPABASE_URL` is available automatically in Supabase Edge Functions.

---

## 5. Deploy Edge Function

```bash
supabase functions deploy create-user
```

The function is now available at:
```
https://<project-ref>.supabase.co/functions/v1/create-user
```

### Verify deployment

```bash
supabase functions list
```

### Check logs

```bash
supabase functions logs create-user
```

---

## 6. Deploy Frontend to Vercel

```bash
# Build
npm run build

# Deploy
vercel --prod
```

Set environment variables in Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

---

## 7. Rollback

### Edge Function

```bash
# Deploy previous version
supabase functions deploy create-user --file <path-to-previous-version>
```

### Database

Use the Supabase dashboard "Database → Backups" to restore a previous state.

### Frontend

```bash
# Rollback to previous Vercel deployment
vercel rollback
```

---

## 8. Verify Deployment

1. Open the application URL
2. Login with Owner/Admin account
3. Navigate to Settings → Users
4. Create a new user
5. Verify the user receives the correct role
6. Verify the Edge Function creates the user in Supabase Auth

---

## Troubleshooting

| Error | Cause | Solution |
|---|---|---|
| `FunctionsFetchError` | Edge Function not deployed | Run `supabase functions deploy create-user` |
| `SUPABASE_SERVICE_ROLE_KEY not set` | Missing secret | Run `supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...` |
| `401 Unauthorized` | Invalid or expired JWT | Login again via the application |
| `403 Forbidden` | Caller is not Owner/Admin | Check user role |
| Role not updating | `handle_new_user()` trigger failed | Check Supabase logs, verify `roles` table has 'Cashier' |
