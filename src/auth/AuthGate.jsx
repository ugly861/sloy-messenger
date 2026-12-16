import { startTransition, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AccountContext } from './useAccount'
import { restoreSession, setSession } from './accounts'
import AuthScreen from './AuthScreen'

function initialProfile() {
  try {
    return restoreSession(localStorage, sessionStorage)
  } catch {
    return null
  }
}

export default function AuthGate({ children }) {
  const [profile, setProfile] = useState(initialProfile)
  const navigate = useNavigate()
  const { pathname, search, state } = useLocation()
  const isAuth = pathname === '/login' || pathname === '/register'

  function enter(next) {
    // When session storage is disabled, stay signed in only until a reload.
    try { setSession(sessionStorage, next) } catch { /* Tab storage is optional. */ }
    setProfile(next)
    const target = state?.from
    navigate(typeof target === 'string' && /^\/(?![\\/])/.test(target) ? target : '/', { replace: true })
  }

  function logout() {
    try { setSession(sessionStorage, null) } catch { /* No persistent session. */ }
    // Switch route and account together so the next user does not inherit this URL.
    startTransition(() => {
      setProfile(null)
      navigate('/login', { replace: true })
    })
  }

  if (isAuth) return <AuthScreen key={pathname} registerMode={pathname === '/register'}
    enter={enter} signedIn={!!profile} />
  if (!profile) return <Navigate to="/login" replace state={{ from: pathname + search }} />

  return <AccountContext.Provider key={profile.id} value={{ profile, logout, updateProfile: setProfile }}>
    {children}
  </AccountContext.Provider>
}
