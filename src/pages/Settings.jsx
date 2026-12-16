import { useRef, useState } from 'react'
import { LogOut, Moon, Sun, UserPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAccount } from '../auth/useAccount'
import { demo, normalizeHandle, validateProfile } from '../auth/accounts'
import { useSocial } from '../social/useSocial'
import { readPhoto } from '../social/media'
import { Avatar } from '../components/UI'

export default function Settings() {
  const { logout } = useAccount()
  const { user, theme, dispatch } = useSocial()
  const [form, setForm] = useState(user)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const upload = useRef(null)
  function change(name, value) {
    setForm(prev => ({ ...prev, [name]: value }))
    setError('')
  }
  function save(e) {
    e.preventDefault()
    const handle = normalizeHandle(form.handle)
    try { validateProfile(form.name, handle) }
    catch (issue) { return setError(issue.message) }
    const next = { ...form, name: form.name.trim(), handle, bio: form.bio.trim() }
    if (dispatch({ type: 'profile', user: next }, 'Профиль обновлён')) setForm(next)
  }
  async function pick(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try { change('avatar', await readPhoto(file, 320)) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <>
    <h1>Настройки</h1>
    <section className="panel sheet">
      <h2>Аккаунт</h2>
      <p className="session-info">{user.id === demo
        ? 'Сейчас открыт демопрофиль. Его можно открыть без пароля. Создайте отдельный аккаунт для своих записей.'
        : 'Вы вошли как @' + user.handle + '. Аккаунт сохранён в этом браузере.'}</p>
      <div className="row">
        <Link className="button button-secondary" to="/register"><UserPlus />Создать аккаунт</Link>
        <button className="button button-danger" onClick={logout}><LogOut />Выйти</button>
      </div>
    </section>
    <form className="panel sheet" onSubmit={save}>
      <h2>Профиль</h2>
      <div className="row">
        <Avatar person={form} size={66} />
        <input ref={upload} type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={pick} />
        <button type="button" className="text-link" disabled={busy} onClick={() => upload.current.click()}>Загрузить фото</button>
        {form.avatar && <button type="button" className="danger" onClick={() => change('avatar', '')}>Убрать фото</button>}
      </div>
      <label>Имя<input value={form.name} name="name" autoComplete="name" maxLength={40} onChange={e => change('name', e.target.value)} required /></label>
      <label>Логин<input value={form.handle} name="handle" autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={30} onChange={e => change('handle', e.target.value)} required />
        {user.id !== demo && <small>После изменения используйте новый логин для входа.</small>}
      </label>
      <label>О себе<textarea value={form.bio} name="bio" rows={3} maxLength={240} onChange={e => change('bio', e.target.value)} /></label>
      {error && <p role="alert" className="danger">{error}</p>}
      <button className="button button-primary" disabled={busy}>Сохранить изменения</button>
    </form>
    <section className="panel sheet">
      <h2>Оформление</h2>
      <div className="row">{['light', 'dark'].map(value => <button key={value} aria-pressed={theme === value}
        className="button button-secondary" onClick={() => dispatch({ type: 'theme', value })}>
        {value === 'light' ? <><Sun /> Светлая</> : <><Moon /> Тёмная</>}
      </button>)}</div>
    </section>
  </>
}
