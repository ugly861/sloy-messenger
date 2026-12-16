import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SocialContext } from './useSocial'
import { change, feedItems, initialState, readState } from './model'
import { useAccount } from '../auth/useAccount'
import { AccountError, demo, keysFor, saveProfile } from '../auth/accounts'

function load(storageKey, profile) {
  const start = Date.now()
  try {
    return { data: readState(localStorage.getItem(storageKey), start, profile), temporary: false }
  } catch {
    return { data: initialState(start, profile), temporary: true }
  }
}

export default function SocialProvider({ children }) {
  const { profile, updateProfile } = useAccount()
  const storageKey = keysFor(profile.id).social
  const [session] = useState(() => load(storageKey, profile))
  const [state, setState] = useState(session.data)
  const [message, setMessage] = useState('')
  const [now, setNow] = useState(Date.now)
  const timer = useRef()
  const posts = useMemo(() => feedItems(state), [state])

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 60000)
    return () => { clearInterval(tick); clearTimeout(timer.current) }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', state.theme === 'dark' ? '#121417' : '#ffffff')
  }, [state.theme])

  const notify = useCallback(text => {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => setMessage(''), 3500)
  }, [])

  function dispatch(event, success) {
    const next = change(state, { ...event, now: Date.now() })
    if (!session.temporary) {
      try {
        if (event.type === 'profile') saveProfile(localStorage, next.user)
        if (profile.id === demo) {
          localStorage.setItem(storageKey, JSON.stringify(next))
        } else if (event.type !== 'profile') {
          localStorage.setItem(storageKey, JSON.stringify({ ...next, user: undefined }))
        }
      } catch (issue) {
        notify(issue instanceof AccountError ? issue.message : 'Не удалось сохранить. Освободите место в браузере или уменьшите число фото.')
        return false
      }
    }
    if (event.type === 'profile') updateProfile?.(next.user)
    setState(next)
    if (success) notify(success)
    return true
  }

  return <SocialContext.Provider value={{ ...state, posts, dispatch, now, notify }}>
    {session.temporary && <p className="warning" role="alert">Хранилище недоступно. Изменения в ленте сохранятся только до перезагрузки.</p>}
    {children}
    <div role="status" className="toast" aria-live="polite">{message}</div>
  </SocialContext.Provider>
}
