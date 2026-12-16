import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, ChartNoAxesColumn, ChevronDown, ImagePlus, PenLine } from 'lucide-react'
import { authors, topics } from '../social/data'
import { useSocial } from '../social/useSocial'
import { AuthorRow } from './UI'
import Flight from './Flight'

function Composer() {
  const navigate = useNavigate()
  const upload = useRef(null)
  return <section className="composer" aria-label="Новая публикация">
    <Flight />
    <h2>Есть идея?</h2>
    <div className="quick-actions">
      <Link to="/create" className="write-prompt"><PenLine size={18} />Создать пост</Link>
      <button title="Добавить фото" aria-label="Добавить фото" onClick={() => upload.current.click()}><ImagePlus size={20} /></button>
      <input type="file" ref={upload} hidden accept="image/jpeg,image/png,image/webp,image/avif" multiple
        onChange={event => {
          const files = Array.from(event.target.files)
          event.target.value = ''
          if (files.length) navigate('/create', { state: { files } })
        }} />
      <Link to="/create?poll=1" title="Создать опрос" aria-label="Создать опрос"><ChartNoAxesColumn size={21} /></Link>
    </div>
  </section>
}

export default function Discover() {
  const { following } = useSocial()
  const { pathname, search } = useLocation()
  const [all, setAll] = useState(false)
  const [people] = useState(() => [...authors].sort((a, b) =>
    Number(following.includes(a.id)) - Number(following.includes(b.id))))
  const topic = new URLSearchParams(search).get('topic')
  const editing = pathname === '/create' || pathname.startsWith('/edit/')
  return <aside className="discover">
    {!editing && <Composer />}
    {pathname !== '/authors' && <section className="rail">
      <div className="rail-title">
        <h2>Кого читать</h2>
        <Link to="/authors" aria-label="Все авторы">Все <ArrowUpRight size={17} /></Link>
      </div>
      {people.filter(person => pathname !== '/author/' + person.id).slice(0, 4)
        .map(person => <AuthorRow person={person} key={person.id} />)}
    </section>}
    <section className="rail">
      <h2>Темы</h2>
      <div className="topics">
        {topics.slice(0, all ? topics.length : 6).map(item =>
          <Link key={item} className={'topic' + (topic === item ? ' selected' : '')} to={'/?topic=' + encodeURIComponent(item)}>
            <span aria-hidden="true">#</span>{item}
          </Link>)}
        <button className="topic" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Свернуть' : 'Ещё ' + (topics.length - 6)}<ChevronDown size={15} />
        </button>
      </div>
    </section>
    <footer><Link to="/about">О проекте</Link><span>© Слой 2026</span></footer>
  </aside>
}
