import ProfileCover from '../components/ProfileCover'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, LogOut, Pencil } from 'lucide-react'
import { authors } from '../social/data'
import { useAccount } from '../auth/useAccount'
import { useSocial } from '../social/useSocial'
import { AuthorRow, Avatar, Empty, Follow } from '../components/UI'
import Post, { PostList } from '../components/Post'
import Vacancies from './Vacancies'

function Tabs({ items }) {
  const [params, setParams] = useSearchParams()
  return <div className="tabs section-tabs">
    {items.map(([tab, title, count]) => <button key={tab} onClick={() => setParams(tab ? { tab } : {})}
      aria-pressed={(params.get('tab') || '') === tab}>{title} <small>{count}</small></button>)}
  </div>
}

export function Profile() {
  const { user, posts, following } = useSocial()
  const { logout } = useAccount()
  const { id } = useParams()
  const [params] = useSearchParams()
  const person = id ? authors.find(a => a.id === id) : user
  if (!person) return <Navigate to="/authors" replace />
  const own = posts.filter(p => p.authorId === person.id)
  const shared = posts.filter(p => p.action.reposted)
  const showShared = !id && params.get('tab') === 'reposts'
  return <>
    <section className="panel profile">
      <ProfileCover />
      <div className="profile-inner">
        <div className="profile-row"><Avatar person={person} size={88} />
          {id ? <Follow person={person} /> : <Link to="/settings" className="button button-secondary"><Pencil size={16} />Изменить профиль</Link>}
        </div>
        <h1>{person.name}</h1>
        <span className="muted">@{person.handle}</span>
        {person.bio && <p>{person.bio}</p>}
        {!id && <div className="profile-links">
          <Link className="text-link" to="/authors?tab=following">Подписки · {following.length}</Link>
          <button className="text-link logout" onClick={logout}><LogOut size={17} />Выйти</button>
        </div>}
      </div>
    </section>
    {!id ? <Tabs items={[[ '', 'Посты', own.length ], ['reposts', 'Репосты', shared.length]]} />
      : <h2 className="section-title">Публикации автора</h2>}
    <PostList posts={showShared ? shared : own}>
      <Empty title={showShared ? 'Здесь появятся репосты' : 'Публикаций пока нет'}
        text={showShared ? 'Поделитесь интересной записью из ленты.' : 'Расскажите о своём проекте или задайте вопрос.'}>
        <Link className="button button-primary" to={showShared ? '/' : '/create'}>{showShared ? 'Перейти в ленту' : 'Создать пост'}</Link>
      </Empty>
    </PostList>
  </>
}

export function Authors() {
  const { following } = useSocial()
  const [params] = useSearchParams()
  const list = params.get('tab') === 'following' ? authors.filter(p => following.includes(p.id)) : authors
  return <>
    <h1>Авторы</h1>
    <Tabs items={[[ '', 'Все авторы', authors.length ], ['following', 'Подписки', following.length]]} />
    {list.length ? <div className="panel people-list">{list.map(p => <AuthorRow person={p} key={p.id} />)}</div>
      : <Empty title="Подписок пока нет" text="Нажмите плюс рядом с именем автора, чтобы читать его посты.">
        <Link className="text-link" to="/authors">Смотреть всех авторов</Link>
      </Empty>}
  </>
}

export function Bookmarks() {
  const { posts, jobs } = useSocial()
  const [params] = useSearchParams()
  const saved = posts.filter(post => post.action.bookmarked)
  return <>
    <h1>Закладки</h1>
    <Tabs items={[[ '', 'Посты', saved.length ], ['jobs', 'Вакансии', jobs.length]]} />
    {params.get('tab') === 'jobs' ? <Vacancies savedOnly /> :
      <PostList posts={saved}>
        <Empty title="Сохранённых постов пока нет" text="Нажмите на значок закладки вверху поста, чтобы вернуться к нему позже.">
          <Link className="text-link" to="/">Открыть ленту</Link>
        </Empty>
      </PostList>}
  </>
}

export function SinglePost() {
  const { id } = useParams()
  const { posts } = useSocial()
  const post = posts.find(p => p.id === id)
  return <>
    <Link className="back-link" to="/"><ArrowLeft />В ленту</Link>
    <h1 className="sr-only">Публикация</h1>
    {post ? <Post key={id} post={post} priority expanded /> : <Empty title="Пост недоступен" text="Возможно, он удалён или создан в другом браузере." />}
  </>
}
