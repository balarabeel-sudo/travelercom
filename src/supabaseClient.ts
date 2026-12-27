import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Bank and registration columns of `companies` are not readable by signed-in users.
// Owners and admins read them through the `companies_private` view instead.
const PRIVATE_COLUMNS = /\*|bank_name|bank_account|cac_number|license_number/
const SHARED_COLUMNS = 'id,owner_id,business_name,business_address,approval_status,created_at,updated_at,business_type,plan,description,phone,email,address,city,opening_time,closing_time,allow_unit_selection,cover_photo_url,verification_status,verification_updated_at,plan_expires_at,logo_url,is_test'

const companyFetch: typeof fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input.toString())
  if (!url.pathname.endsWith('/rest/v1/companies')) return fetch(input, init)

  // Only top-level columns matter, so ignore embedded resources in brackets.
  const select = url.searchParams.get('select')
  const topLevel = (select ?? '*').replace(/\w*\([^()]*\)/g, '')
  if (!PRIVATE_COLUMNS.test(topLevel)) return fetch(input, init)

  const method = (init?.method || 'GET').toUpperCase()
  if (method === 'GET' || method === 'HEAD') {
    url.pathname = url.pathname + '_private'
  } else if (select) {
    // A write that returns the row gets the shared columns only.
    url.searchParams.set('select', SHARED_COLUMNS)
  }
  return fetch(url.toString(), init)
}

export const supabase = createClient(supabaseUrl, supabaseKey, { global: { fetch: companyFetch } })
