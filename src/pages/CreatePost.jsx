import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChartNoAxesColumn, ImagePlus, Plus, X } from 'lucide-react'
import { useSocial } from '../social/useSocial'
import { keysFor } from '../auth/accounts'
import { topics } from '../social/data'
import { photo, readPhoto } from '../social/media'
import { Avatar } from '../components/UI'

const blank = { title: '', text: '', topic: 'Личный блог', photos: [], poll: null }

function validate(form) {
  if (!form.title.trim() || !form.text.trim()) return 'Заполните заголовок и текст поста.'
  if (form.poll) {
    const choices = form.poll.map(item => item.trim().toLowerCase())
    if (choices.includes('') || new Set(choices).size !== choices.length) return 'Укажите разные варианты ответа без пустых строк.'
  }
  return ''
}

export default function CreatePost() {
  const { id } = useParams()
  const { posts, user, dispatch, notify } = useSocial()
  const draftKey = keysFor(user.id).draft
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const existing = posts.find(p => p.id === id && p.authorId === user.id)
  const [form, setForm] = useState(() => {
    if (existing) return { ...blank, ...existing }
    let draft
    try { draft = JSON.parse(sessionStorage.getItem(draftKey)) } catch { /* Optional storage */ }
    const start = { ...blank, ...draft }
    if (params.get('poll') && !start.poll) start.poll = ['', '']
    return start
  })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const fileInput = useRef(null)
  const initialFiles = useRef(location.state?.files)

  useEffect(() => {
    if (!id) {
      try {
        sessionStorage.setItem(draftKey, JSON.stringify(form))
      } catch {
        notify('Черновик не сохранился. Если уйти со страницы, изменения пропадут.')
      }
    }
  }, [form, id, notify, draftKey])

  async function addFiles(files) {
    if (!files.length) return
    setBusy(true)
    setError('')
    try {
      const photos = await Promise.all(files.map(file => readPhoto(file)))
      setForm(prev => ({ ...prev, photos: [...prev.photos, ...photos].slice(0, 4) }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!initialFiles.current) return
    const files = initialFiles.current
    initialFiles.current = null
    navigate('/create', { replace: true, state: null })
    if (form.photos.length + files.length > 4) setError('К посту можно прикрепить до четырёх фотографий.')
    else addFiles(files)
  }, [navigate, form.photos.length])

  if (id && !existing) return <Navigate to="/profile" replace />
  function change(field, value) {
    setForm(prev => ({ ...prev, [field]: value }))
    setError('')
  }

  function save(event) {
    event.preventDefault()
    const issue = validate(form)
    if (issue) return setError(issue)
    const post = {
      title: form.title.trim(), text: form.text.trim(), topic: form.topic,
      photos: form.photos, poll: form.poll?.map(item => item.trim()) ?? null,
    }
    const postId = id || crypto.randomUUID()
    if (!dispatch({ type: id ? 'edit' : 'create', id: postId, post }, id ? 'Изменения сохранены' : 'Пост опубликован')) return
    if (!id) {
      try { sessionStorage.removeItem(draftKey) } catch { /* Optional storage */ }
    }
    navigate(id ? '/post/' + id : '/', { replace: true })
  }

  return <section className="editor">
    <h1>{id ? 'Редактировать пост' : 'Новый пост'}</h1>
    <form className="panel sheet" onSubmit={save}>
      <div className="person">
        <div className="byline"><Avatar person={user} /><b>{user.name}</b></div>
        <select name="topic" aria-label="Тема публикации" value={form.topic} onChange={e => change('topic', e.target.value)}>
          {topics.map(topic => <option key={topic}>{topic}</option>)}
        </select>
      </div>
      <label>Заголовок<input name="title" autoComplete="off" maxLength="140" placeholder="О чём ваш пост?"
        value={form.title} onChange={e => change('title', e.target.value)} required /></label>
      <label>Текст<textarea name="text" rows={6} maxLength="6000" placeholder="Поделитесь мыслями или задайте вопрос…"
        value={form.text} onChange={e => change('text', e.target.value)} required /></label>
      {!!form.photos.length && <div className="thumbnails">{form.photos.map((src, i) =>
        <div key={i}><img alt={'Фото ' + (i + 1)} src={photo(src)} width="110" height="90" />
          <button type="button" className="icon" aria-label={'Убрать фото ' + (i + 1)}
            onClick={() => change('photos', form.photos.filter((_, n) => n !== i))}><X size={15} /></button>
        </div>)}</div>}
      {form.poll && <fieldset className="poll-editor">
        <legend>Варианты ответа</legend>
        {form.poll.map((item, i) => <div key={i}>
          <input name={'choice' + i} aria-label={'Вариант ' + (i + 1)} placeholder={'Вариант ' + (i + 1)}
            value={item} readOnly={!!id} maxLength={70} required autoComplete="off"
            onChange={e => change('poll', form.poll.map((value, j) => j === i ? e.target.value : value))} />
          {!id && form.poll.length > 2 && <button className="icon" type="button" aria-label="Убрать вариант"
            onClick={() => change('poll', form.poll.filter((_, j) => j !== i))}><X size={18} /></button>}
        </div>)}
        {!id && form.poll.length < 5 && <button type="button" className="text-link" onClick={() => change('poll', [...form.poll, ''])}>
          <Plus size={16} />Добавить вариант</button>}
        {id && <small>После публикации варианты ответа изменить нельзя.</small>}
      </fieldset>}
      <input type="file" ref={fileInput} hidden multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={e => {
        const files = Array.from(e.target.files)
        e.target.value = ''
        if (form.photos.length + files.length > 4) return setError('Можно добавить не более четырёх фотографий.')
        addFiles(files)
      }} />
      <div className="row">
        <button type="button" className="button button-secondary" disabled={busy || form.photos.length >= 4}
          onClick={() => fileInput.current.click()}><ImagePlus />{busy ? 'Загрузка…' : 'Фото'}</button>
        {!id && <button type="button" className="button button-secondary" onClick={() => change('poll', form.poll ? null : ['', ''])}>
          <ChartNoAxesColumn />{form.poll ? 'Убрать опрос' : 'Опрос'}</button>}
        <small>{form.text.length} / 6000</small>
      </div>
      {error && <p role="alert" className="danger">{error}</p>}
      <div className="row editor-bottom">
        <button className="button button-primary" disabled={busy}>{id ? 'Сохранить' : 'Опубликовать'}</button>
        <Link to={id ? '/post/' + id : '/'} className="text-link">{id ? 'Отмена' : 'К ленте'}</Link>
        {!id && <button type="button" className="danger" onClick={() => {
          if (window.confirm('Очистить черновик поста?')) { setForm(blank); setError('') }
        }}>Очистить</button>}
      </div>
    </form>
  </section>
}
