import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import Icon from './Icons'

// Home page for signed-out visitors. Same colors and layout as the personal Home.
const C = { primary: '#0EA5E9', secondary: '#F97316', bg: '#F8FAFC', card: '#FFFFFF', text: '#1A1A1A', muted: '#64748B', border: '#E2E8F0' }
const SHADOW = '0 2px 10px rgba(0,0,0,0.06)'
const REGISTER = '/register?type=personal'

const SERVICES = [
  { icon: 'hotel', label: 'Hotels & Stays', path: '/hotels' },
  { icon: 'bus', label: 'Bus Stations', path: '/bus' },
  { icon: 'train', label: 'Railway', path: '/train' },
  { icon: 'plane', label: 'Domestic Flights', path: '/flights' },
  { icon: 'map', label: 'Tours & Attractions', path: '/tours' },
  { icon: 'tent', label: 'Event Centers', path: '/event-centers' },
]
// Shown only until there are real Tour / Event Center listings, as on the personal Home.
const CITIES: City[] = ['Lagos', 'Abuja', 'Kaduna', 'Kano', 'Port Harcourt'].map((city) => ({ city, photo: null, rating: 0, count: 0 }))
const SECTIONS = [
  { category: 'hotel', title: 'Recommended Hotels', list: '/hotels', detail: '/hotels', icon: 'hotel' },
  { category: 'bus', title: 'Popular Bus Routes', list: '/bus', detail: '/bus', icon: 'bus' },
  { category: 'flight', title: 'Domestic Flights', list: '/flights', detail: '/flight', icon: 'plane' },
]
const NAV = [
  { icon: 'home', label: 'Home', path: '' },
  { icon: 'car', label: 'Vehicles', path: '/vehicle-rentals' },
  { icon: 'ticket', label: 'Bookings', path: REGISTER },
  { icon: 'user', label: 'Account', path: REGISTER },
]

type City = { city: string; photo: string | null; rating: number; count: number }
type Row = { id: string; title: string; category: string; origin: string | null; destination: string | null; price: number; photo_url: string | null }

// Top cities from the newest tour and event center listings (same rule as Home.tsx).
async function loadCities(): Promise<City[]> {
  const { data: svcs } = await supabase
    .from('services')
    .select('id, destination, photo_url')
    .in('category', ['tour', 'event_center'])
    .eq('status', 'active')
    .not('destination', 'is', null)
    .order('created_at', { ascending: false })
    .limit(40)
  if (!svcs || svcs.length === 0) return []

  const { data: reviews } = await supabase.from('reviews').select('service_id, rating').in('service_id', svcs.map((s) => s.id))
  const byCity: Record<string, City> = {}
  for (const s of svcs) {
    const city = (s.destination || '').trim()
    if (!city) continue
    const own = (reviews || []).filter((r) => r.service_id === s.id && r.rating != null)
    const count = own.length
    const rating = count ? own.reduce((sum, r) => sum + Number(r.rating), 0) / count : 0
    const current = byCity[city]
    if (!current || rating > current.rating || (rating === current.rating && count > current.count)) {
      byCity[city] = { city, photo: s.photo_url, rating, count }
    }
  }
  return Object.values(byCity)
    .sort((a, b) => (b.count > 0 ? b.rating : -1) - (a.count > 0 ? a.rating : -1) || b.count - a.count)
    .slice(0, 5)
}

const h3 = { fontSize: '16px', fontWeight: 800, color: C.text, margin: '0 0 12px' }
const pill = { fontSize: '12.5px', fontWeight: 700, borderRadius: '9px', padding: '8px 13px', cursor: 'pointer', border: `1.5px solid ${C.primary}` }

export default function GuestHome() {
  const navigate = useNavigate()
  const [rows, setRows] = useState<Row[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCities().then(setCities).catch(() => undefined)
    Promise.all(SECTIONS.map((s) => supabase
      .from('services')
      .select('id, title, category, origin, destination, price, photo_url')
      .eq('category', s.category)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(6)))
      .then((res) => setRows(res.flatMap((r) => (r.data || []) as Row[])))
      .catch(() => undefined)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div style={{ minHeight: '100vh', background: C.bg, maxWidth: '480px', margin: '0 auto', paddingBottom: '90px' }}>
      <div style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: C.card, position: 'sticky', top: 0, zIndex: 10, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
        <h1 style={{ fontSize: '19px', fontWeight: 800, color: C.primary, letterSpacing: '0.5px', margin: 0 }}>
          TRAVELER<span style={{ color: C.secondary }}>.COM</span>
        </h1>
        <div style={{ display: 'flex', gap: '8px' }}>
          <span onClick={() => navigate('/login')} style={{ ...pill, color: C.primary }}>Sign in</span>
          <span onClick={() => navigate('/account-type')} style={{ ...pill, color: 'white', background: C.primary }}>Sign up</span>
        </div>
      </div>

      <div style={{ margin: '16px', borderRadius: '20px', padding: '24px 20px', aspectRatio: '7 / 3', background: 'linear-gradient(135deg, #0EA5E9, #0369a1)', color: 'white', boxShadow: '0 8px 24px rgba(14,165,233,0.25)' }}>
        <h2 style={{ fontSize: '21px', fontWeight: 800, lineHeight: 1.3, margin: '0 0 6px' }}>Explore Nigeria With Confidence</h2>
        <p style={{ fontSize: '13px', opacity: 0.9, margin: 0 }}>Hotels, Transport, Flights & Tours in One Platform</p>
      </div>

      <div style={{ padding: '4px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h3 style={h3}>Our Services</h3>
          <span onClick={() => navigate('/search')} style={{ fontSize: '12.5px', color: C.primary, fontWeight: 700, cursor: 'pointer' }}>View all</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '24px' }}>
          {SERVICES.map((s) => (
            <div key={s.path} onClick={() => navigate(s.path)} style={{ background: C.card, borderRadius: '14px', padding: '12px 8px', cursor: 'pointer', border: `1px solid ${C.border}`, textAlign: 'center' }}>
              <div style={{ width: '36px', height: '36px', background: C.bg, borderRadius: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 6px' }}>
                <Icon name={s.icon} size={18} color={C.primary} />
              </div>
              <p style={{ fontSize: '11px', fontWeight: 700, color: C.text, lineHeight: 1.2, margin: 0 }}>{s.label}</p>
            </div>
          ))}
        </div>

        <h3 style={h3}>Featured Destinations</h3>
        <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', marginBottom: '24px', paddingBottom: '4px' }}>
          {(cities.length ? cities : CITIES).map((d) => (
            <div key={d.city} onClick={() => navigate(`/search?city=${d.city}`)} style={{ minWidth: '140px', flexShrink: 0, borderRadius: '16px', overflow: 'hidden', background: C.card, boxShadow: SHADOW, cursor: 'pointer' }}>
              <div style={{ height: '85px', background: `linear-gradient(135deg, #0369a1, ${C.primary})`, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {d.photo ? <img src={d.photo} alt={d.city} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name="mapPin" size={32} color="white" />}
              </div>
              <div style={{ padding: '10px' }}>
                <p style={{ fontSize: '13px', fontWeight: 700, color: C.text, margin: '0 0 2px' }}>{d.city}</p>
                <p style={{ fontSize: '11px', fontWeight: 600, color: d.count > 0 ? C.muted : C.primary, margin: 0 }}>
                  {d.count > 0 ? `★ ${d.rating.toFixed(1)} · ${d.count} reviews` : 'Explore ›'}
                </p>
              </div>
            </div>
          ))}
        </div>

        {SECTIONS.map((s) => {
          const items = rows.filter((r) => r.category === s.category)
          return (
            <div key={s.category} style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h3 style={h3}>{s.title}</h3>
                <span onClick={() => navigate(s.list)} style={{ fontSize: '12px', color: C.primary, fontWeight: 700, cursor: 'pointer' }}>See all</span>
              </div>
              {items.length === 0 ? (
                <div style={{ background: C.card, borderRadius: '16px', padding: '20px', textAlign: 'center', fontSize: '13px', color: C.muted, boxShadow: SHADOW }}>
                  {loading ? 'Loading...' : 'Nothing available yet'}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '4px' }}>
                  {items.map((r) => (
                    <div key={r.id} onClick={() => navigate(`${s.detail}/${r.id}`)} style={{ width: '140px', flexShrink: 0, background: C.card, borderRadius: '16px', overflow: 'hidden', boxShadow: SHADOW, cursor: 'pointer' }}>
                      <div style={{ height: '85px', background: `linear-gradient(135deg, ${C.secondary}, ${C.primary})`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {r.photo_url ? <img src={r.photo_url} alt={r.title} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Icon name={s.icon} size={28} color="white" />}
                      </div>
                      <div style={{ padding: '10px' }}>
                        <p style={{ fontSize: '12.5px', fontWeight: 700, color: C.text, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {s.category === 'hotel' ? r.title : r.origin ? `${r.origin} → ${r.destination}` : r.destination}
                        </p>
                        <p style={{ fontSize: '13px', fontWeight: 800, color: C.primary, margin: '4px 0 0' }}>₦{Number(r.price).toLocaleString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, maxWidth: '480px', margin: '0 auto', background: C.card, borderTop: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-around', padding: '10px 0 14px' }}>
        {NAV.map((n) => (
          <div key={n.label} onClick={() => n.path && navigate(n.path)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', cursor: 'pointer' }}>
            <Icon name={n.icon} size={20} color={n.path ? C.muted : C.primary} />
            <span style={{ fontSize: '10.5px', fontWeight: n.path ? 500 : 700, color: n.path ? C.muted : C.primary }}>{n.label}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
