import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, Bookmark, BriefcaseBusiness, ChevronDown, CircleUserRound, CloudSun, FileText,
  House, Info, LogOut, Menu, UserPlus, Moon, Plus, Search, Settings, Sun, UsersRound, Wallet, X } from 'lucide-react'
import { useAccount } from '../auth/useAccount'
import { useSocial } from '../social/useSocial'
import { notices } from '../social/data'
import { Avatar, Popup } from './UI'

const community = [['/', 'Лента', House], ['/authors', 'Авторы', UsersRound]]
const career = [['/vacancies', 'Вакансии', BriefcaseBusiness], ['/resumes', 'Резюме', FileText]]
const services = [['/weather', 'Погода', CloudSun], ['/currency', 'Курсы валют', Wallet], ['/about', 'О проекте', Info]]
const account = [['/profile', 'Мой профиль', CircleUserRound], ['/bookmarks', 'Закладки', Bookmark], ['/settings', 'Настройки', Settings]]
const mobile = [...community, ['/create', 'Создать пост', Plus], ...account.slice(0, 2).reverse()]

function MenuLinks({ items, close }) {
  return items.map(([to, label, Icon]) =>
    <NavLink key={to} to={to} onClick={close}><Icon size={18} />{label}</NavLink>)
}

function AccountActions({ close }) {
  const { logout } = useAccount()
  return <div className="account-actions">
    <Link to="/register" onClick={close}><UserPlus size={18} />Создать аккаунт</Link>
    <button className="danger" onClick={logout}><LogOut size={18} />Выйти</button>
  </div>
}

function Dropdown({ title, items, selected }) {
  return <Popup label={title} className={'nav-dropdown' + (selected ? ' current' : '')}
    trigger={<>{title}<ChevronDown size={15} /></>}>
    {close => <MenuLinks close={close} items={items} />}
  </Popup>
}

function Dock() {
  return <nav className="dock" aria-label="Быстрый доступ">
    {mobile.map(([to, label, Icon]) => <NavLink key={to} to={to} aria-label={label}>
      <Icon size={22} />{to !== '/create' && <span>{label === 'Мой профиль' ? 'Профиль' : label}</span>}
    </NavLink>)}
  </nav>
}

function SiteSearch() {
  const [params, setParams] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const ref = useRef(null)
  const [query, setQuery] = useState('')
  const value = pathname === '/' ? params.get('q') || '' : query

  useEffect(() => {
    function focusSearch(e) {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault()
        ref.current.focus()
        ref.current.select()
      }
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [])

  function change(q) {
    if (pathname !== '/') return setQuery(q)
    const next = new URLSearchParams(params)
    if (q) next.set('q', q)
    else next.delete('q')
    setParams(next, { replace: true })
    window.scrollTo(0, 0)
  }

  return <form className="site-search" role="search" onSubmit={event => {
    event.preventDefault()
    if (pathname !== '/') navigate('/?q=' + encodeURIComponent(value.trim()))
    ref.current.blur()
  }}>
    <Search />
    <input ref={ref} type="search" aria-label="Поиск по публикациям, авторам и темам" autoComplete="off"
      name="q" value={value} placeholder="Поиск по Слою" onChange={e => change(e.target.value)} />
    {value ? <button className="icon" type="button" aria-label="Очистить поиск" onClick={() => change('')}><X /></button>
      : <kbd aria-hidden="true">⌘ K</kbd>}
  </form>
}

export default function Header() {
  const { user, theme, seen, dispatch, posts, jobs } = useSocial()
  const dark = theme === 'dark'
  const { pathname } = useLocation()
  const count = posts.filter(p => p.action.bookmarked).length + jobs.length
  const toggle = <button className="icon theme-button" aria-label={dark ? 'Светлая тема' : 'Тёмная тема'}
    onClick={() => dispatch({ type: 'theme', value: dark ? 'light' : 'dark' })}>
    {dark ? <Sun /> : <Moon />}
  </button>

  return <>
    <header className="site-header">
      <div className="layout topbar">
        <Popup label="Главное меню" trigger={<Menu />} className="mobile-menu">
          {close => <>
            <MenuLinks close={close} items={[...career, ...services, ...account]} />
            <button onClick={() => { dispatch({ type: 'theme', value: dark ? 'light' : 'dark' }); close() }}>
              {dark ? <Sun /> : <Moon />}{dark ? 'Светлая тема' : 'Тёмная тема'}
            </button>
            <AccountActions close={close} />
          </>}
        </Popup>
        <Link to="/" className="logo" aria-label="Слой, главная"><img src="/favicon.svg" width="42" height="39" alt="" />Слой</Link>
        <nav className="site-nav" aria-label="Основная навигация">
          {community.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <Dropdown title="Карьера" items={career} selected={/resume|vacancies/.test(pathname)} />
          <Dropdown title="Ещё" items={services} selected={services.some(([to]) => to === pathname)} />
        </nav>
        <SiteSearch key={pathname} />
        <div className="tools">
          {toggle}
          <NavLink to="/bookmarks" className="icon saved" title="Закладки" aria-label={'Закладки, ' + count}>
            <Bookmark />{count > 0 && <span>{count}</span>}
          </NavLink>
          <Popup className="notifications" label="Уведомления" trigger={<><Bell />{!seen && <i />}</>}
            onOpen={() => !seen && dispatch({ type: 'read' })}>
            {close => <><b>Уведомления</b>{notices.map(n => <Link key={n.post} onClick={close} to={'/post/' + n.post}>{n.text}</Link>)}</>}
          </Popup>
          <Popup className="account" label="Меню профиля" trigger={<><Avatar person={user} size={39} /><ChevronDown size={15} /></>}>
            {close => <><b>{user.name}</b>
              <MenuLinks items={account} close={close} />
              <Link to="/create" onClick={close}><Plus />Создать пост</Link>
              <AccountActions close={close} /></>}
          </Popup>
        </div>
      </div>
    </header>
    <Dock />
  </>
}
