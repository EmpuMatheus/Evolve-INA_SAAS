import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const DEFAULT_PASSWORD = 'Evolve@2026'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405)
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }

    const body = await req.json()
    const { email, full_name, role } = body

    if (!email || !full_name || !role) {
      return jsonResponse({ error: 'Email, nama, dan role wajib diisi' }, 400)
    }

    if (role !== 'Admin' && role !== 'Cashier') {
      return jsonResponse({ error: 'Role tidak valid' }, 400)
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const token = authHeader.replace('Bearer ', '')
    const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token)

    if (authError || !caller) {
      return jsonResponse({ error: 'Unauthorized' }, 401)
    }

    const { data: profile } = await supabaseAdmin
      .from('users')
      .select('roles(name)')
      .eq('id', caller.id)
      .single()

    const callerRole = profile?.roles as { name: string } | { name: string }[] | null
    const callerRoleName = Array.isArray(callerRole) ? callerRole[0]?.name : callerRole?.name

    if (callerRoleName !== 'Owner' && callerRoleName !== 'Admin') {
      return jsonResponse({ error: 'Forbidden' }, 403)
    }

    const { data: roleData, error: roleError } = await supabaseAdmin
      .from('roles')
      .select('id')
      .eq('name', role)
      .single()

    if (roleError || !roleData) {
      return jsonResponse({ error: 'Role tidak ditemukan' }, 400)
    }

    const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password: DEFAULT_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name },
    })

    if (createError) {
      const message = createError.message.toLowerCase().includes('already exists')
        ? 'Email sudah digunakan'
        : createError.message

      return jsonResponse({ error: message }, 400)
    }

    const userId = authData.user.id

    const { error: updateError } = await supabaseAdmin
      .from('users')
      .update({ full_name, role_id: roleData.id })
      .eq('id', userId)

    if (updateError) {
      return jsonResponse({ error: 'Gagal memperbarui role: ' + updateError.message }, 500)
    }

    return jsonResponse({
      success: true,
      email,
      password: DEFAULT_PASSWORD,
    })

  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500)
  }
})
