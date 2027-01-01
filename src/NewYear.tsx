import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'

// New Year 2027 countdown banner and greeting popup.
// Midnight is Nigeria time (UTC+1). Everything disappears by itself after 7 January.
// Add ?ny=preview to any address to preview the popup.
const NEW_YEAR = Date.parse('2027-01-01T00:00:00+01:00')
const ENDS = Date.parse('2027-01-08T00:00:00+01:00')
const SEEN_KEY = 'tc-newyear-2027-seen'
const BANNER_PATHS = ['/', '/home']

const LOGO = '/icons/icon-192.png'
const SKY = 'linear-gradient(140deg, #1E0B45 0%, #3B1578 55%, #5B21B6 100%)'
const GOLD = '#F6C453'

// A flight route rising across the card: the one decorative element.
function Route() {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 140" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      <path d="M-10 132 C 90 128, 210 100, 338 22" fill="none" stroke={GOLD} strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" />
      <circle cx="338" cy="22" r="4" fill={GOLD} />
      <circle cx="338" cy="22" r="10" fill="none" stroke={GOLD} strokeOpacity="0.35" />
    </svg>
  )
}

function Brand({ size }: { size: number }) {
  return (
    <div style={{ width: size, height: size, flexShrink: 0, background: '#fff', borderRadius: size * 0.28, padding: 4, boxShadow: '0 8px 22px rgba(0,0,0,0.28)' }}>
      <img src={LOGO} alt="TravelerCom" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain', borderRadius: size * 0.22 }} />
    </div>
  )
}

function wasSeen(): boolean {
  try { return localStorage.getItem(SEEN_KEY) === '1' } catch { return false }
}

// Places the banner right after the home page's "Explore Nigeria With Confidence" card.
// Returns null when that card is not on screen, and the banner then stays at the top.
function useBannerSlot(pathname: string): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!BANNER_PATHS.includes(pathname)) return
    const holder = document.createElement('div')
    const place = () => {
      const title = Array.from(document.querySelectorAll('h2')).find((n) =>
        (n.textContent || '').replace(/\s/g, '').toLowerCase().includes('explorenigeriawithconfidence'))
      let anchor = title?.parentElement
      // Signed-in Home wraps the title in an extra layer: step out past the whole card section.
      // The guest home puts the title directly inside the card.
      if (anchor && !anchor.style.borderRadius) anchor = anchor.parentElement?.parentElement
      if (anchor && anchor.nextSibling !== holder) anchor.after(holder)
      setSlot(holder.isConnected ? holder : null)
    }
    place()
    // The home page can appear a moment later (splash screen, lazy loading).
    const timer = setInterval(place, 400)
    return () => {
      clearInterval(timer)
      holder.remove()
      setSlot(null)
    }
  }, [pathname])

  return slot
}

export default function NewYear() {
  const { pathname } = useLocation()
  const slot = useBannerSlot(pathname)
  const [now, setNow] = useState(Date.now())
  const [closed, setClosed] = useState(wasSeen)
  const [preview, setPreview] = useState(() => window.location.search.includes('ny=preview'))

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (now >= ENDS) return null

  const arrived = now >= NEW_YEAR
  const left = Math.max(0, Math.floor((NEW_YEAR - now) / 1000))
  const units = [
    { label: 'Days', value: Math.floor(left / 86400) },
    { label: 'Hours', value: Math.floor(left / 3600) % 24 },
    { label: 'Minutes', value: Math.floor(left / 60) % 60 },
    { label: 'Seconds', value: left % 60 },
  ].filter((u) => u.label !== 'Days' || u.value > 0)

  const close = () => {
    setPreview(false)
    if (!arrived) return
    setClosed(true)
    try { localStorage.setItem(SEEN_KEY, '1') } catch { /* ignore */ }
  }

  const banner = (
    <div style={{ position: 'relative', overflow: 'hidden', background: SKY, color: '#fff', padding: '20px 18px', margin: '0 16px 16px', borderRadius: 20 }}>
      <Route />
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14 }}>
        <Brand size={56} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.25 }}>
            {arrived ? <>Happy New Year <span style={{ color: GOLD }}>2027</span></> : 'Countdown to 2027'}
          </div>
          {arrived ? (
            <div style={{ fontSize: 13, lineHeight: 1.5, marginTop: 4, color: '#DDD6FE' }}>New journeys start with TravelerCom.</div>
          ) : (
            <div style={{ display: 'flex', gap: 12, marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>
              {units.map((u) => (
                <div key={u.label}>
                  <div style={{ fontSize: 20, fontWeight: 800 }}>{String(u.value).padStart(2, '0')}</div>
                  <div style={{ fontSize: 10, color: '#DDD6FE' }}>{u.label}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <>
      {BANNER_PATHS.includes(pathname) && (slot ? createPortal(banner, slot) : <div style={{ paddingTop: 10 }}>{banner}</div>)}

      {(preview || (arrived && !closed)) && (
        <div role="dialog" aria-modal="true" aria-label="Happy New Year 2027" style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(15,6,35,0.78)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22 }}>
          <div style={{ width: '100%', maxWidth: 360, maxHeight: '100%', overflowY: 'auto', background: '#fff', textAlign: 'center', borderRadius: 24, boxShadow: '0 24px 60px rgba(0,0,0,0.45)' }}>
            <div style={{ position: 'relative', overflow: 'hidden', background: SKY, color: '#fff', padding: '30px 20px 26px' }}>
              <Route />
              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <Brand size={76} />
                <div style={{ fontSize: 17, fontWeight: 600, marginTop: 18 }}>Happy New Year</div>
                <div style={{ fontSize: 76, fontWeight: 900, lineHeight: 1.05, letterSpacing: -2, color: GOLD }}>2027</div>
              </div>
            </div>
            <div style={{ padding: '20px 22px 22px' }}>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: '#475569', margin: '0 0 18px' }}>
                Thank you for being part of TravelerCom. We wish you a year of safe trips and good arrivals.
              </p>
              <button onClick={close} style={{ width: '100%', border: 'none', borderRadius: 12, padding: 14, background: '#4C1D95', color: '#fff', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                Start exploring
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
