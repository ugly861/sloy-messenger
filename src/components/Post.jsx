import { useState } from 'react'
import { Link, useHref, useLocation, useNavigate } from 'react-router-dom'
import { BadgeCheck, Bookmark, Camera, Check, Ellipsis, Globe2, Heart, Link2, MessageCircle, Pencil, Repeat2,
  Send, Share, Trash2, UserMinus, UserPlus } from 'lucide-react'
import { useSocial } from '../social/useSocial'
import { formatTime } from '../social/model'
import { Avatar, Popup } from './UI'
import Gallery from './Gallery'

function Time({ value }) {
  const { now } = useSocial()
  const date = new Date(value)
  return <time dateTime={date.toISOString()} title={date.toLocaleString('ru-RU')}>{formatTime(value, now)}</time>
}

function Poll({ post }) {
  const { dispatch } = useSocial()
  const { vote } = post.action
  const counts = post.poll.map((_, i) => (post.votes?.[i] || 0) + Number(i === vote))
  const total = counts.reduce((a, b) => a + b, 0)
  return <div className="poll" role="group" aria-label="Голосование">
    {post.poll.map((option, i) => {
      const percent = total ? Math.round(counts[i] / total * 100) : 0
      return <button key={i} style={{ '--percent': (vote == null ? 0 : percent) + '%' }}
        aria-pressed={i === vote} onClick={() => dispatch({ type: 'vote', id: post.id, choice: i })}>
        {i === vote && <Check size={17} />}{option}{vote != null && <b>{percent}%</b>}
      </button>
    })}
    <small aria-live="polite">Всего голосов — {total}{vote != null && ' · Нажмите ещё раз, чтобы отменить выбор'}</small>
  </div>
}

function Comments({ post }) {
  const [draft, setDraft] = useState('')
  const { dispatch, user } = useSocial()

  function submit(e) {
    e.preventDefault()
    if (draft.trim() && dispatch({ type: 'comment', id: post.id, text: draft, commentId: crypto.randomUUID() })) setDraft('')
  }

  return <section className="comments" aria-label="Комментарии">
    {post.comments.map(c => <div className="comment" key={c.id}>
      <Avatar person={c.author} size={34} />
      <div><b>{c.author.name}</b> <Time value={c.created} /><p>{c.text}</p></div>
      {c.authorId === user.id && <button className="icon danger" aria-label="Удалить комментарий" onClick={() => {
        if (window.confirm('Удалить этот комментарий?')) dispatch({ type: 'remove-comment', id: post.id, commentId: c.id })
      }}><Trash2 size={17} /></button>}
    </div>)}
    <form className="comment" onSubmit={submit}>
      <Avatar person={user} size={34} />
      <input name="comment" placeholder="Напишите комментарий…" autoComplete="off" maxLength={1000}
        aria-label="Комментарий" value={draft} onChange={e => setDraft(e.target.value)} />
      <button className="icon" aria-label="Отправить комментарий" disabled={!draft.trim()}><Send size={19} /></button>
    </form>
  </section>
}

function Actions({ post, expanded, copyLink }) {
  const [open, setOpen] = useState(expanded)
  const { dispatch } = useSocial()
  const { action, id } = post
  return <>
    <div className="actions">
      <button aria-pressed={!!action.liked} aria-label={'Нравится, ' + post.likes} className="like"
        onClick={() => dispatch({ type: 'liked', id })}><Heart size={20} />{post.likes}</button>
      <button aria-expanded={open} aria-label={'Комментарии, ' + post.comments.length} onClick={() => setOpen(!open)}>
        <MessageCircle size={20} />{post.comments.length}
      </button>
      <button aria-pressed={!!action.reposted} aria-label={'Репост, ' + post.shares}
        onClick={() => dispatch({ type: 'reposted', id }, action.reposted ? 'Репост отменён' : 'Репост добавлен в профиль')}>
        <Repeat2 size={21} />{post.shares}
      </button>
      <button className="share" aria-label="Скопировать ссылку на пост" onClick={copyLink}>
        <Share size={19} /><span>Поделиться</span>
      </button>
    </div>
    {open && <Comments post={post} />}
  </>
}

function Byline({ post }) {
  const { author } = post
  const link = post.mine ? '/profile' : '/author/' + author.id
  return <div className="post-byline">
    <Link to={link} className="author-name">
      <Avatar person={author} size={38} />
      <span>{author.name}</span>
      {['u-alina', 'u-maria'].includes(author.id) && <BadgeCheck className="verified" size={17} aria-label="Автор сообщества" />}
    </Link>
    <small><Time value={post.created} />{post.edited && ' · изменено'}</small>
  </div>
}

export default function Post({ post, expanded = false, priority = false }) {
  const { user, following, notify, dispatch } = useSocial()
  const { author, id, action } = post
  const mine = author.id === user.id
  const subscribed = following.includes(author.id)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const href = useHref('/post/' + id)
  const hasPhotos = !!post.photos?.length
  const cover = hasPhotos && post.title.length <= 56
  const TopicIcon = post.topic === 'Путешествия' ? Globe2 : Camera

  async function copyLink() {
    const link = new URL(href, window.location.href).href
    try {
      await navigator.clipboard.writeText(link)
      notify(mine ? 'Ссылка скопирована. Этот пост доступен только в вашем браузере.' : 'Ссылка скопирована')
    } catch {
      window.prompt('Скопируйте ссылку', link)
    }
  }

  function remove() {
    if (!window.confirm('Удалить пост вместе с комментариями?')) return
    if (dispatch({ type: 'delete', id }, 'Пост удалён') && pathname.startsWith('/post/')) navigate('/', { replace: true })
  }

  const topic = <Link className="post-topic" to={'/?topic=' + encodeURIComponent(post.topic)}>
    {cover && <TopicIcon size={16} />}{post.topic}
  </Link>
  const tools = <div className="post-tools">
    <button className="icon save" aria-pressed={!!action.bookmarked}
      aria-label={action.bookmarked ? 'Убрать из закладок' : 'Сохранить в закладки'}
      onClick={() => dispatch({ type: 'bookmarked', id }, action.bookmarked ? 'Удалено из закладок' : 'Пост добавлен в закладки')}>
      <Bookmark size={20} />
    </button>
    <Popup label="Действия с постом" trigger={<Ellipsis size={21} />}>
      {close => <>
        <button onClick={() => { close(); copyLink() }}><Link2 />Скопировать ссылку</button>
        {mine ? <>
          <Link to={'/edit/' + id} onClick={close}><Pencil />Редактировать</Link>
          <button className="danger" onClick={() => { close(); remove() }}><Trash2 />Удалить</button>
        </> : <button onClick={() => { dispatch({ type: 'follow', id: author.id }); close() }}>
          {subscribed ? <><UserMinus />Отписаться</> : <><UserPlus />Подписаться</>}
        </button>}
      </>}
    </Popup>
  </div>
  const title = <h2><Link to={'/post/' + id}>{post.title}</Link></h2>

  return <article className="post">
    {cover ? <Gallery post={post} priority={priority}>
      <header className="cover-head">{topic}{tools}</header>
      <div className="cover-copy">{title}<Byline post={post} /></div>
    </Gallery> : <>
      <header className="post-header">
        <Byline post={post} />{topic}{tools}
      </header>
      {title}
    </>}
    <p className="post-text">{post.text}</p>
    {post.route && <Link className="text-link" to={post.route}>{post.link}</Link>}
    {hasPhotos && !cover && <Gallery post={post} priority={priority} />}
    {post.poll && <Poll post={post} />}
    <Actions post={post} expanded={expanded} copyLink={copyLink} />
  </article>
}

export function PostList({ posts, children }) {
  return posts.length ? <div className="post-list">{posts.map((post, i) =>
    <Post key={post.id} post={post} priority={i === 0} />)}</div> : children
}
