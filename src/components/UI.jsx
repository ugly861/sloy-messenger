import { useEffect, useRef, useState } from 'react'
import { Check, Plus, Telescope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useSocial } from '../social/useSocial'
import { photo } from '../social/media'

export function Avatar({ person, size = 42 }) {
  return <span className="avatar" style={{ width: size, height: size }} aria-hidden="true">
    {person.avatar ? <img alt="" width={size} height={size} src={photo(person.avatar)} /> : person.name[0]}
  </span>
}

export function Follow({ person, compact = false }) {
  const { following, dispatch } = useSocial()
  const active = following.includes(person.id)
  const label = (active ? 'Отписаться от ' : 'Подписаться на ') + person.name
  return <button type="button" className={compact ? 'follow' : 'button button-primary'} title={label}
    aria-label={label} aria-pressed={active} onClick={() => dispatch({ type: 'follow', id: person.id })}>
    {active ? <Check /> : <Plus />}
    {!compact && (active ? 'Вы подписаны' : 'Подписаться')}
  </button>
}

export function AuthorRow({ person }) {
  return <div className="person">
    <Link to={'/author/' + person.id}>
      <Avatar person={person} size={40} />
      <span className="stack"><b>{person.name}</b><small>{person.bio}</small></span>
    </Link>
    <Follow person={person} compact />
  </div>
}

export function Popup({ trigger, label, children, className = '', onOpen }) {
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)
  const button = useRef(null)
  useEffect(() => {
    if (!open) return
    const outside = event => {
      if (!wrapper.current?.contains(event.target)) setOpen(false)
    }
    const escape = event => {
      if (event.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  return <div className={'popup ' + className} ref={wrapper}>
    <button className="popup-trigger" ref={button} aria-label={label} title={label} aria-expanded={open}
      onClick={() => { if (!open) onOpen?.(); setOpen(!open) }}>{trigger}</button>
    {open && <div className="pop-body panel">{children(() => setOpen(false))}</div>}
  </div>
}

export function Empty({ title, text, children }) {
  return <section className="empty-panel panel">
    <Telescope size={36} />
    <h2>{title}</h2>
    <p>{text}</p>
    {children}
  </section>
}
