import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Monitor, UsersRound } from 'lucide-react'
import { me } from '../social/data'
import { accountErrorText, login, register } from './accounts'
import './auth.css'

function PasswordField({ confirm = false, registerMode }) {
  const [visible, setVisible] = useState(false)
  const label = confirm ? 'Повторите пароль' : 'Пароль'
  const id = confirm ? 'confirm' : 'password'
  return <div className="password-field">
    <label htmlFor={id}>{label}</label>
    <div>
      <input id={id} type={visible ? 'text' : 'password'} name={id} required maxLength={128}
        autoComplete={registerMode ? 'new-password' : 'current-password'}
        placeholder={confirm ? 'Введите пароль ещё раз' : registerMode ? 'Минимум 8 символов' : 'Введите пароль'} />
      <button type="button" className="icon" aria-label={(visible ? 'Скрыть' : 'Показать') + (confirm ? ' повтор пароля' : ' пароль')}
        aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff /> : <Eye />}
      </button>
    </div>
  </div>
}

export default function AuthScreen({ registerMode, enter, signedIn }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const formRef = useRef(null)
  const { state } = useLocation()
  const heading = registerMode ? 'Новый аккаунт' : 'Вход в Слой'
  useEffect(() => {
    document.title = registerMode ? 'Регистрация — Слой' : 'Вход — Слой'
    window.scrollTo(0, 0)
  }, [registerMode])

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    const values = Object.fromEntries(new FormData(event.currentTarget))
    setError('')
    setPending(true)
    try {
      const account = registerMode
        ? await register(localStorage, values)
        : await login(localStorage, values.handle, values.password)
      if (formRef.current) enter(account)
    } catch (issue) {
      setError(accountErrorText(issue))
      setPending(false)
    }
  }

  return <main className="auth-page">
    <section className="auth-panel" aria-labelledby="access-heading">
      <h1 id="access-heading">{heading}</h1>
      <p className="auth-switch">
        {registerMode ? 'Уже есть аккаунт? ' : 'Нет аккаунта? '}
        <Link className="text-link" state={state} replace to={registerMode ? '/login' : '/register'}>
          {registerMode ? 'Войти' : 'Создать аккаунт'}
        </Link>
      </p>
      <form ref={formRef} method="post" onSubmit={submit} onInput={() => setError('')} aria-busy={pending}>
        {registerMode && <label>Имя
          <input name="name" autoComplete="name" placeholder="Как вас зовут?" required maxLength={40} />
        </label>}
        <label>Логин
          <input name="handle" autoComplete="username" autoCapitalize="none" spellCheck={false} required
            maxLength={31} placeholder={registerMode ? 'Например, alex.design' : 'Введите логин'} />
        </label>
        <PasswordField registerMode={registerMode} />
        {registerMode && <PasswordField confirm registerMode />}
        {error && <p className="auth-error danger" role="alert">{error}</p>}
        <button className="button button-primary" disabled={pending}>
          {pending ? 'Подождите…' : registerMode ? 'Создать аккаунт' : 'Войти'}<ArrowRight />
        </button>
      </form>
      {signedIn ? <Link to="/" className="button button-secondary" replace>Вернуться в ленту</Link>
        : <button className="button button-secondary" disabled={pending} onClick={() => enter(me)}>
          <UsersRound />Открыть демопрофиль
        </button>}
      <p className="auth-hint"><Monitor size={17} />Аккаунт и публикации сохраняются только в этом браузере.</p>
    </section>
  </main>
}
