import { Link, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { topics } from '../social/data'
import { filterPosts } from '../social/model'
import { useSocial } from '../social/useSocial'
import { Empty, Popup } from '../components/UI'
import { PostList } from '../components/Post'

const tabs = [['', 'Для вас'], ['following', 'Подписки'], ['popular', 'Популярное']]
const kinds = { mine: 'Мои публикации', reposts: 'Мои репосты', polls: 'С опросами', photos: 'С фотографиями' }

export default function Home() {
  const { posts, following } = useSocial()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || ''
  const topic = params.get('topic')
  const kind = params.get('kind')
  const visible = filterPosts(posts, params, following)
  const needsFollow = tab === 'following' && !following.length

  function update(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }

  return <>
    <div className="feed-controls">
      <h1>Лента</h1>
      <div className="tabs">
        {tabs.map(([value, name]) => <button key={value} aria-pressed={tab === value}
          onClick={() => update('tab', value)}>{name}</button>)}
      </div>
      <Popup label="Фильтры ленты" className="filters" trigger={<SlidersHorizontal size={19} />}>
        {close => <>
          <label>Тема<select value={topic || ''} name="topic" onChange={e => update('topic', e.target.value)}>
            <option value="">Все темы</option>{topics.map(t => <option key={t}>{t}</option>)}
          </select></label>
          <label>Публикации<select value={kind || ''} name="kind" onChange={e => update('kind', e.target.value)}>
            <option value="">Все публикации</option>
            {Object.entries(kinds).map(([v, name]) => <option key={v} value={v}>{name}</option>)}
          </select></label>
          <button className="button button-primary" onClick={close}>Показать ({visible.length})</button>
        </>}
      </Popup>
    </div>
    {(topic || kind) && <div className="chips">
      {topic && <button onClick={() => update('topic', '')}>{topic} <X size={15} /></button>}
      {kind && <button onClick={() => update('kind', '')}>{kinds[kind] || kind} <X size={15} /></button>}
    </div>}
    <PostList posts={visible}>
      {needsFollow ? <Empty title="Здесь будут посты ваших авторов" text="Подпишитесь на тех, чьи записи вам интересны.">
        <Link className="button button-primary" to="/authors">Найти авторов</Link>
      </Empty> : <Empty title="Публикаций не найдено" text="Попробуйте другую тему или измените запрос.">
        <button className="button button-secondary" onClick={() => setParams({})}>Сбросить фильтры</button>
      </Empty>}
    </PostList>
  </>
}
