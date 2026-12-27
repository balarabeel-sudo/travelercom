import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import Icon from './Icons'

// Signed-out visitors get a read-only listing page instead of the booking page.
const DETAIL_PATH = /^\/(?:hotels|bus|train|flight|tour|event-center|vehicle-rentals|services\/[^/]+)\/([^/]+)$/
const C = { primary: '#0EA5E9', secondary: '#F97316', bg: '#F8FAFC', card: '#FFFFFF', text: '#1A1A1A', muted: '#64748B' }
const card = { background: C.card, borderRadius: '16px', padding: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', marginBottom: '12px' }

// The listing a guest wanted to book, so we can bring them back after they sign in.
const RETURN_KEY = 'tc-return'
const RETURN_LIMIT_MS = 30 * 60 * 1000

function rememberListing(path: string) {
  try { localStorage.setItem(RETURN_KEY, JSON.stringify({ path, at: Date.now() })) } catch { /* ignore */ }
}

// Reads the saved listing once and forgets it.
function takeListing(): string | null {
  try {
    const saved = JSON.parse(localStorage.getItem(RETURN_KEY) || 'null')
    localStorage.removeItem(RETURN_KEY)
    if (saved && DETAIL_PATH.test(saved.path) && Date.now() - saved.at < RETURN_LIMIT_MS) return saved.path
  } catch { /* ignore */ }
  return null
}

export default function GuestGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const id = pathname.match(DETAIL_PATH)?.[1]
  const [signedIn, setSignedIn] = useState<boolean | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(!!session))
    return () => listener.subscription.unsubscribe()
  }, [])

  // Login and sign-up both finish on /home: send personal accounts back to the listing.
  useEffect(() => {
    if (!signedIn || pathname !== '/home') return
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user?.user_metadata?.account_type === 'company') return
      const back = takeListing()
      if (back) navigate(back)
    })
  }, [signedIn, pathname, navigate])

  if (!id || signedIn) return <>{children}</>
  if (signedIn === null) return <div style={{ minHeight: '100vh', background: C.bg }} />
  return <GuestListing key={id} id={id} />
}

function GuestListing({ id }: { id: string }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [item, setItem] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('services')
      .select('title, description, origin, destination, departure_time, price, photo_url, amenities, company_id, companies(business_name)')
      .eq('id', id)
      .eq('status', 'active')
      .maybeSingle()
      .then(({ data }) => {
        setItem(data)
        setLoading(false)
      })
  }, [id])

  const goTo = (page: string) => {
    rememberListing(pathname)
    navigate(page)
  }

  if (loading || !item) {
    return <div style={{ padding: '60px 20px', textAlign: 'center', color: C.muted, fontSize: '14px' }}>{loading ? 'Loading...' : 'Listing not found.'}</div>
  }

  return (
    <div style={{ minHeight: '100vh', background: C.bg, maxWidth: '480px', margin: '0 auto', paddingBottom: '100px' }}>
      <div style={{ position: 'relative', height: '220px', background: `linear-gradient(135deg, ${C.secondary}, ${C.primary})` }}>
        {item.photo_url && <img src={item.photo_url} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        <div onClick={() => navigate(-1)} style={{ position: 'absolute', top: '16px', left: '16px', width: '34px', height: '34px', borderRadius: '50%', background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
          <Icon name="arrowLeft" size={18} color="white" />
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        <div style={card}>
          <p style={{ fontSize: '18px', fontWeight: 800, color: C.text, margin: 0 }}>{item.title}</p>
          <p onClick={() => navigate(`/company/${item.company_id}`)} style={{ fontSize: '13px', fontWeight: 700, color: C.primary, margin: '6px 0 0', cursor: 'pointer' }}>{item.companies?.business_name}</p>
          <p style={{ fontSize: '13px', color: C.muted, margin: '6px 0 0' }}>{item.origin ? `${item.origin} \u2192 ` : ''}{item.destination}</p>
          {item.departure_time && <p style={{ fontSize: '13px', color: C.muted, margin: '4px 0 0' }}>{new Date(item.departure_time).toLocaleString()}</p>}
        </div>
        {item.description && <div style={{ ...card, fontSize: '13.5px', lineHeight: 1.6, color: C.text }}>{item.description}</div>}
        {item.amenities?.length > 0 && <div style={{ ...card, fontSize: '13px', color: C.muted }}>{item.amenities.join(' \u00b7 ')}</div>}
        <p style={{ fontSize: '12.5px', color: C.muted, textAlign: 'center' }}>Sign up to choose your options and complete your booking.</p>
        <p onClick={() => goTo('/login')} style={{ fontSize: '12.5px', color: C.primary, fontWeight: 700, textAlign: 'center', marginTop: '8px', cursor: 'pointer' }}>Already have an account? Sign in</p>
      </div>

      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, maxWidth: '480px', margin: '0 auto', background: C.card, padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 -2px 10px rgba(0,0,0,0.06)' }}>
        <p style={{ fontSize: '17px', fontWeight: 800, color: C.primary, margin: 0 }}>\u20a6{Number(item.price).toLocaleString()}</p>
        <span onClick={() => goTo('/register?type=personal')} style={{ background: C.primary, color: 'white', fontWeight: 700, fontSize: '14px', borderRadius: '10px', padding: '12px 28px', cursor: 'pointer' }}>Book Now</span>
      </div>
    </div>
  )
}
