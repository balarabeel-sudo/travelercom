import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import { Logo } from './AuthComponents'
import useIsDesktop from './useIsDesktop'
import GuestHome from './GuestHome'

// Wide-screen layout for the guest home. Colors stay the same; phones are not affected.
const GUEST_DESKTOP_CSS = `
@media (min-width: 900px) {
  /* 100vh can be taller than the visible screen on phones in desktop mode,
     which left the bottom of the page unreachable and a large empty gap. */
  .tc-app-shell { min-height: 0 !important; }
  .guest-wide > div { min-height: 0 !important; }
  .guest-wide > section > div { max-width: 1108px !important; }
  .guest-wide > div, .guest-wide > div > div:last-child { max-width: 1140px !important; }
  .guest-wide > div > div:nth-child(2) { aspect-ratio: auto !important; padding: 56px 40px !important; }
  .guest-wide > div > div:nth-child(2) h2 { font-size: 34px !important; }
  .guest-wide > div > div:nth-child(2) p { font-size: 17px !important; }
  .guest-wide > div > div:nth-child(3) > div:nth-child(2) { grid-template-columns: repeat(6, 1fr) !important; }
  .guest-wide > div > div:nth-child(3) > div:nth-child(4) > div { min-width: 212px !important; }
  .guest-wide > div > div:nth-child(3) > div:nth-child(n+5) > div:last-child > div { width: 212px !important; }
  .guest-wide > div > div:nth-child(3) > div:nth-child(4) > div > div:first-child,
  .guest-wide > div > div:nth-child(3) > div:nth-child(n+5) > div:last-child > div > div:first-child { height: 135px !important; }
}
`

// Invitation for businesses, shown at the bottom of the guest home.
function BusinessSection() {
  const navigate = useNavigate()
  const button = { display: 'block', textAlign: 'center' as const, borderRadius: '10px', padding: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', textDecoration: 'none' }

  return (
    <section style={{ background: '#F8FAFC', marginTop: '-80px', padding: '0 16px 100px' }}>
      <div style={{ maxWidth: '448px', margin: '0 auto', background: 'linear-gradient(135deg, #F97316, #ea580c)', borderRadius: '20px', padding: '22px 20px', color: 'white' }}>
        <p style={{ fontSize: '18px', fontWeight: 800, margin: '0 0 6px' }}>Own a travel business?</p>
        <p style={{ fontSize: '13px', lineHeight: 1.5, margin: '0 0 16px', opacity: 0.95 }}>
          List your hotel, transport, tour, event center or rental vehicles on TravelerCom.
        </p>
        <span onClick={() => navigate('/register?type=company')} style={{ ...button, background: 'white', color: '#ea580c', marginBottom: '10px' }}>
          Register your company
        </span>
        <a href="/demo-company.html" style={{ ...button, border: '1.5px solid white', color: 'white' }}>
          See a demo company page
        </a>
        <p onClick={() => navigate('/login')} style={{ fontSize: '12px', textAlign: 'center', margin: '12px 0 0', cursor: 'pointer', textDecoration: 'underline' }}>
          Already registered? Company sign in
        </p>
      </div>
    </section>
  )
}

function SplashScreen() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const [isGuest, setIsGuest] = useState(false)

  useEffect(() => {
    let cancelled = false

    // Keep the splash visible only briefly, and in parallel check whether the user
    // is still signed in. A saved session goes straight to Home; guests see the guest home.
    const minimumDelay = new Promise((resolve) => setTimeout(resolve, 900))
    const sessionCheck = supabase.auth
      .getSession()
      .then(({ data }) => data.session)
      .catch(() => null)

    Promise.all([minimumDelay, sessionCheck]).then(([, session]) => {
      if (cancelled) return
      if (session) navigate('/home', { replace: true })
      else setIsGuest(true)
    })

    return () => {
      cancelled = true
    }
  }, [navigate])

  if (isGuest) {
    return (
      <div className="guest-wide">
        <style>{GUEST_DESKTOP_CSS}</style>
        <GuestHome />
        <BusinessSection />
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 50% 35%, #38bdf8 0%, #0ea5e9 35%, #0369a1 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      <style>{`
        @keyframes breathe {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 0px rgba(255,255,255,0)); }
          50% { transform: scale(1.08); filter: drop-shadow(0 0 22px rgba(255,255,255,0.45)); }
        }
        @keyframes enter {
          from { opacity: 0; transform: scale(0.75); }
          to { opacity: 1; transform: scale(1); }
        }
        .splash-logo {
          animation: enter 0.5s ease-out both, breathe 1.8s ease-in-out 0.5s infinite;
        }
      `}</style>

      <div style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        width: isDesktop ? '340px' : '260px',
        height: isDesktop ? '340px' : '260px',
        transform: 'translate(-50%, -50%)',
        background: 'radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0.12) 45%, rgba(255,255,255,0) 72%)',
        borderRadius: '50%',
        pointerEvents: 'none',
      }} />

      <div className="splash-logo">
        <Logo size={isDesktop ? 160 : 130} />
      </div>
    </div>
  )
}

export default SplashScreen
