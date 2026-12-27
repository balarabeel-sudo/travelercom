import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import { Logo } from './AuthComponents'
import useIsDesktop from './useIsDesktop'
import GuestHome from './GuestHome'

// Wide-screen layout for the guest home. Colors stay the same; phones are not affected.
const GUEST_DESKTOP_CSS = `
@media (min-width: 900px) {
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
