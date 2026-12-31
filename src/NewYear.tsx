import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'

// New Year 2027 countdown banner and greeting popup.
// Midnight is Nigeria time (UTC+1). Everything disappears by itself after 7 January.
// Add ?ny=preview to any address to preview the popup before midnight.
const NEW_YEAR = Date.parse('2027-01-01T00:00:00+01:00')
const ENDS = Date.parse('2027-01-08T00:00:00+01:00')
const SEEN_KEY = 'tc-newyear-2027-seen'
const BANNER_PATHS = ['/', '/home']

const BURSTS = [
  { x: 14, y: 30, color: '#FBBF24', delay: 0 },
  { x: 86, y: 24, color: '#38BDF8', delay: 0.7 },
  { x: 74, y: 76, color: '#F472B6', delay: 1.3 },
]

function Fireworks() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {BURSTS.map((b) => (
        <span key={b.x} style={{ position: 'absolute', left: `${b.x}%`, top: `${b.y}%` }}>
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} style={{ position: 'absolute', transform: `rotate(${i * 30}deg)` }}>
              <span className="tc-ny-spark" style={{ background: b.color, animationDelay: `${b.delay}s` }} />
            </span>
          ))}
        </span>
      ))}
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

  const sky = 'linear-gradient(160deg, #0F172A 0%, #1E1B4B 60%, #312E81 100%)'

  const banner = (
    <div style={{ position: 'relative', overflow: 'hidden', background: sky, color: '#fff', textAlign: 'center', padding: '18px 12px', margin: '0 16px 16px', borderRadius: '20px' }}>
      <Fireworks />
      <div style={{ position: 'relative' }}>
        <div style={{ fontSize: '18px', fontWeight: 800, color: '#FDE68A' }}>
          {arrived ? 'Happy New Year 2027' : 'Countdown to 2027'}
        </div>
        {arrived ? (
          <div style={{ fontSize: '13px', marginTop: '6px' }}>Here's to new journeys with TravelerCom.</div>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '10px' }}>
            {units.map((u) => (
              <div key={u.label} style={{ minWidth: '62px', background: 'rgba(255,255,255,0.12)', borderRadius: '10px', padding: '8px 4px' }}>
                <div style={{ fontSize: '22px', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{String(u.value).padStart(2, '0')}</div>
                <div style={{ fontSize: '10px', opacity: 0.8 }}>{u.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <style>{`
        .tc-ny-spark { display: block; width: 3px; height: 9px; border-radius: 3px; opacity: 0; animation: tc-ny-burst 2.2s ease-out infinite; }
        @keyframes tc-ny-burst { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateY(-38px); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .tc-ny-spark { animation: none; opacity: 0.6; transform: translateY(-22px); } }
      `}</style>

      {BANNER_PATHS.includes(pathname) && (slot ? createPortal(banner, slot) : <div style={{ paddingTop: '10px' }}>{banner}</div>)}

      {(preview || (arrived && !closed)) && (
        <div role="dialog" aria-modal="true" aria-label="Happy New Year 2027" style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(2,6,23,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '22px' }}>
          <div style={{ position: 'relative', overflow: 'hidden', width: '100%', maxWidth: '360px', background: sky, color: '#fff', textAlign: 'center', borderRadius: '24px', border: '1px solid rgba(253,230,138,0.45)', padding: '56px 22px 24px' }}>
            <Fireworks />
            <div style={{ position: 'relative' }}>
              <div style={{ fontSize: '17px', fontWeight: 700 }}>Happy New Year</div>
              <div style={{ fontSize: '82px', fontWeight: 900, lineHeight: 1.1, color: '#FBBF24' }}>2027</div>
              <p style={{ fontSize: '14px', lineHeight: 1.6, margin: '12px 0 24px' }}>
                Thank you for being part of TravelerCom. May your new year be full of safe trips and good arrivals.
              </p>
              <button onClick={close} style={{ width: '100%', border: 'none', borderRadius: '12px', padding: '14px', background: '#FBBF24', color: '#0F172A', fontSize: '14px', fontWeight: 800, cursor: 'pointer' }}>
                Start exploring
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
