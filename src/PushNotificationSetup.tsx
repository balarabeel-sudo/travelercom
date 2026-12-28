import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './supabaseClient'
import { requestPushToken, listenForegroundMessages } from './firebaseMessaging'
import Icon from './Icons'

const COLORS = {
  primary: '#0EA5E9',
  card: '#FFFFFF',
  text: '#1A1A1A',
  textMuted: '#64748B',
  border: '#E2E8F0',
}

const DISMISS_KEY = 'tc_push_prompt_dismissed'
// After tapping "Not now" the prompt stays hidden for a few days, then asks again.
// Company accounts are asked again after a few hours, so they do not miss bookings.
const DISMISS_HOURS = 72
const COMPANY_DISMISS_HOURS = 6

function promptRecentlyDismissed(isCompany: boolean) {
  const stamp = Number(localStorage.getItem(DISMISS_KEY))
  // Old versions stored '1' - treat that as expired so those people get asked again.
  if (!Number.isFinite(stamp) || stamp < 1000) return false
  return Date.now() - stamp < (isCompany ? COMPANY_DISMISS_HOURS : DISMISS_HOURS) * 60 * 60 * 1000
}

// Links this device to whoever is signed in now (one phone can be used by several accounts).
async function saveToken(token: string) {
  const { error } = await supabase.rpc('register_push_token', { p_token: token, p_device: navigator.userAgent })
  if (error) console.error('Could not register this device for notifications:', error.message)
  return !error
}

function PushNotificationSetup() {
  const navigate = useNavigate()
  const [showPrompt, setShowPrompt] = useState(false)
  const [enabling, setEnabling] = useState(false)
  const [failed, setFailed] = useState(false)
  const [toast, setToast] = useState<{ title: string; body: string; actionUrl: string } | null>(null)
  const handledUserRef = useRef<string | null>(null)

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      if (!('Notification' in window)) return
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user
      if (cancelled) return
      if (!user) {
        setShowPrompt(false)
        return
      }

      // Only act once per signed-in user (sign-in events can fire again on tab focus).
      const alreadyHandled = handledUserRef.current === user.id
      handledUserRef.current = user.id

      if (Notification.permission === 'granted') {
        if (alreadyHandled) return
        // Already allowed: silently (re)register so the token stays fresh.
        const token = await requestPushToken()
        if (token) saveToken(token)
      } else if (Notification.permission === 'default' && !promptRecentlyDismissed(user.user_metadata?.account_type === 'company')) {
        setShowPrompt(true)
      }
    }
    init()

    // The app mounts this component before the person logs in, so also run again
    // right after login.
    const { data: authListener } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') {
        setTimeout(() => { init() }, 0)
      } else if (event === 'SIGNED_OUT') {
        handledUserRef.current = null
        setShowPrompt(false)
      }
    })

    listenForegroundMessages((title, body, actionUrl) => {
      setToast({ title, body, actionUrl })
      try { navigator.vibrate?.([200, 100, 200]) } catch { /* ignore */ }
      setTimeout(() => setToast(null), 8000)
    })

    return () => {
      cancelled = true
      authListener.subscription.unsubscribe()
    }
  }, [])

  const handleEnable = async () => {
    setEnabling(true)
    setFailed(false)
    const token = await requestPushToken()
    const saved = token ? await saveToken(token) : false
    setEnabling(false)
    if (saved) setShowPrompt(false)
    else setFailed(true)
  }

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()))
    setShowPrompt(false)
  }

  // Stored links still look like /#/page, so remove the old hash part.
  const openToast = () => {
    const url = toast?.actionUrl || ''
    setToast(null)
    if (url) navigate(url.replace(/^\/?#\//, '/'))
  }

  return (
    <>
      {showPrompt && (
        <div style={{
          position: 'fixed', left: '16px', right: '16px', bottom: '16px',
          background: COLORS.card, borderRadius: '14px', padding: '14px',
          boxShadow: '0 8px 28px rgba(0,0,0,0.18)', border: `1px solid ${COLORS.border}`,
          zIndex: 200, display: 'flex', gap: '10px', alignItems: 'flex-start',
        }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px', background: '#E0F2FE',
            display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
          }}>
            <Icon name="bell" size={17} color={COLORS.primary} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '12.5px', fontWeight: 700, color: COLORS.text }}>Turn on notifications</p>
            <p style={{ fontSize: '11.5px', color: failed ? '#dc2626' : COLORS.textMuted, marginTop: '2px' }}>
              {failed
                ? 'Notifications could not be turned on. Allow them in your browser or app settings, then try again.'
                : 'Turn on notifications to receive alerts from the app, such as bookings and updates.'}
            </p>
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              <button
                onClick={handleEnable}
                disabled={enabling}
                style={{
                  fontSize: '12px', fontWeight: 700, color: 'white', background: COLORS.primary,
                  border: 'none', borderRadius: '8px', padding: '7px 14px', cursor: 'pointer',
                }}>
                {enabling ? 'Turning on...' : 'Turn On'}
              </button>
              <button
                onClick={handleDismiss}
                style={{
                  fontSize: '12px', fontWeight: 600, color: COLORS.textMuted, background: 'transparent',
                  border: 'none', padding: '7px 6px', cursor: 'pointer',
                }}>
                Not now
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          onClick={openToast}
          style={{
            position: 'fixed', top: '16px', left: '16px', right: '16px',
            background: COLORS.card, borderRadius: '14px', padding: '12px 14px',
            boxShadow: '0 8px 28px rgba(0,0,0,0.18)', border: `1px solid ${COLORS.border}`,
            zIndex: 200, cursor: 'pointer',
          }}>
          <p style={{ fontSize: '12.5px', fontWeight: 700, color: COLORS.text }}>{toast.title}</p>
          {toast.body && <p style={{ fontSize: '11.5px', color: COLORS.textMuted, marginTop: '2px' }}>{toast.body}</p>}
        </div>
      )}
    </>
  )
}

export default PushNotificationSetup
